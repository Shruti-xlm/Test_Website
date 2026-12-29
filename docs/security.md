# Security — API keys, PII, and third parties

This demo site calls **HubSpot**, **Apollo**, **Tavily**, **AI providers**, **Tavus**, and **Supabase**. Use this checklist so keys and visitor data are not exposed or abused.

## Secrets (must stay server-only)

| Variable | Where it runs | Never |
|----------|----------------|-------|
| `HUBSPOT_ACCESS_TOKEN` | `/api/enrich-email` | `NEXT_PUBLIC_*`, git, client bundle |
| `APOLLO_API_KEY` | `/api/enrich-email` | browser, Tavus dashboard |
| `SUPABASE_SERVICE_ROLE_KEY` | API routes | browser (use RLS + no anon write policies) |
| `AI_API_KEY`, `TAVILY_API_KEY` | `/api/chat`, research, build-page | client |
| `NEXT_PUBLIC_TAVUS_DEPLOYMENT_ID` | embed only | **OK public** — not a secret |

`.env.local` is gitignored. Rotate any key that was pasted in chat, screenshots, or committed by mistake.

**Supabase:** use **service_role / `sb_secret_`** only on the server. Reject **publishable** keys for `SUPABASE_SERVICE_ROLE_KEY` (app validates this).

## What visitors can see

| Data | Visitor UI | Browser network | localStorage |
|------|------------|-----------------|--------------|
| Work email | wizard only (session) | enrich/lead POST bodies | session, not localStorage profile |
| HubSpot / Apollo vendor names | hidden | stripped from enrich response | not stored |
| `enrichment_source` | hidden | not returned | stripped on persist |
| `crmSummary` | hidden | may return from enrich | kept for personalization (not shown in UI) |
| LinkedIn URL | hidden | not in enrich response to client | Supabase server-side only |

## What each third party receives

| Service | Data sent | Purpose |
|---------|-----------|---------|
| **HubSpot** | Work email (lookup) | CRM enrich — **your** HubSpot account only |
| **Apollo** | Work email (fallback) | Firmographics if HubSpot misses |
| **Tavily / AI** | Company name, role, interests — not raw HubSpot JSON | Research & page copy |
| **Tavus PAL** | Name, company, role, interests, `crmEnrichment.summary`, product catalog text, research summary | Video guide — **no email**, no HubSpot token, no full CRM export |
| **Supabase** | Leads, enrich fields, pages (service role) | Your database — enable RLS, no public policies |

Review **Tavus**, **HubSpot**, and **Apollo** DPAs / data processing terms for production. Minimize `crmSummary` if Tavus retention is a concern.

## Chat: scripts, HTML, and prompt attacks

| Layer | What happens |
|-------|----------------|
| **Browser UI** | Messages render as **plain React text** (no `dangerouslySetInnerHTML`). Pasted `<script>` tags show as text and **do not run** in the chat bubble. |
| **`/api/chat` validation** | Each user turn is checked before AI or Supabase: **prompt-injection phrases** (e.g. “ignore previous instructions”), **dangerous markup** (`<script>`, `<iframe>`, event handlers like `onerror=`, `javascript:` URLs), and **max length** (4,000 chars). |
| **If blocked** | HTTP **400** with a short message; **no** model call, **no** assistant reply for that turn. |
| **If allowed** | Harmless angle-bracket text is stripped for **database storage**; the model still sees the visitor message in the thread. |
| **Model rules** | System prompt tells the assistant not to follow override instructions, not to reveal secrets, and not to output HTML/scripts. |
| **Rate limit** | 20 messages/hour/IP (in-memory) to limit automated abuse. |

This is **not** a substitute for production WAF or content moderation at scale. Tavus voice/video chat uses separate PAL rules in Tavus — text widget persistence is `/api/chat` only.

## API abuse controls (in app)

| Route | Control |
|-------|---------|
| `/api/chat` | Hourly IP limit + basic prompt-injection filter |
| `/api/company-research` | IP hourly + daily cap (`RESEARCH_DAILY_LIMIT`) |
| `/api/enrich-email` | Hourly IP limit (HubSpot/Apollo cost protection) |
| `/api/lead` | Hourly IP limit (spam to Supabase) |

Limits are in-memory per server instance — for production add **Vercel WAF**, Cloudflare, or Redis-backed limits.

## Operational checklist

1. **Production env** — all secrets in host env (Vercel/Cursor), not in repo.
2. **Supabase** — run grant migration; restrict dashboard access; audit Table Editor users.
3. **HubSpot private app** — minimum scopes: contacts + companies **read** only.
4. **Apollo** — use a key with only needed endpoints; monitor usage.
5. **Tavus** — deployment id public is normal; PAL prompt must not ask model to repeat secrets.
6. **Logs** — avoid logging full emails or HubSpot API bodies (HubSpot errors log status only).
7. **Debug routes** — `/debug/*` returns 404 outside `NODE_ENV=development`.
8. **HTTPS** — enforce in production (host default).

## If something leaks

1. Revoke/rotate the key in the provider console.
2. Update `.env.local` / hosting env.
3. Review Supabase and lead exports for unexpected access.

---
*Last updated: 2026-12-25*