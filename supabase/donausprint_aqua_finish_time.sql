begin;

alter table public.donausprint_scores
  add column if not exists finish_ms integer
  check (finish_ms is null or (game = 'aqua' and score = 100 and finish_ms between 1200 and 60000));

create index if not exists donausprint_scores_aqua_time
  on public.donausprint_scores (market, play_day, score desc, finish_ms asc nulls last)
  where game = 'aqua';

notify pgrst, 'reload schema';
commit;
