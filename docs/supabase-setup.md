# Supabase — visitor & lead storage

The demo stores wizard progress, enrichment, company research, and personalized page output in **Supabase** when server env vars are set. Without them, leads still append to `data/leads.jsonl` (local dev only).

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → New project.
2. Note **Project URL** and the **service role / secret** key (**Settings → API**).  
   - **Correct:** `service_role` JWT (`eyJhbGci…`) or **`sb_secret_…`**  
   - **Wrong:** `anon`, **`sb_publishable_…`**, or anything labeled *publishable* — those **cannot insert** into your tables.  
   Put the secret key in `SUPABASE_SERVICE_ROLE_KEY` on the server only. Never use `NEXT_PUBLIC_` or expose it in the browser.

## 2. Run the schema migration

In the Supabase SQL editor (or CLI), run:

1. `supabase/migrations/20251224000000_visitor_data.sql`
2. `supabase/migrations/20251224120000_chat_messages.sql` (if using text chat storage)
3. If the terminal shows **`permission denied for table visitors`** (or similar), run **`20251224130000_table_grants.sql`**

Tables:

| Table | Purpose |
|--------|---------|
| `visitors` | One row per browser `visitor_token` / work email (name, company, role, interests, Apollo fields, LinkedIn URL when Apollo returns it) |
| `lead_events` | Append-only log of each `/api/lead` stage |
| `company_research_snapshots` | Full Tavily/research JSON per lookup |
| `personalized_pages` | Built homepage snapshot (profile, sections, featured products) |
| `chat_messages` | Text AI assistant (`/api/chat`) — user + assistant turns (run `20251224120000_chat_messages.sql`) |

**Tavus video PAL** talk is **not** stored in Supabase unless you add a separate transcript pipeline; only the **text chat widget** (`NEXT_PUBLIC_GUIDE_MODE=chat`) uses `chat_messages`.

RLS is enabled with **no public policies** — only the service role (your API) can read/write.

## 3. Environment variables

Add to `Test_Website/.env.local`:

```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Restart `npm run dev`.

## 4. How rows are linked

- The browser generates a `visitor_token` in `sessionStorage` and sends header `x-visitor-token` on lead, enrich, research, and build-page calls.
- After work email is known, the same token is merged with the `email` column on `visitors`.

## 5. Query examples (Supabase SQL)

```sql
select * from visitors order by updated_at desc limit 20;
select * from lead_events where visitor_token = '...' order by submitted_at;
select company, created_at from company_research_snapshots order by created_at desc limit 10;
```

## 6. What stays in the browser

- `localStorage`: personalized page UI state (no email).
- `sessionStorage`: wizard email + `visitor_token` for the tab session.

Email is stored in Supabase only via server APIs when the visitor submits it.