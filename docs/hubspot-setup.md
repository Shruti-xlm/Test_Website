# HubSpot enrichment (work email)

The welcome flow enriches visitors **by work email** in this order:

1. **HubSpot CRM** — contact search + associated company (when `HUBSPOT_ACCESS_TOKEN` is set)
2. **Apollo People Match** — fallback when HubSpot has no match
3. **Domain guess** — company label from email domain

Enriched fields feed **personalized page compose**, **Tavus** (`crmEnrichment` in conversational context), and **Supabase** `visitors` (industry, company_about, crm_summary, hubspot_metadata).

## Setup

1. HubSpot → **Settings → Integrations → Private Apps** (or Legacy Apps) → create app.
2. Scopes (minimum):
   - `crm.objects.contacts.read`
   - `crm.objects.companies.read`
3. Copy the **access token** into `.env.local`:

```env
HUBSPOT_ACCESS_TOKEN=pat-na1-...
```

4. Run migration `supabase/migrations/20251225120000_hubspot_columns.sql` if using Supabase.
5. Restart `npm run dev`.

## Notes

- HubSpot only returns data for **contacts/companies already in your CRM** (or company matched by email domain). Unknown emails still use Apollo.
- Do not expose `HUBSPOT_ACCESS_TOKEN` to the browser.
- Tavus is **not** told about LinkedIn URLs directly; CRM summary is used to suggest xLM products.