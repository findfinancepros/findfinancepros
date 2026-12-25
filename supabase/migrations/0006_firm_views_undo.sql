-- Undo 0006_firm_views.sql. Deletes the view counts collected so far.
drop function if exists public.record_firm_view(text);
drop table if exists public.firm_view_days;
