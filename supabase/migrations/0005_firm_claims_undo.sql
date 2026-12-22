-- Undo 0005_firm_claims.sql. Run only after reverting the code that uses it.
-- Restores the default table grants that existed before 0005.
drop trigger if exists firms_log_owner_edit on public.firms;
drop function if exists public.firms_log_owner_edit();

drop policy if exists "firms owner read" on public.firms;
drop policy if exists "firms owner update" on public.firms;
drop policy if exists "lead_deliveries read own firm" on public.lead_deliveries;
drop policy if exists "leads read own firm" on public.leads;

revoke update (description, services, phone, email, website, logo_url, leads_opt_out, leads_opt_out_at, updated_at)
  on public.firms from authenticated;
grant insert, update, delete, truncate on public.firms to anon, authenticated;

drop table if exists public.firm_edit_log;
drop table if exists public.firm_change_requests;
drop table if exists public.firm_claims;
drop table if exists public.auth_code_requests;
drop table if exists public.firm_users;
drop function if exists public.my_firm_ids();

-- The logo bucket is left in place if it holds files. To remove an empty one:
--   delete from storage.buckets where id = 'firm-logos';
-- Claimed flags set by approved claims, if any, can be cleared with:
--   update public.firms set claimed = false, claimed_by_email = null, claimed_at = null where claimed;
