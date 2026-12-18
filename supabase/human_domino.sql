-- Human Domino · 2026 Christmas campaign.
-- Additive, dedicated anonymous table. No personal data or direct table access.
begin;
create table if not exists public.human_domino_acts (
  id uuid primary key,
  parent_id uuid references public.human_domino_acts(id),
  root_id uuid not null,
  generation integer not null check (generation between 1 and 1000000),
  deed text not null check (deed in ('call','help','donate','thank','company','care','own')),
  created_at timestamptz not null default now(),
  check (id <> parent_id)
);
create index if not exists human_domino_root_idx on public.human_domino_acts(root_id);
create index if not exists human_domino_parent_idx on public.human_domino_acts(parent_id);
create index if not exists human_domino_created_idx on public.human_domino_acts(created_at);
alter table public.human_domino_acts enable row level security;
revoke all on table public.human_domino_acts from public, anon, authenticated;

create or replace function public.human_domino_record(p_id uuid, p_parent uuid, p_deed text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  existing public.human_domino_acts%rowtype;
  prev public.human_domino_acts%rowtype;
begin
  if p_id is null or p_deed is null or p_deed not in ('call','help','donate','thank','company','care','own') or p_id = p_parent then
    raise exception 'Invalid contribution' using errcode = '22023';
  end if;
  select * into existing from public.human_domino_acts where id = p_id;
  if found then
    return jsonb_build_object('id',existing.id,'root',existing.root_id,'generation',existing.generation,'deed',existing.deed);
  end if;
  if p_parent is not null then
    select * into prev from public.human_domino_acts where id = p_parent;
    if not found then
      raise exception 'Invitation not found' using errcode = '22023';
    end if;
  end if;
  insert into public.human_domino_acts (id,parent_id,root_id,generation,deed)
  values (p_id,p_parent,coalesce(prev.root_id,p_id),coalesce(prev.generation+1,1),p_deed)
  on conflict (id) do nothing;
  select * into existing from public.human_domino_acts where id=p_id;
  return jsonb_build_object('id',existing.id,'root',existing.root_id,'generation',existing.generation,'deed',existing.deed);
end; $$;

create or replace function public.human_domino_stats(p_ref uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  member public.human_domino_acts%rowtype;
  all_count bigint;
  campaign_count bigint;
  root_count bigint := null;
  next_count bigint := null;
begin
  select count(*), count(*) filter (where created_at >= timestamptz '2026-12-18 00:00:00+01' and created_at < timestamptz '2026-12-26 00:00:00+01')
    into all_count,campaign_count from public.human_domino_acts;
  if p_ref is not null then
    select * into member from public.human_domino_acts where id=p_ref;
    if found then
      select count(*) into root_count from public.human_domino_acts where root_id=member.root_id;
      select count(*) into next_count from public.human_domino_acts where parent_id=member.id;
    end if;
  end if;
  return jsonb_build_object('total',all_count,'campaign',campaign_count,'valid',member.id is not null,'chain',root_count,'direct',next_count,'generation',member.generation,'deed',member.deed);
end; $$;
revoke all on function public.human_domino_record(uuid,uuid,text) from public;
revoke all on function public.human_domino_stats(uuid) from public;
grant execute on function public.human_domino_record(uuid,uuid,text) to anon,authenticated;
grant execute on function public.human_domino_stats(uuid) to anon,authenticated;
commit;
