const VISITOR_TOKEN_KEY = "xlm_visitor_token";

/** Anonymous browser id for correlating wizard steps before/after email (sessionStorage). */
export function getOrCreateVisitorToken(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = sessionStorage.getItem(VISITOR_TOKEN_KEY)?.trim();
    if (existing) return existing;
    const token = crypto.randomUUID();
    sessionStorage.setItem(VISITOR_TOKEN_KEY, token);
    return token;
  } catch {
    return "";
  }
}

export const VISITOR_TOKEN_HEADER = "x-visitor-token";

export function readVisitorTokenFromRequest(req: Request): string | null {
  const fromHeader = req.headers.get(VISITOR_TOKEN_HEADER)?.trim();
  if (fromHeader) return fromHeader;
  return null;
}

/** Merge visitor token header into fetch init (client-only). */
export function withVisitorToken(init?: RequestInit): RequestInit {
  const token = getOrCreateVisitorToken();
  if (!token) return init ?? {};
  const headers = new Headers(init?.headers);
  headers.set(VISITOR_TOKEN_HEADER, token);
  return { ...init, headers };
}