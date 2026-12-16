export type ChatQueueVariant = "default" | "success" | "muted";

export type ChatQueueItem =
  | { kind: "message"; text: string; variant?: ChatQueueVariant }
  | { kind: "insight"; company: string; research: import("@/sanity/types").CompanyResearchResult }
  | { kind: "question"; questionKey: string; text: string }
  | { kind: "user"; text: string }
  | { kind: "waitForUser" }
  | { kind: "pause"; ms: number }
  | { kind: "run"; fn: () => Promise<void> };

export type ChatQueueHandlers = {
  onTypingStart: () => void;
  onTypingEnd: () => void;
  onMessage: (item: Extract<ChatQueueItem, { kind: "message" }>) => void;
  onInsight: (item: Extract<ChatQueueItem, { kind: "insight" }>) => void;
  onQuestion: (item: Extract<ChatQueueItem, { kind: "question" }>) => void;
  onUser: (item: Extract<ChatQueueItem, { kind: "user" }>) => void;
};

const MIN_GAP_MS = 1_500;

function typingDelayMs(): number {
  return 600 + Math.floor(Math.random() * 600);
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class ChatMessageQueue {
  private items: ChatQueueItem[] = [];
  private running = false;
  private waitResolve: (() => void) | null = null;
  /** Set when releaseUser() runs before the question wait is installed. */
  private pendingRelease = false;
  private handlers: ChatQueueHandlers;

  constructor(handlers: ChatQueueHandlers) {
    this.handlers = handlers;
  }

  enqueue(item: ChatQueueItem): void {
    this.items.push(item);
    void this.pump();
  }

  enqueueUser(text: string): void {
    this.enqueue({ kind: "user", text });
  }

  /** Insert before remaining queued items (after the in-flight item completes). */
  insertNext(item: ChatQueueItem): void {
    this.items.unshift(item);
    void this.pump();
  }

  clear(): void {
    this.items = [];
    this.pendingRelease = false;
    this.waitResolve = null;
  }

  isWaitingForUser(): boolean {
    return this.waitResolve !== null;
  }

  releaseUser(): void {
    if (this.waitResolve) {
      this.waitResolve();
      this.waitResolve = null;
      this.pendingRelease = false;
      return;
    }
    this.pendingRelease = true;
  }

  private beginWaitForAnswer(): Promise<void> {
    if (this.pendingRelease) {
      this.pendingRelease = false;
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      this.waitResolve = resolve;
    });
  }

  private async pump(): Promise<void> {
    if (this.running) return;
    this.running = true;

    try {
      while (this.items.length > 0) {
        const item = this.items.shift()!;
        try {
          if (item.kind === "pause") {
            await pause(item.ms);
            continue;
          }
          if (item.kind === "run") {
            await item.fn();
            await pause(MIN_GAP_MS);
            continue;
          }
          if (item.kind === "user") {
            this.handlers.onUser(item);
            await pause(MIN_GAP_MS);
            continue;
          }
          if (item.kind === "waitForUser") {
            await this.beginWaitForAnswer();
            await pause(MIN_GAP_MS);
            continue;
          }

          this.handlers.onTypingStart();
          await pause(typingDelayMs());
          this.handlers.onTypingEnd();

          if (item.kind === "message") {
            this.handlers.onMessage(item);
          } else if (item.kind === "insight") {
            this.handlers.onInsight(item);
          } else if (item.kind === "question") {
            this.handlers.onMessage({ kind: "message", text: item.text });
            this.handlers.onQuestion(item);
            await this.beginWaitForAnswer();
            await pause(MIN_GAP_MS);
            continue;
          }

          await pause(MIN_GAP_MS);
        } catch (err) {
          console.error("chat queue item failed", err);
          await pause(MIN_GAP_MS);
        }
      }
    } finally {
      this.running = false;
      if (this.items.length > 0) void this.pump();
    }
  }
}