-- Count how often each listing is opened, by day.
--
-- Adds one table and one function. Changes no existing rows. Safe to run more
-- than once. Undo: 0006_firm_views_undo.sql.
--
-- Only a total per firm per day is stored: no visitor, address, device or
-- cookie.
create table if not exists public.firm_view_days (
  firm_id uuid not null references public.firms(id) on delete cascade,
  day date not null default (now() at time zone 'utc')::date,
  views integer not null default 0,
  primary key (firm_id, day)
);

alter table public.firm_view_days enable row level security;
revoke all on public.firm_view_days from anon, authenticated;
grant select on public.firm_view_days to authenticated;

drop policy if exists "firm_view_days read own firm" on public.firm_view_days;
create policy "firm_view_days read own firm" on public.firm_view_days
  for select to authenticated using (firm_id in (select public.my_firm_ids()));

create or replace function public.record_firm_view(p_slug text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.firm_view_days (firm_id, day, views)
  select id, (now() at time zone 'utc')::date, 1
  from public.firms
  where slug = p_slug and status = 'active'
  on conflict (firm_id, day) do update set views = public.firm_view_days.views + 1
$$;
revoke all on function public.record_firm_view(text) from public, anon, authenticated;
grant execute on function public.record_firm_view(text) to service_role;
