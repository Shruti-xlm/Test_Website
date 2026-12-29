const SKIP_KEY = "xlm-welcome-skipped";
const DONE_KEY = "xlm-welcome-completed";

export function readWelcomeBypassed(): boolean {
  if (typeof sessionStorage === "undefined") return false;
  return (
    sessionStorage.getItem(SKIP_KEY) === "1" ||
    sessionStorage.getItem(DONE_KEY) === "1"
  );
}

export function markWelcomeSkipped(): void {
  sessionStorage.setItem(SKIP_KEY, "1");
}

export function markWelcomeCompleted(): void {
  sessionStorage.setItem(DONE_KEY, "1");
}