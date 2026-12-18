-- HPI: aggregate counters plus consent-based pseudonymous browser counters.
begin;
create table if not exists public.hpi_analytics_totals (
  singleton boolean primary key default true check(singleton),
  page_views bigint not null default 0,
  reloads bigint not null default 0,
  starts bigint not null default 0,
  completions bigint not null default 0
);
insert into public.hpi_analytics_totals(singleton) values(true) on conflict do nothing;
create table if not exists public.hpi_analytics_browsers (
  browser_hash text primary key check(browser_hash ~ '^[0-9a-f]{64}$'),
  page_views bigint not null default 0,
  reloads bigint not null default 0,
  starts bigint not null default 0,
  completions bigint not null default 0,
  country text not null default 'XX' check(country ~ '^[A-Z]{2}$'),
  device text not null default 'unknown' check(device in ('mobile','tablet','desktop','unknown')),
  first_seen date not null default current_date,
  last_seen date not null default current_date
);
alter table public.hpi_analytics_totals enable row level security;
alter table public.hpi_analytics_browsers enable row level security;
revoke all on public.hpi_analytics_totals,public.hpi_analytics_browsers from public,anon,authenticated;
create or replace function public.hpi_analytics_record(p_event text,p_hash text default null,p_country text default 'XX',p_device text default 'unknown',p_reload boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_event is null or p_event not in ('visit','identify','start','complete','forget') or (p_hash is not null and p_hash !~ '^[0-9a-f]{64}$') or p_country is null or p_country !~ '^[A-Z]{2}$' or p_device is null or p_device not in ('mobile','tablet','desktop','unknown') or p_reload is null or (p_event in ('identify','forget') and p_hash is null) then
    raise exception 'Invalid event' using errcode='22023';
  end if;
  if p_event='forget' then
    delete from public.hpi_analytics_browsers where browser_hash=p_hash;
    return;
  end if;
  if p_event<>'identify' then
    update public.hpi_analytics_totals set
      page_views=page_views+(p_event='visit')::int,
      reloads=reloads+(p_event='visit' and p_reload)::int,
      starts=starts+(p_event='start')::int,
      completions=completions+(p_event='complete')::int
    where singleton;
  end if;
  if p_hash is not null then
    delete from public.hpi_analytics_browsers where last_seen<current_date-90;
    insert into public.hpi_analytics_browsers(browser_hash,page_views,reloads,starts,completions,country,device)
      values(p_hash,(p_event in ('visit','identify'))::int,(p_event in ('visit','identify') and p_reload)::int,(p_event='start')::int,(p_event='complete')::int,p_country,p_device)
      on conflict(browser_hash) do update set
        page_views=public.hpi_analytics_browsers.page_views+excluded.page_views,
        reloads=public.hpi_analytics_browsers.reloads+excluded.reloads,
        starts=public.hpi_analytics_browsers.starts+excluded.starts,
        completions=public.hpi_analytics_browsers.completions+excluded.completions,
        country=case when excluded.country='XX' then public.hpi_analytics_browsers.country else excluded.country end,
        device=case when excluded.device='unknown' then public.hpi_analytics_browsers.device else excluded.device end,
        last_seen=current_date;
  end if;
end; $$;
create or replace function public.hpi_analytics_summary()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'views',t.page_views,'reloads',t.reloads,'starts',t.starts,'completions',t.completions,
    'uniqueBrowsers',(select count(*) from public.hpi_analytics_browsers where last_seen>=current_date-90),
    'trackedViews',(select coalesce(sum(page_views),0) from public.hpi_analytics_browsers where last_seen>=current_date-90),
    'startedBrowsers',(select count(*) from public.hpi_analytics_browsers where last_seen>=current_date-90 and starts>0),
    'repeatBrowsers',(select count(*) from public.hpi_analytics_browsers where last_seen>=current_date-90 and starts>1),
    'repeatStarts',(select coalesce(sum(greatest(starts-1,0)),0) from public.hpi_analytics_browsers where last_seen>=current_date-90),
    'completedBrowsers',(select count(*) from public.hpi_analytics_browsers where last_seen>=current_date-90 and completions>0),
    'devices',(select coalesce(jsonb_object_agg(device,n),'{}'::jsonb) from (select device,count(*) n from public.hpi_analytics_browsers where last_seen>=current_date-90 group by device) d),
    'countries',(select coalesce(jsonb_object_agg(country,n),'{}'::jsonb) from (select country,count(*) n from public.hpi_analytics_browsers where last_seen>=current_date-90 group by country) c)
  ) from public.hpi_analytics_totals t where singleton;
$$;
revoke all on function public.hpi_analytics_record(text,text,text,text,boolean) from public;
revoke all on function public.hpi_analytics_summary() from public;
grant execute on function public.hpi_analytics_record(text,text,text,text,boolean) to anon,authenticated;
grant execute on function public.hpi_analytics_summary() to anon,authenticated;
commit;
