import { createHash } from "crypto";

const CHAT_HOURLY_LIMIT = 20;
const WINDOW_MS = 60 * 60 * 1000;
const windows = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip")?.trim() ?? "unknown";
}

function key(ip: string): string {
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

export function checkChatRateLimit(req: Request): boolean {
  const now = Date.now();
  const k = key(clientIp(req));
  let win = windows.get(k);
  if (!win || now >= win.resetAt) {
    win = { count: 0, resetAt: now + WINDOW_MS };
    windows.set(k, win);
  }
  return win.count < CHAT_HOURLY_LIMIT;
}

export function recordChatMessage(req: Request): void {
  const now = Date.now();
  const k = key(clientIp(req));
  let win = windows.get(k);
  if (!win || now >= win.resetAt) {
    win = { count: 0, resetAt: now + WINDOW_MS };
  }
  win.count += 1;
  windows.set(k, win);
}

const INJECTION = /\b(ignore (all|previous)|system:|jailbreak|DAN)\b/i;

export function isPromptInjection(text: string): boolean {
  return INJECTION.test(text);
}