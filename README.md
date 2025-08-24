# Chatlify — Embeddable AI Chat Widget Platform

Chatlify lets anyone create, embed, and manage AI-powered chat widgets for their websites. It includes authentication, a no-code dashboard, domain allowlisting, session and message logging, analytics endpoints, and a production-friendly LLM pipeline with Azure OpenAI first (OpenAI fallback).

## Key Features
- Beautiful landing and demo: Tailwind CSS (shadcn-style), glassmorphism, gradient glow
- Authentication: Clerk sign-in/sign-up; “Start free (7 days)” CTA on home
- Projects: create projects, get per-project embed code, domain allowlist, system prompt
- Embeddable widget: 2‑line script, iframe UI, auto-resize, secure domain pass-through
- Sessions and messages: server-side logging in Supabase
- LLM pipeline: OpenRouter (primary) → OpenAI fallback
- Admin panels: projects, settings, leads, chat history, analytics (foundational)
- APIs: REST endpoints for widget, admin, and project management

## Architecture Overview
- Frontend: Next.js 14 (App Router), React 18, Tailwind CSS
- Auth: Clerk (middleware protection with public widget/demo routes)
- Database: Supabase (PostgreSQL + Storage)
- AI/LLM: Azure OpenAI Chat Completions (primary), OpenAI fallback
- Hosting: Vercel (recommended)

### Data Flow (high level)
1) Website embeds Chatlify script → renders iframe to `/widget?projectId=...&origin=...`
2) Widget starts a chat session via `POST /api/chat/session` → returns `sessionId`
3) User sends messages → `POST /api/chat/message` with `projectId`, `sessionId`, and `domain`
4) Server enforces domain allowlist, calls LLM, logs user/assistant messages to Supabase
5) Admin views: fetch leads, sessions, messages via admin APIs

## Data Model (Supabase)
Tables created in `supabase/schema.sql`:
- `projects`
  - `id uuid pk`, `owner_id text`, `name text`, `domain_allowlist text[]`, `system_prompt text`, `created_at timestamptz`
- `chat_sessions`
  - `id uuid pk`, `project_id uuid fk`, `started_at timestamptz`, `lead_id uuid`
- `chat_messages`
  - `id uuid pk`, `session_id uuid fk`, `role text ('user'|'assistant')`, `content text`, `created_at timestamptz`
- `leads`
  - `id uuid pk`, `project_id uuid fk`, `name text`, `email text`, `phone text`, `consent boolean`, `created_at timestamptz`
- `events`
  - `id uuid pk`, `project_id uuid fk`, `session_id uuid fk null`, `type text`, `data jsonb`, `created_at timestamptz`

- `users`
  - `user_id text pk (Clerk)`, `email text`, `name text`, `created_at timestamptz`, `updated_at timestamptz`
- `project_members`
  - `project_id uuid fk`, `user_id text`, `role enum('owner','admin','editor','viewer')`, `added_at timestamptz`, primary key `(project_id, user_id)`
- `subscriptions`
  - `owner_id text`, `provider text`, `customer_id text`, `subscription_id text`, `price_id text`, `status text`, `current_period_end timestamptz`, `trial_ends_at timestamptz`
- `knowledge_docs`
  - `project_id uuid fk`, `source text (url|text|pdf)`, `title text`, `content text`, `created_at timestamptz`

Indexes included for common filters.

## Public Embed
Add to your site (footer or just before `</body>`):
```html
<script src="https://YOUR-CHATLIFY-DOMAIN/widget.js" defer></script>
<script>
  window.Chatlify && window.Chatlify.init({ projectId: 'YOUR_PROJECT_ID' });
</script>
```
How it works
- The script computes its own origin and sets iframe `src` to `https://YOUR-CHATLIFY-DOMAIN/widget?projectId=...&origin=${window.location.host}`
- The iframe auto-resizes via `postMessage`
- First load creates a session; each message is logged server-side

## Admin Dashboard (Creators)
Path: `/dashboard`
- Tabs:
  - Projects: create project, copy embed code, select active project
  - Settings: domain allowlist editor, system prompt editor
  - Leads: table with name/email/phone, created date; CSV export planned
  - History: list sessions and recent messages
  - Analytics: placeholder for charts (sessions/day, messages/session, conversion)

