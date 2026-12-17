-- Brand outreach (/admin/outreach): brands the studio found, the emails drafted for them,
-- and the addresses that asked not to be contacted.
-- Run once in the Supabase SQL editor. Safe to run again.

create table if not exists brand_leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- Bare domain (no www), one lead per brand.
  domain text not null unique,
  website text not null,
  category text not null check (category in ('food', 'family', 'travel')),
  why_fit text not null default '',
  hook text not null default '',
  pitch_service text not null default '',
  contact_email text,
  contact_name text,
  contact_role text,
  -- Where the address was published. Kept as the record that it was conspicuously published (CASL).
  contact_source_url text,
  contact_verified boolean not null default false,
  verify_note text,
  status text not null default 'suggested'
    check (status in ('suggested', 'ready', 'sent', 'replied', 'declined', 'bounced', 'skipped', 'opted_out')),
  notes text,
  optout_token uuid not null unique default gen_random_uuid(),
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists brand_leads_status_idx on brand_leads (status);

create table if not exists outreach_messages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references brand_leads (id) on delete cascade,
  kind text not null check (kind in ('intro', 'followup1', 'followup2')),
  subject text not null default '',
  body text not null default '',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'sending', 'sent', 'cancelled', 'failed')),
  send_after timestamptz,
  -- SMTP Message-ID, so follow-ups thread under the intro and replies can be matched.
  message_id text,
  sent_to text,
  sent_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lead_id, kind)
);

create index if not exists outreach_messages_due_idx on outreach_messages (send_after) where status = 'scheduled';
create index if not exists outreach_messages_sent_idx on outreach_messages (sent_at) where status = 'sent';
create index if not exists outreach_messages_mid_idx on outreach_messages (message_id);

create table if not exists outreach_optouts (
  email text primary key,
  created_at timestamptz not null default now()
);

-- The last inbox message the reply check has read, so each run only looks at new mail.
create table if not exists outreach_state (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- Server code uses the service-role key, which bypasses RLS; with no policies, nobody else can read these.
alter table brand_leads enable row level security;
alter table outreach_messages enable row level security;
alter table outreach_optouts enable row level security;
alter table outreach_state enable row level security;

-- Research and drafting run as background jobs (they take minutes, longer than a normal request
-- may run on Netlify). The studio polls the row for progress and the result.
create table if not exists outreach_jobs (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('discover', 'draft')),
  input jsonb not null default '{}',
  status text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed')),
  steps jsonb not null default '[]',
  lead_id uuid references brand_leads (id) on delete set null,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists outreach_jobs_created_idx on outreach_jobs (created_at);

alter table outreach_jobs enable row level security;
