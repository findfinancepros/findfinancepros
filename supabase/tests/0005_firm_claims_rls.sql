-- Row level security checks for 0005. Run on a throwaway local database after
-- local-supabase-stub.sql, 0001, 0002, 0004 and 0005. Expected results are in the echo lines.
\set ON_ERROR_STOP 0
insert into auth.users values ('aaaaaaaa-0000-0000-0000-000000000001','a@abc.com'),('bbbbbbbb-0000-0000-0000-000000000002','b@xyz.com');
insert into public.firms (id, slug, name, city, city_label, province, country, website) values
 ('11111111-0000-0000-0000-000000000001','abc','ABC','toronto','Toronto','ON','Canada','https://abc.com'),
 ('22222222-0000-0000-0000-000000000002','xyz','XYZ','toronto','Toronto','ON','Canada','https://xyz.com');
insert into public.firm_users (firm_id, user_id, email) values ('11111111-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','a@abc.com');
insert into public.leads (id, email, firm_id) values ('33333333-0000-0000-0000-000000000001','v1@x.com',null),('33333333-0000-0000-0000-000000000002','v2@x.com',null),('33333333-0000-0000-0000-000000000003','v3@x.com','11111111-0000-0000-0000-000000000001');
insert into public.lead_deliveries (lead_id, firm_id, recipient_email, status) values ('33333333-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','a@abc.com','sent'),('33333333-0000-0000-0000-000000000002','22222222-0000-0000-0000-000000000002','b@xyz.com','sent');
-- second owner for same firm must fail
insert into public.firm_users (firm_id, user_id, email) values ('11111111-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','b@xyz.com');

set role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-000000000001', false);
\echo -- A updates own firm description (expect UPDATE 1)
update public.firms set description='new desc', leads_opt_out=true where slug='abc';
\echo -- A updates other firm (expect UPDATE 0)
update public.firms set description='hack' where slug='xyz';
\echo -- A changes own name (expect permission denied)
update public.firms set name='Renamed' where slug='abc';
\echo -- A changes own plan (expect permission denied)
update public.firms set plan='featured' where slug='abc';
\echo -- A inserts firm (expect permission denied)
insert into public.firms (slug,name,city,city_label,province,country) values ('n','n','t','t','t','t');
\echo -- A sees deliveries (expect 1) and leads (expect 2: v1 via delivery, v3 direct)
select count(*) as my_deliveries from public.lead_deliveries;
select string_agg(email, ',' order by email) as my_leads from public.leads;
select count(*) as my_firm_users from public.firm_users;
select count(*) as my_log from public.firm_edit_log;
\echo -- A cannot insert firm_users (expect denied by RLS)
insert into public.firm_users (firm_id, user_id, email) values ('22222222-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','a@abc.com');
\echo -- A cannot read auth_code_requests rows (expect 0)
select count(*) from public.auth_code_requests;

select set_config('request.jwt.claim.sub','bbbbbbbb-0000-0000-0000-000000000002', false);
\echo -- B (no firm) sees nothing: deliveries 0, log 0
select count(*) as b_deliveries from public.lead_deliveries;
select count(*) as b_log from public.firm_edit_log;
update public.firms set description='b' where slug='abc';
reset role;
set role anon;
\echo -- anon update (expect denied)
update public.firms set description='anon' where slug='abc';
select count(*) as anon_deliveries from public.lead_deliveries;
reset role;
select slug, description, leads_opt_out from public.firms order by slug;
select actor_role, action, actor_email, changes from public.firm_edit_log;
