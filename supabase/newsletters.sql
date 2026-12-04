-- Newsletters written and sent from the studio (/admin/newsletter).
-- Run once in the Supabase SQL editor. Safe to run again.

create table if not exists newsletters (
  id uuid primary key default gen_random_uuid(),
  subject text not null default '',
  preheader text,
  body text not null default '',
  image text,
  image_alt text,
  button_label text,
  button_url text,
  status text not null default 'draft' check (status in ('draft', 'sending', 'sent')),
  -- Sending goes in batches, in subscriber id order; the last id sent lets an interrupted send resume.
  cursor uuid,
  sent_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz
);

alter table newsletters enable row level security;
