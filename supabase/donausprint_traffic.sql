begin;

create table if not exists public.donausprint_traffic (
  singleton boolean primary key default true check (singleton),
  unique_visitors bigint not null default 0,
  page_views bigint not null default 0
);

create table if not exists public.donausprint_traffic_visitors (
  visitor_hash text primary key check (visitor_hash ~ '^[0-9a-f]{64}$')
);

create table if not exists public.donausprint_traffic_loads (
  load_id uuid primary key
);

insert into public.donausprint_traffic (singleton) values (true)
on conflict (singleton) do nothing;

alter table public.donausprint_traffic enable row level security;
alter table public.donausprint_traffic_visitors enable row level security;
alter table public.donausprint_traffic_loads enable row level security;
revoke all on public.donausprint_traffic, public.donausprint_traffic_visitors, public.donausprint_traffic_loads
  from public, anon, authenticated;
grant select on public.donausprint_traffic to service_role;

create or replace function public.donausprint_register_visit(p_load_id uuid, p_visitor_hash text)
returns table (unique_visitors bigint, page_views bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_visitor boolean := false;
begin
  insert into public.donausprint_traffic_loads (load_id) values (p_load_id) on conflict do nothing;
  if not found then
    return query select traffic.unique_visitors, traffic.page_views
      from public.donausprint_traffic as traffic where traffic.singleton;
    return;
  end if;

  if p_visitor_hash is not null then
    insert into public.donausprint_traffic_visitors (visitor_hash) values (p_visitor_hash) on conflict do nothing;
    new_visitor := found;
  end if;

  return query update public.donausprint_traffic as traffic
    set page_views = traffic.page_views + 1,
        unique_visitors = traffic.unique_visitors + case when new_visitor then 1 else 0 end
    where traffic.singleton
    returning traffic.unique_visitors, traffic.page_views;
end;
$$;

revoke all on function public.donausprint_register_visit(uuid,text) from public, anon, authenticated;
grant execute on function public.donausprint_register_visit(uuid,text) to service_role;

notify pgrst, 'reload schema';
commit;
