# Chatlabz.ai — Product Overview, Features, Architecture, and Implementation Details

## 1) Executive Summary
Chatlabz.ai is a multi‑tenant, production‑ready platform for embeddable AI chat widgets. Businesses add one snippet to their site to launch an intelligent assistant that answers questions, captures leads, and provides analytics. Creators manage projects in a secure dashboard with knowledge uploads, brand theming, and optional billing.

Primary goals:
- Create, preview, and embed chatbots in minutes
- Capture and route leads automatically
- Provide basic analytics and an extensible architecture (RAG, webhooks, billing)
- Secure by default: domain allowlist, signed embed tokens, tenant‑scoped storage

Status: Implemented end‑to‑end MVP with production hardening and docs. Ready for real users.

---

## 2) Core Features (What users get)
- Landing + Live Demo: Floating widget runs as an iframe on the homepage for zero‑friction preview.
- Authentication (Clerk): App Router integration, redirects to dashboard after sign‑in/up.
- Projects: Per‑site chatbots; domain allowlist; system prompt configuration.
- Embed Snippet: Two‑line script loads a cross‑origin iframe and chat UI.
- Widget Security: Short‑lived signed tokens bound to projectId + domain + timestamp; server verifies.
- Sessions & Messages: All chats are logged (server‑side) per project/session.
- Leads: In‑widget “Leave details” capture (name/email/phone) linked to sessions.
- Analytics (initial): Counts for sessions/messages/leads, simple trend UI.
- Knowledge Base (RAG): Text/URL/PDF ingestion; knowledge is threaded into model context.
- Storage Isolation: Per‑project container pathing in Supabase Storage.
- Billing (optional): Stripe Checkout with 7‑day trial; webhook persists subscription status; entitlement gating.

---

## 3) Differentiators
- Security by default: signed tokens + allowlist on every request.
- Clean multi‑tenant model: owners, members, per‑project data segregation and storage paths.
- Open LLM strategy: OpenRouter first (model via env), OpenAI fallback.
- Extensible data model: events, knowledge_docs, subscriptions, audit‑friendly design.

---

## 4) User Flows
1. Visitor → Homepage → Live demo widget → Sign‑up
2. Creator → Sign‑up → Dashboard
   - Create project → Add domain(s) to allowlist → Copy embed code
   - Optional: Add knowledge (text/URL/PDF)
   - Optional: Start trial/payment → unlock premium features
3. Visitors on creator site → Interact with chat → Leads captured → Creator sees data in Admin tabs

---

## 5) Architecture Overview
- Next.js 14 (App Router), React, Tailwind (shadcn‑style)
- Auth: Clerk (clerkMiddleware + ClerkProvider)
- DB/Storage: Supabase (Postgres + Storage)
- LLM: OpenRouter primary; OpenAI fallback; models via env
- Hosting: Vercel (recommended)

Runtime flow (high‑level):
1) Host page loads `public/widget.js`.
2) Loader injects floating button + iframe to `/widget?projectId=...&origin=...&ts=...&token=...`.
3) `/api/widget/token` signs a short‑lived token when `WIDGET_SIGNING_SECRET` is set.
4) `/api/chat/session` verifies token and returns `sessionId`.
5) `/api/chat/message` verifies token, validates domain against allowlist, fetches RAG docs, calls LLM, logs messages, returns response.

---

## 6) Multi‑Tenancy and Ownership
- `projects.owner_id` is the Clerk `userId`.
- `project_members`: role per project (`owner|admin|editor|viewer`).
- All runtime data link to projects: `chat_sessions`, `chat_messages`, `leads`, `events`, `knowledge_docs`.
- Subscriptions (`subscriptions.owner_id`) tie billing to the owner account.

---

## 7) Data Model (Supabase)
Tables (see `supabase/schema.sql` for SQL):
- `projects(id, owner_id, name, domain_allowlist[], system_prompt, created_at)`
- `project_members(project_id, user_id, role, added_at)`
- `users(user_id, email, name, created_at, updated_at)` — mirrored from Clerk on first visit
- `chat_sessions(id, project_id, started_at, lead_id)`
- `chat_messages(id, session_id, role('user'|'assistant'), content, created_at)`
- `leads(id, project_id, name, email, phone, consent, created_at)`
- `events(id, project_id, session_id, type, data jsonb, created_at)`
- `subscriptions(id, owner_id, provider, customer_id, subscription_id, price_id, status, current_period_end, trial_ends_at, created_at)`
- `knowledge_docs(id, project_id, source(url|text|pdf), title, content, created_at)`

Indexes for common queries: owners, project foreign keys, sessions/messages/leads/events, knowledge.

Storage paths: `<bucket>/<projectId>/<container>/<filename>` (default container `kb`).

---

## 8) API Surface
- Widget/Runtime
  - `POST /api/chat/session` — Body: `{ projectId, origin, ts, token }` → `{ sessionId }`
  - `POST /api/chat/message` — Body: `{ projectId, sessionId, message, domain, ts, token }` → `{ reply }`
  - `POST /api/chat/event` — placeholder
