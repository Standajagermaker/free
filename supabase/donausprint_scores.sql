begin;

create table if not exists public.donausprint_scores (
  run_id uuid primary key,
  market text not null check (market ~ '^(DE:[0-9]{5}|AT:[0-9]{4}|CZ:[0-9]{5}|open)$'),
  game text not null check (game in ('race', 'hotel', 'food', 'shop', 'sport')),
  play_day date not null,
  score integer not null check (
    (game = 'race' and score between 26000 and 120000) or
    (game = 'hotel' and score between 0 and 50) or
    (game in ('food', 'shop') and score between 0 and 90) or
    (game = 'sport' and score between 0 and 10)
  ),
  finished_at timestamptz not null default now()
);

-- The shortest race time and highest number of points lead their respective games.
create index if not exists donausprint_scores_race_day
  on public.donausprint_scores (market, play_day, score asc)
  where game = 'race';

create index if not exists donausprint_scores_points_day
  on public.donausprint_scores (market, game, play_day, score desc)
  where game <> 'race';

alter table public.donausprint_scores enable row level security;
revoke all on public.donausprint_scores from public, anon, authenticated;
grant select, insert on public.donausprint_scores to service_role;
notify pgrst, 'reload schema';

commit;
