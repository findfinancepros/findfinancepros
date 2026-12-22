-- Firm claims: firms sign in with a one-time email code, claim their
-- listing, edit it, and see the requests sent to them.
--
-- Adds new tables, policies, a trigger and a storage bucket. Changes no
-- existing rows. Safe to run more than once.
--
-- Rules this schema enforces:
--   * One login per firm (firm_users.firm_id is unique). Team members are a
--     planned premium feature: allow more rows per firm then, with a role.
--   * A signed-in owner can update only their own firm, and only the columns
--     granted below. Name and city are not among them: those changes go to
--     firm_change_requests and wait for the site owner's review.
--   * Every change an owner makes through their own sign-in is written to
--     firm_edit_log by a trigger. Server-side admin actions log themselves.

-- ---------------------------------------------------------------------------
-- firm_users: who can manage a firm
-- ---------------------------------------------------------------------------
create table if not exists public.firm_users (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'owner',
  created_at timestamptz not null default now(),
  -- 'member' is reserved for the premium team feature.
  constraint firm_users_role_chk check (role in ('owner')),
  -- One login per firm for now.
  constraint firm_users_one_per_firm unique (firm_id)
);
create index if not exists firm_users_user_idx on public.firm_users (user_id);

-- Firms the signed-in user manages. Security definer so policies can call it
-- without recursing through firm_users' own policy.
create or replace function public.my_firm_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select firm_id from public.firm_users where user_id = auth.uid()
$$;
revoke all on function public.my_firm_ids() from public;
grant execute on function public.my_firm_ids() to authenticated;

-- ---------------------------------------------------------------------------
-- firm_claims: every claim request and how it was decided
-- ---------------------------------------------------------------------------
create table if not exists public.firm_claims (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  kind text not null default 'claim',          -- claim | dispute (firm already claimed)
  method text not null,                        -- domain_match | manual
  status text not null default 'pending',      -- pending | approved | rejected | withdrawn
  reason text,                                 -- why it needs review
  email_domain text,
  website_domain text,
  matches_listed_email boolean not null default false,
  claimant_name text,
  claimant_role text,
  message text,
  accuracy_confirmed_at timestamptz not null default now(),
  reviewed_by text,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  constraint firm_claims_kind_chk check (kind in ('claim', 'dispute')),
  constraint firm_claims_method_chk check (method in ('domain_match', 'manual')),
  constraint firm_claims_status_chk check (status in ('pending', 'approved', 'rejected', 'withdrawn'))
);
create index if not exists firm_claims_status_idx on public.firm_claims (status, created_at);
create index if not exists firm_claims_firm_idx on public.firm_claims (firm_id);
-- One open claim per person per firm.
create unique index if not exists firm_claims_one_open
  on public.firm_claims (firm_id, user_id) where status = 'pending';

-- ---------------------------------------------------------------------------
-- firm_change_requests: name and city changes waiting for review
-- ---------------------------------------------------------------------------
create table if not exists public.firm_change_requests (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  field text not null,                         -- name | city
  old_value text,
  new_value text not null,                     -- for city: the cities.slug
  status text not null default 'pending',      -- pending | approved | rejected | replaced
  reviewed_by text,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  constraint firm_change_requests_field_chk check (field in ('name', 'city')),
  constraint firm_change_requests_status_chk check (status in ('pending', 'approved', 'rejected', 'replaced'))
);
create index if not exists firm_change_requests_status_idx on public.firm_change_requests (status, created_at);
create unique index if not exists firm_change_requests_one_open
  on public.firm_change_requests (firm_id, field) where status = 'pending';

-- ---------------------------------------------------------------------------
-- firm_edit_log: every change to a claimed listing, by owner or admin
-- ---------------------------------------------------------------------------
create table if not exists public.firm_edit_log (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid references public.firms(id) on delete set null,
  firm_slug text,
  actor_user_id uuid,
  actor_email text,
  actor_role text not null,                    -- owner | admin | system
  action text not null,                        -- edit | claim_approved | claim_rejected | change_approved | ...
  changes jsonb not null default '{}'::jsonb,  -- { field: { from, to } }
  created_at timestamptz not null default now(),
  constraint firm_edit_log_role_chk check (actor_role in ('owner', 'admin', 'system'))
);
create index if not exists firm_edit_log_firm_idx on public.firm_edit_log (firm_id, created_at desc);
create index if not exists firm_edit_log_created_idx on public.firm_edit_log (created_at desc);