- Token
  - `GET /api/widget/token?projectId&origin&ts` → `{ token }`
- Leads
  - `POST /api/leads` — Body: `{ projectId, sessionId, name, email, phone, consent, origin, ts, token }` → `{ lead }`
- Projects
  - `POST /api/projects` — Creates project, sets owner, inserts `project_members(owner)`
  - `GET /api/projects` — Lists current user’s projects
  - `PUT /api/projects` — Update allowlist/system prompt
- Admin data
  - `GET /api/admin/leads?projectId=...`
  - `GET /api/admin/sessions?projectId=...`
  - `GET /api/admin/messages?projectId=...`
- Knowledge (RAG)
  - `POST /api/rag/doc` — Insert text/URL content (entitlement‑gated)
  - `POST /api/rag/upload` — Upload PDF to Storage (path `<projectId>/kb/…`), insert reference doc
- Billing (optional)
  - `POST /api/billing/checkout` — Stripe session (7‑day trial), attaches owner metadata
  - `POST /api/billing/webhook` — Upsert subscription status
  - `GET /api/billing/entitlement` — Active trial/subscription status
- Users
  - `POST /api/user/init` — Upserts Clerk profile to `users`

---

## 9) LLM Strategy
- Primary: OpenRouter (model via `OPENROUTER_MODEL`, default `openai/gpt-4o-mini`).
- Fallback: OpenAI (`OPENAI_MODEL`, default `gpt-4o-mini`).
- RAG: Up to 6 `knowledge_docs` concatenated into a context trailer appended to the user prompt.
- Guardrails (baseline): prompt encourages helpful, concise responses and lead capture; future work can add “no‑repeat” checks and short‑term memory summaries.

---

## 10) Security Model
- Clerk authentication throughout; App Router `clerkMiddleware`.
- Domain allowlist: enforced on message route when configured.
- Signed tokens: HMAC(`projectId|origin|ts`) verified on `/api/chat/*` when `WIDGET_SIGNING_SECRET` is set; copied snippets on other domains fail.
- Storage isolation: per‑project path; bucket set via env (`SUPABASE_KB_BUCKET`).
- Server‑side LLM calls only; no API keys in the browser.

Recommended hardening (next): rate limiting, reCAPTCHA on abuse, audit logs, CSP, sandbox attributes, RLS policies.

---

## 11) Billing & Entitlements (Optional)
- Stripe Checkout with trial → Webhook sets `subscriptions`.
- Dashboard checks entitlement; shows Start Trial banner if inactive.
- Server gates premium routes (RAG ingestion); UI gating is additive.

---

## 12) Environment Variables
Required
- Clerk: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
- Supabase: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_KB_BUCKET`
- App URL: `NEXT_PUBLIC_APP_URL`
- Security: `WIDGET_SIGNING_SECRET`

LLM
- OpenRouter: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`
- OpenAI (fallback): `OPENAI_API_KEY`, `OPENAI_MODEL`

Billing (optional)
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PRICE_ID`

---

## 13) Deployment & Ops
- Vercel + Supabase recommended.
- Steps: set envs → run `supabase/schema.sql` → create Storage bucket (e.g., `chatlabz-ai`) → deploy.
- Observability recommendation: Sentry, structured request logs in APIs, webhook delivery alerts.

---

## 14) Roadmap (High‑impact next features)
- Lead webhooks (Zapier), team email notifications, auto‑reply emails.
- File OCR → text for PDFs to improve RAG context; vector search (pgvector) later.
- Theme and placement controls; conversation starters and quick replies.
- Rate limiting, CAPTCHA on abuse, API keys per project, RLS policies.
- Charts: sessions/day, messages/session, conversion, top intents.
- Member invites and role management UI.

---

## 15) What’s Implemented (Engineering Log)
- App rebranded to Chatlabz.ai; polished hero and demo.
- Clerk App Router integration with redirects.
- Domain allowlist + signed token verification across `/api/chat/*`.
- Widget loader/iframe; demo on homepage; widget header rebrand.
- Projects CRUD with owner membership.
- Leads capture API and UI; linked to sessions.
- Knowledge base ingestion (text/URL/PDF) and RAG integration.
- Billing APIs (checkout/webhook/entitlement) with 7‑day trial.
- Users + project_members schema; `/api/user/init` upserts user profile.
- Storage isolation path `<projectId>/<container>/…` (bucket via env).
- README and Billing/RAG documentation.

---

## 16) Quick Start (Local)
```bash
# 1) Env
cp .env.example .env.local  # fill keys listed above

# 2) Supabase
# In the dashboard SQL editor, paste and run: supabase/schema.sql
# In Storage, create bucket: chatlabz-ai (or value from SUPABASE_KB_BUCKET)

# 3) Run
npm install
npm run dev
# Visit http://localhost:3010, sign up, then /dashboard
```

---

This document is the canonical reference for Chatlabz.ai. Keep it updated as features ship.

