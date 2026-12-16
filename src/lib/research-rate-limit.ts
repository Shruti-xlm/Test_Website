import { createHash } from "crypto";

const IP_HOURLY_LIMIT = 5;
const IP_WINDOW_MS = 60 * 60 * 1000;

type Window = { count: number; resetAt: number };
const ipWindows = new Map<string, Window>();

let dailyCount = 0;
let dailyResetAt = endOfUtcDay();

function endOfUtcDay(): number {
  const d = new Date();
  d.setUTCHours(24, 0, 0, 0);
  return d.getTime();
}

function dailyLimit(): number {
  const n = Number(process.env.RESEARCH_DAILY_LIMIT ?? 200);
  return Number.isFinite(n) && n > 0 ? n : 200;
}

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}

function ipKey(ip: string): string {
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

export type ResearchRateLimitResult =
  | { allowed: true }
  | { allowed: false; reason: "ip_hourly" | "daily_cap" };

export function checkResearchRateLimit(req: Request): ResearchRateLimitResult {
  const now = Date.now();
  if (now >= dailyResetAt) {
    dailyCount = 0;
    dailyResetAt = endOfUtcDay();
  }
  if (dailyCount >= dailyLimit()) {
    return { allowed: false, reason: "daily_cap" };
  }

  const key = ipKey(clientIp(req));
  let win = ipWindows.get(key);
  if (!win || now >= win.resetAt) {
    win = { count: 0, resetAt: now + IP_WINDOW_MS };
    ipWindows.set(key, win);
  }
  if (win.count >= IP_HOURLY_LIMIT) {
    return { allowed: false, reason: "ip_hourly" };
  }

  return { allowed: true };
}

export function recordResearchCall(req: Request): void {
  const now = Date.now();
  dailyCount += 1;
  const key = ipKey(clientIp(req));
  let win = ipWindows.get(key);
  if (!win || now >= win.resetAt) {
    win = { count: 0, resetAt: now + IP_WINDOW_MS };
  }
  win.count += 1;
  ipWindows.set(key, win);
}