# Chatlify Billing, Entitlements, Widget Security, and RAG — Implementation Guide

## Overview
This document explains how billing (Stripe), entitlement gating, widget security, and knowledge base + RAG are implemented in Chatlify, with setup steps and examples.

## Billing (Stripe) with 7-Day Trial

### What’s implemented
- `POST /api/billing/checkout`: Creates a Stripe Checkout session in subscription mode with a 7‑day trial and attaches `owner_id` to metadata.
- `POST /api/billing/webhook`: Validates webhook signature and upserts `subscriptions` row keyed by `owner_id` with status, price, and period end.
- `GET /api/billing/entitlement`: Returns `{ active: boolean }` based on trial end and subscription status.

### Environment variables
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `NEXT_PUBLIC_STRIPE_PRICE_ID` (optional; used by dashboard to initiate checkout)

### Flow
1. Authenticated user opens `/dashboard`.
2. If not entitled, a banner shows “Start Trial”. Clicking triggers `POST /api/billing/checkout` which derives `ownerId` from Clerk server-side.
3. After payment, Stripe sends webhook → `/api/billing/webhook` updates `subscriptions` for the `owner_id`.
4. Dashboard polls `/api/billing/entitlement` to show/hide premium features.

### Example: Start Trial from dashboard (client)
```ts
await fetch('/api/billing/checkout', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ID || 'price_25_month',
    successUrl: `${location.origin}/dashboard`,
    cancelUrl: `${location.origin}/dashboard`,
  })
}).then(r=>r.json()).then(j=>{ if (j.url) location.href = j.url })
```

## Entitlement Gating
- Table: `subscriptions (owner_id, status, trial_ends_at, current_period_end, ...)`
- API: `/api/billing/entitlement` calculates entitlement using subscription status or trial window.
- RAG doc ingestion (`/api/rag/doc`) is server-gated: it resolves project owner and enforces entitlement before insert.

## Widget Security
- Signed tokens: `public/widget.js` fetches `/api/widget/token?projectId=...&origin=...&ts=...` → server signs HMAC (`WIDGET_SIGNING_SECRET`) → iframe includes `token, ts, origin`.
- Server verifies token on `/api/chat/session` and `/api/chat/message`; domain allowlist is enforced.
- Copies of the script won’t work from unapproved domains or after token expiry.

### Environment variable
- `WIDGET_SIGNING_SECRET` (optional; if unset, token verification is skipped to ease local testing)

## Knowledge Base + RAG

### What’s implemented
- Table: `knowledge_docs (project_id, title, content, source)`
- API: `POST /api/rag/doc` — entitlement-gated; inserts knowledge entries.
- LLM calls (`lib/llm/provider.ts`) accept a `documents` array; `/api/chat/message` fetches up to 6 docs for the project and appends a context trailer to the prompt.

### Dashboard UI
- New “Knowledge” tab with two inputs:
  - Text Note: Title + textarea saved into `knowledge_docs`
  - URL: Title + URL string saved; crawler ingestion is a future background job

### Example: Add a text note
```bash
curl -X POST \
  -H 'Content-Type: application/json' \
  -d '{"projectId":"<uuid>","title":"Pricing FAQ","content":"We offer a 7-day trial and $25/month plan.","source":"text"}' \
  https://YOUR-CHATLIFY-DOMAIN/api/rag/doc
```

### Example: Message with RAG context (server)
```ts
const { data: docs } = await sb
  .from('knowledge_docs')
  .select('title, content')
  .eq('project_id', projectId)
  .limit(6)
const reply = await generateLLM({
  system,
  prompt: userMessage,
  documents: docs || []
})
```

## Data Model Additions
- `subscriptions`: Stripe status per owner (not per project). Enables team-wide entitlement in the future.
- `knowledge_docs`: per-project documents for RAG.

## Deployment Steps
1. Apply DB schema (`supabase/schema.sql`).
2. Set environment variables in Vercel: Clerk, Supabase, Stripe, Azure/OpenAI/OpenRouter, `WIDGET_SIGNING_SECRET`.
3. Configure Stripe:
   - Create a recurring price (`$25/month`)
   - Set `NEXT_PUBLIC_STRIPE_PRICE_ID` in Vercel
   - Add webhook endpoint to your deployment `/api/billing/webhook` and copy secret to `STRIPE_WEBHOOK_SECRET`
4. Deploy.

## Security & Scalability Notes
- Auth decoupled from storage (Clerk + Supabase service keys); owner_id is attached server-side.
- REST APIs remain thin and stateless; token verification keeps widget usage scoped to allowed domains.
- RAG is additive; retrieval can later be swapped to vector search without changing API contracts.
- Rate limiting, Sentry, and CSP headers are recommended for production hardening.

## Troubleshooting
- Widget token errors: ensure `WIDGET_SIGNING_SECRET` is set in production and your domain is allowlisted.
- Entitlement shows inactive: verify Stripe webhook deliveries and that `owner_id` is present in metadata.
- RAG not affecting answers: confirm `knowledge_docs` exist for the project and messages include doc context.
