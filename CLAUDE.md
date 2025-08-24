# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Chatlabz.ai (codebase name: Chatlify) is a multi-tenant, production-ready platform for embeddable AI chat widgets. Businesses add one snippet to their site to launch an intelligent assistant that answers questions, captures leads, and provides analytics. Creators manage projects in a secure dashboard with knowledge uploads, brand theming, and optional billing.

**Status**: Implemented end-to-end MVP with production hardening. Ready for real users.

## Development Commands

```bash
# Install dependencies
npm install

# Run development server (port 3010)
npm run dev

# Build for production
npm run build

# Start production server (port 3010)
npm run start

# Run linting
npm run lint
```

## Architecture

### Tech Stack
- **Frontend**: Next.js 14 with App Router, React 18, Tailwind CSS (shadcn-style)
- **Authentication**: Clerk (clerkMiddleware + ClerkProvider)
- **Database**: Supabase (PostgreSQL + Storage)
- **AI/LLM**: OpenRouter (primary), OpenAI (fallback), models configurable via env
- **Payments**: Stripe (subscription with 7-day trial)
- **Deployment**: Optimized for Vercel

### Key Directories
- `app/` - Next.js App Router pages and API routes
  - `(auth)/` - Authentication pages (sign-in, sign-up)
  - `api/` - REST API endpoints
    - `admin/` - Admin data endpoints (leads, messages, sessions)
    - `billing/` - Stripe integration (checkout, webhook, entitlement)
    - `chat/` - Chat functionality (session, message, event)
    - `rag/` - Knowledge base and document management
    - `widget/` - Widget token generation
  - `dashboard/` - Admin dashboard with tabs for projects, settings, leads, history, analytics
  - `widget/` - Embeddable widget UI (rendered in iframe)
- `lib/` - Shared utilities
  - `llm/provider.ts` - LLM provider abstraction (Azure OpenAI/OpenAI/OpenRouter)
  - `supabase/server.ts` - Supabase admin client
  - `security/widget.ts` - Widget security token generation/verification
- `public/widget.js` - Drop-in script for embedding on customer websites
- `supabase/schema.sql` - Database schema

### Database Schema
Key tables:
- `projects` - User projects with domain allowlist and system prompts
- `project_members` - Role-based access per project (owner|admin|editor|viewer)
- `users` - User profiles mirrored from Clerk on first visit
- `chat_sessions` - Chat session tracking with optional lead_id
- `chat_messages` - Message history (user/assistant roles)
- `leads` - Lead capture data (name, email, phone, consent)
- `events` - Analytics events with JSONB data
- `subscriptions` - Stripe subscription status tied to owner_id
- `knowledge_docs` - RAG knowledge base documents (text/url/pdf sources)

Storage paths: `<bucket>/<projectId>/<container>/<filename>` (default container: `kb`)

### API Flow
1. Host page loads `public/widget.js`
2. Loader injects floating button + iframe to `/widget?projectId=...&origin=...&ts=...&token=...`
3. `/api/widget/token` signs a short-lived token when `WIDGET_SIGNING_SECRET` is set
4. `/api/chat/session` verifies token and returns `sessionId`
5. `/api/chat/message` verifies token, validates domain against allowlist, fetches RAG docs, calls LLM, logs messages, returns response
6. Admin views data through dashboard using admin APIs

## Path Aliases
The project uses TypeScript path aliases:
- `@/lib/*` → `lib/*`
- `@/components/*` → `components/*`

## Environment Variables

### Required
- **Clerk**: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
- **Supabase**: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_KB_BUCKET`
- **App URL**: `NEXT_PUBLIC_APP_URL`
- **Security**: `WIDGET_SIGNING_SECRET`

### LLM (at least one required)
- **OpenRouter** (primary): `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` (e.g., `openai/gpt-4o-mini`)
- **OpenAI** (fallback): `OPENAI_API_KEY`, `OPENAI_MODEL` (default: `gpt-4o-mini`)
- **Azure OpenAI** (alternative): `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT`

### Billing (optional)
- **Stripe**: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PRICE_ID`

## Security Features
- Clerk authentication throughout with App Router `clerkMiddleware`
- Domain allowlist enforcement on every chat request
- Signed tokens: HMAC(`projectId|origin|ts`) for widget authentication
- Storage isolation: per-project paths `<bucket>/<projectId>/<container>/<filename>`
- Server-side LLM calls only - no API keys in browser
- Entitlement gating for premium features (RAG ingestion, etc.)
- Multi-tenancy: owner_id and project_members roles for access control

## Testing Approach
Check README.md or package.json for testing commands. The project uses Next.js built-in linting (`npm run lint`).

## Code Conventions
- TypeScript strict mode enabled
- React 18 with functional components
- Tailwind CSS for styling (shadcn-style components)
- RESTful API design
- Server-side data fetching and validation
- Zod for input validation where applicable
- Clean multi-tenant model with per-project data segregation

## API Endpoints Reference

### Widget/Runtime
- `POST /api/chat/session` - Create chat session
- `POST /api/chat/message` - Send message with domain validation
- `GET /api/widget/token` - Generate signed widget token
- `POST /api/leads` - Capture lead information

### Projects & Admin
- `POST /api/projects` - Create project with owner membership
- `GET /api/projects` - List user's projects
- `PUT /api/projects` - Update allowlist/system prompt
- `GET /api/admin/leads?projectId=...` - Fetch project leads
- `GET /api/admin/sessions?projectId=...` - Fetch chat sessions
- `GET /api/admin/messages?projectId=...` - Fetch chat messages

### Knowledge Base (RAG)
- `POST /api/rag/doc` - Insert text/URL content (entitlement-gated)
- `POST /api/rag/upload` - Upload PDF to Storage

### Billing
- `POST /api/billing/checkout` - Create Stripe session with 7-day trial
- `POST /api/billing/webhook` - Handle Stripe webhooks
- `GET /api/billing/entitlement` - Check subscription status

### User Management
- `POST /api/user/init` - Upsert Clerk profile to database

## LLM Strategy
- Primary: OpenRouter with configurable model via `OPENROUTER_MODEL`
- Fallback: OpenAI with `OPENAI_MODEL` (default: `gpt-4o-mini`)
- RAG: Fetches up to 6 knowledge_docs and appends to prompt context
- Temperature: 0.4 for consistent responses