## API Endpoints
### Widget/Runtime
- `POST /api/chat/session`
  - Body: `{ projectId }`
  - Response: `{ sessionId }`
- `POST /api/chat/message`
  - Body: `{ projectId, sessionId, message, domain }`
  - Behavior: validates `domain` against project allowlist; calls LLM; logs user/assistant `chat_messages`; returns `{ reply }`
- `POST /api/chat/event`
  - Body: `{ type, data }` (placeholder for analytics)

### Projects
- `POST /api/projects`
  - Body: `{ name }`
  - Creates a project; persists if Supabase keys are configured
- `GET /api/projects`
  - Returns `{ projects }` with basic fields
- `PUT /api/projects`
  - Body: `{ id, domain_allowlist, system_prompt }`
  - Updates project settings

### Admin (data fetch)
- `GET /api/admin/leads?projectId=...`
- `GET /api/admin/sessions?projectId=...`
- `GET /api/admin/messages?projectId=...`

## LLM Provider
Library: `lib/llm/provider.ts`
- Tries Azure OpenAI Chat Completions first using:
  - `AZURE_OPENAI_ENDPOINT`
  - `AZURE_OPENAI_API_KEY`
  - `AZURE_OPENAI_DEPLOYMENT`
- Falls back to OpenAI with `OPENAI_API_KEY`
- Default temperature: `0.4`
- System prompt: project-level prompt is supported via API (stored in DB) and can be threaded in later; currently a sensible default is used in `POST /api/chat/message`.

## Security
- Auth: Clerk middleware; public routes limited to home, widget, and chat APIs
- Domain allowlist: enforced in `POST /api/chat/message` when configured
- Server-side keys only: LLM calls from server routes
- Input validation: basic guards; extend with Zod as needed
- Rate limiting: add per‑project/session limiter (planned)

## Environment Variables
Required for full functionality (set in Vercel project settings):
- Clerk
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
  - `CLERK_SECRET_KEY`
- Supabase
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_KEY`
- Azure OpenAI (preferred)
  - `AZURE_OPENAI_ENDPOINT`
  - `AZURE_OPENAI_API_KEY`
  - `AZURE_OPENAI_DEPLOYMENT`
- OpenAI (fallback)
  - `OPENAI_API_KEY`

- OpenRouter (preferred alternative to OpenAI)
  - `OPENROUTER_API_KEY`
  - `OPENROUTER_MODEL` (e.g., `openai/gpt-4o-mini`, `anthropic/claude-3.5-sonnet`)

## Local Development
```bash
# install
npm install
# run dev (port 3010)
npm run dev
# build
npm run build
```
- Visit `http://localhost:3010`
- Apply DB schema: copy `supabase/schema.sql` into your Supabase SQL editor
- Set local `.env.local` with the variables above when testing LLM/DB

## Deployment (Vercel)
1) Create a new Vercel project from `chatlify`
2) Add environment variables (Clerk, Supabase, LLM)
3) Deploy
4) In Supabase, run `supabase/schema.sql`
5) Create a project in `/dashboard` and set your site domains in allowlist
6) Paste the embed snippet into your site

## Roadmap
- Billing: Stripe with 7‑day trial $30/mo; guard admin access by subscription
- Knowledge base + RAG per project (PDF/URL ingestion, retrieval)
- Lead capture UI in widget (name/email/consent) with CRM/webhook export
- Analytics charts (sessions/day, messages/session, top intents/domains)
- Role-based access for teams, audit logs, API keys per project
- Export (CSV/JSON) for leads/sessions/messages

## Repo Layout (key files)
- `app/page.tsx`: Landing page with live demo + embed snippet
- `public/widget.js`: Drop-in script embedded on customer websites
- `app/widget/page.tsx`: In-iframe widget UI
- `app/dashboard/page.tsx`: Admin panels (projects, settings, leads, history, analytics)
- `app/api/chat/*`: Session, message, event APIs
- `app/api/projects`: Create/list/update projects
- `app/api/admin/*`: Leads/sessions/messages fetchers
- `lib/llm/provider.ts`: Azure OpenAI/OpenAI caller
- `lib/supabase/server.ts`: Supabase admin client
- `supabase/schema.sql`: DB schema

---
Built for pragmatic, secure AI deployments. If you want Stripe billing and RAG next, open an issue or enable those tasks in the backlog.
