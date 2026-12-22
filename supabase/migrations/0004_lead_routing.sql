-- Lead routing: send Get Matched requests to up to 3 matching firms.
--
-- Adds only new columns and one new table. Changes no existing rows.
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- firms: let a firm stop receiving requests
-- ---------------------------------------------------------------------------
alter table public.firms
  add column if not exists leads_opt_out boolean not null default false,
  add column if not exists leads_opt_out_at timestamptz;

-- plan ('free' default, 'featured' today) and priority_score already exist and
-- decide who is offered a request first. No billing is attached to them here.

-- ---------------------------------------------------------------------------
-- leads: routing outcome and abuse checks
-- ---------------------------------------------------------------------------
alter table public.leads
  add column if not exists routing_status text,      -- routed | no_match | held | duplicate | disabled
  add column if not exists routing_note text,        -- how firms were chosen, or why it was held
  add column if not exists routed_at timestamptz,
  add column if not exists ip_hash text,             -- salted SHA-256 of the sender IP, for rate limits only
  add column if not exists is_test boolean not null default false;

create index if not exists leads_created_at_idx on public.leads (created_at);
create index if not exists leads_ip_hash_idx on public.leads (ip_hash, created_at);
create index if not exists leads_email_lower_idx on public.leads (lower(email), created_at);

-- ---------------------------------------------------------------------------
-- lead_deliveries: one row per firm that received a lead
-- ---------------------------------------------------------------------------
create table if not exists public.lead_deliveries (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  firm_id uuid references public.firms(id) on delete set null,
  firm_name text,                 -- snapshot, in case the firm is later removed
  recipient_email text not null,  -- address the email went to (the test inbox in test mode)
  match_scope text,               -- referring_firm | city | province
  rank integer,                   -- 1 = offered first
  status text not null default 'pending', -- pending | sent | failed | test
  visibility text not null default 'full', -- full | preview (for a later locked-preview step)
  unlocked_at timestamptz,        -- for a later unlock step
  resend_id text,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  constraint lead_deliveries_status_chk check (status in ('pending', 'sent', 'failed', 'test')),
  constraint lead_deliveries_visibility_chk check (visibility in ('full', 'preview')),
  -- A firm never receives the same lead twice.
  constraint lead_deliveries_lead_firm_uniq unique (lead_id, firm_id)
);

create index if not exists lead_deliveries_firm_idx on public.lead_deliveries (firm_id, created_at);
create index if not exists lead_deliveries_lead_idx on public.lead_deliveries (lead_id);

-- Server-only table: RLS on with no policies, so only the service role key
-- (used by the API route) can read or write it.
alter table public.lead_deliveries enable row level security;
