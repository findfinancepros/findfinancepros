-- FindFinancePros: service tag cleanup
--
-- NOT YET RUN. Review, then run once in the Supabase SQL editor.
-- Everything runs in one transaction, so a failure leaves the data as it was.
--
-- What it does:
--   1. Merges tax-services into tax-advisory, and business-advisory into advisory.
--   2. Fixes the misspelled tag "business valuation" to business-valuation.
--   3. Maps payroll into bookkeeping (the bookkeeping service already covers payroll).
--   4. Adds business-valuation to the services table so its firms get a real page.
--   5. Removes duplicate tags on a firm, keeping the first occurrence's position.
--   6. Applies the same mapping to blog_posts.related_services.
--   7. Deletes the tax-services row from the services table (its URLs now redirect,
--      see next.config.js).
--
-- leads.services_needed is left as submitted, since those are historical requests.
--
-- ---------------------------------------------------------------------------
-- Check BEFORE running (expect: tax-services 63, business-advisory 2,
-- "business valuation" 1, payroll 4, business-valuation 1):
--
--   select tag, count(*) from public.firms, unnest(services) as tag
--   where tag in ('tax-services','business-advisory','business valuation',
--                 'payroll','business-valuation')
--   group by tag order by tag;
--
--   -- firms with a repeated tag (expect 1 row)
--   select slug, services from public.firms
--   where cardinality(services) <> (select count(distinct t) from unnest(services) t);
-- ---------------------------------------------------------------------------

begin;

-- Maps an old tag to its replacement; anything else passes through unchanged.
create or replace function pg_temp.map_service_tag(tag text) returns text
language sql immutable as $$
  select case tag
    when 'tax-services'       then 'tax-advisory'
    when 'business-advisory'  then 'advisory'
    when 'business valuation' then 'business-valuation'
    when 'payroll'            then 'bookkeeping'
    else tag
  end
$$;

-- Maps every tag in an array and drops repeats, keeping first-seen order.
create or replace function pg_temp.clean_service_tags(tags text[]) returns text[]
language sql immutable as $$
  select coalesce(array_agg(tag order by first_pos), '{}')
  from (
    select pg_temp.map_service_tag(t) as tag, min(pos) as first_pos
    from unnest(tags) with ordinality as u(t, pos)
    group by 1
  ) s
$$;

-- 4. New service for the business valuation firms.
insert into public.services (slug, label, description)
values (
  'business-valuation',
  'Business Valuation',
  'Independent business valuations for sales, buyouts, succession, shareholder disputes, estate planning and financing.'
)
on conflict (slug) do nothing;

-- tax-advisory now also stands for preparation and filing work.
update public.services
set description = 'Tax planning, preparation, filing and compliance for businesses and their owners.'
where slug = 'tax-advisory';

-- 1, 2, 3, 5. Firms: only rows whose tags actually change.
update public.firms
set services = pg_temp.clean_service_tags(services),
    updated_at = now()
where services is not null
  and services is distinct from pg_temp.clean_service_tags(services);

-- 6. Blog posts.
update public.blog_posts
set related_services = pg_temp.clean_service_tags(related_services),
    updated_at = now()
where related_services is not null
  and related_services is distinct from pg_temp.clean_service_tags(related_services);

-- 7. Retire the merged service.
delete from public.services where slug = 'tax-services';

commit;

-- ---------------------------------------------------------------------------
-- Check AFTER running (expect no rows from either query):
--
--   select tag, count(*) from public.firms, unnest(services) as tag
--   where tag in ('tax-services','business-advisory','business valuation','payroll')
--   group by tag;
--
--   select distinct tag from public.firms, unnest(services) as tag
--   where tag not in (select slug from public.services);
-- ---------------------------------------------------------------------------