-- ---------------------------------------------------------------------------
-- auth_code_requests: rate limits for sign-in codes (server only)
-- ---------------------------------------------------------------------------
create table if not exists public.auth_code_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists auth_code_requests_email_idx on public.auth_code_requests (lower(email), created_at);
create index if not exists auth_code_requests_ip_idx on public.auth_code_requests (ip_hash, created_at);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.firm_users enable row level security;
alter table public.firm_claims enable row level security;
alter table public.firm_change_requests enable row level security;
alter table public.firm_edit_log enable row level security;
alter table public.auth_code_requests enable row level security; -- no policies: server only

drop policy if exists "firm_users read own" on public.firm_users;
create policy "firm_users read own" on public.firm_users
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "firm_claims read own" on public.firm_claims;
create policy "firm_claims read own" on public.firm_claims
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "firm_change_requests read own firm" on public.firm_change_requests;
create policy "firm_change_requests read own firm" on public.firm_change_requests
  for select to authenticated using (firm_id in (select public.my_firm_ids()));

drop policy if exists "firm_edit_log read own firm" on public.firm_edit_log;
create policy "firm_edit_log read own firm" on public.firm_edit_log
  for select to authenticated using (firm_id in (select public.my_firm_ids()));

-- Requests sent to the owner's firm.
drop policy if exists "lead_deliveries read own firm" on public.lead_deliveries;
create policy "lead_deliveries read own firm" on public.lead_deliveries
  for select to authenticated using (firm_id in (select public.my_firm_ids()));

drop policy if exists "leads read own firm" on public.leads;
create policy "leads read own firm" on public.leads
  for select to authenticated using (
    firm_id in (select public.my_firm_ids())
    or id in (select d.lead_id from public.lead_deliveries d where d.firm_id in (select public.my_firm_ids()))
  );

-- firms: an owner can update their own firm (any status), and read it even
-- if it is not active.
drop policy if exists "firms owner read" on public.firms;
create policy "firms owner read" on public.firms
  for select to authenticated using (id in (select public.my_firm_ids()));

drop policy if exists "firms owner update" on public.firms;
create policy "firms owner update" on public.firms
  for update to authenticated
  using (id in (select public.my_firm_ids()))
  with check (id in (select public.my_firm_ids()));

-- Column limits. The site's anon and signed-in roles could write any column
-- by default (RLS was the only guard). Writes now need the service role,
-- except these columns for a firm's own owner.
revoke insert, update, delete, truncate on public.firms from anon, authenticated;
grant update (description, services, phone, email, website, logo_url, leads_opt_out, leads_opt_out_at, updated_at)
  on public.firms to authenticated;

-- ---------------------------------------------------------------------------
-- Log owner edits made with their own sign-in
-- ---------------------------------------------------------------------------
create or replace function public.firms_log_owner_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  diff jsonb := '{}'::jsonb;
  col text;
  uid uuid := auth.uid();
begin
  -- Service role (admin and server) writes have no user and log themselves.
  if uid is null then
    return new;
  end if;
  foreach col in array array['description', 'services', 'phone', 'email', 'website', 'logo_url', 'leads_opt_out'] loop
    if (to_jsonb(old) -> col) is distinct from (to_jsonb(new) -> col) then
      diff := diff || jsonb_build_object(col, jsonb_build_object('from', to_jsonb(old) -> col, 'to', to_jsonb(new) -> col));
    end if;
  end loop;
  if diff <> '{}'::jsonb then
    insert into public.firm_edit_log (firm_id, firm_slug, actor_user_id, actor_email, actor_role, action, changes)
    values (
      new.id,
      new.slug,
      uid,
      (select fu.email from public.firm_users fu where fu.firm_id = new.id and fu.user_id = uid),
      'owner',
      case when diff ? 'leads_opt_out' and (select count(*) from jsonb_object_keys(diff)) = 1 then 'leads_paused_changed' else 'edit' end,
      diff
    );
  end if;
  return new;
end
$$;

drop trigger if exists firms_log_owner_edit on public.firms;
create trigger firms_log_owner_edit
  after update on public.firms
  for each row execute function public.firms_log_owner_edit();

-- ---------------------------------------------------------------------------
-- Logo storage: public bucket, uploads only through the server (service role)
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('firm-logos', 'firm-logos', true, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
    on conflict (id) do nothing;
  end if;
end
$$;
