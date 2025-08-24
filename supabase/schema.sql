-- Chatlify minimal schema
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null,
  name text not null,
  domain_allowlist text[],
  system_prompt text,
  created_at timestamp with time zone default now()
);

create table if not exists chat_sessions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  started_at timestamp with time zone default now(),
  lead_id uuid
);

create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references chat_sessions(id) on delete cascade,
  role text check (role in ('user','assistant')),
  content text not null,
  created_at timestamp with time zone default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  name text,
  email text,
  phone text,
  consent boolean default false,
  created_at timestamp with time zone default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  session_id uuid references chat_sessions(id) on delete set null,
  type text not null,
  data jsonb,
  created_at timestamp with time zone default now()
);

-- Users (Clerk users mirrored for reporting/RLS)
create table if not exists users (
  user_id text primary key,
  email text,
  name text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Project members / roles
create table if not exists project_members (
  project_id uuid references projects(id) on delete cascade,
  user_id text not null,
  role text not null check (role in ('owner','admin','editor','viewer')),
  added_at timestamp with time zone default now(),
  primary key (project_id, user_id)
);

-- Subscriptions (per owner)
create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null,
  provider text not null default 'stripe',
  customer_id text,
  subscription_id text,
  price_id text,
  status text,
  current_period_end timestamp with time zone,
  trial_ends_at timestamp with time zone,
  created_at timestamp with time zone default now()
);

-- Knowledge base documents
create table if not exists knowledge_docs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  source text, -- url|text|pdf (future)
  title text,
  content text,
  created_at timestamp with time zone default now()
);

-- Indexes
create index if not exists idx_projects_owner on projects(owner_id);
create index if not exists idx_sessions_project on chat_sessions(project_id);
create index if not exists idx_messages_session on chat_messages(session_id);
create index if not exists idx_leads_project on leads(project_id);
create index if not exists idx_events_project on events(project_id);
create index if not exists idx_members_user on project_members(user_id);
create index if not exists idx_subs_owner on subscriptions(owner_id);
create index if not exists idx_kdocs_project on knowledge_docs(project_id);


