begin;

alter table public.donausprint_scores
  drop constraint if exists donausprint_scores_game_check,
  drop constraint if exists donausprint_scores_check,
  drop constraint if exists donausprint_scores_score_check,
  add constraint donausprint_scores_game_check
    check (game in ('race', 'hotel', 'food', 'shop', 'sport', 'space', 'aqua')),
  add constraint donausprint_scores_score_check check (
    (game = 'race' and score between 26000 and 120000) or
    (game = 'hotel' and score between 0 and 50) or
    (game in ('food', 'shop') and score between 0 and 90) or
    (game = 'sport' and score between 0 and 10) or
    (game = 'space' and score between 0 and 80) or
    (game = 'aqua' and score between 0 and 100 and score % 4 = 0)
  );

notify pgrst, 'reload schema';
commit;
