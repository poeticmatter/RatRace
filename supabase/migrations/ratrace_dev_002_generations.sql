-- Runs can now have several generations. Each life is timed by itself, and each generation has its own board.

-- How far the family got. `picks` holds every life from now on: [{ child, picks }, ...].
alter table public.ratrace_dev_runs
  add column generation smallint not null default 1,
  add column first_name smallint;

comment on column public.ratrace_dev_runs.first_name is 'A place in the list of first names in js/names.js, or null for the one who started the family.';

-- When the clock of each life started and stopped, by the server's own time. `life` counts from 0.
create table public.ratrace_dev_lives (
  run_id uuid not null references public.ratrace_dev_runs (id) on delete cascade,
  life smallint not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  primary key (run_id, life)
);

alter table public.ratrace_dev_lives enable row level security;
revoke all on public.ratrace_dev_lives from anon, authenticated;
grant select, insert, update on public.ratrace_dev_lives to service_role;

drop function public.ratrace_dev_place_of(text, bigint, uuid);
drop function public.ratrace_dev_board(text);

-- Each player's best signed run that ended in this generation, best first. The last board also has all later generations.
create function public.ratrace_dev_board(p_fingerprint text, p_board integer, p_last_board integer)
returns table (place bigint, player_id uuid, initials text, seed bigint, score bigint, life_ms integer,
               wives smallint, kids smallint, dogs smallint, generation smallint, first_name smallint)
language sql stable security invoker set search_path = ''
as $$
  with best as (
    select distinct on (r.player_id) r.*
    from public.ratrace_dev_runs r
    where r.rules_fingerprint = p_fingerprint and least(r.generation, p_last_board) = p_board
      and r.initials is not null and not r.is_hidden
    order by r.player_id, r.score desc, r.finished_at
  )
  select row_number() over (order by b.score desc, b.finished_at), b.player_id, b.initials, b.seed,
         b.score, b.life_ms, b.wives, b.kids, b.dogs, b.generation, b.first_name
  from best b
  order by 1;
$$;

-- The place a score takes among the other players on the same board.
create function public.ratrace_dev_place_of(p_fingerprint text, p_board integer, p_last_board integer, p_score bigint, p_player_id uuid)
returns bigint
language sql stable security invoker set search_path = ''
as $$
  select count(*) + 1 from public.ratrace_dev_board(p_fingerprint, p_board, p_last_board) b
  where b.score >= p_score and b.player_id is distinct from p_player_id;
$$;

revoke execute on function public.ratrace_dev_board(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.ratrace_dev_place_of(text, integer, integer, bigint, uuid) from public, anon, authenticated;
grant execute on function public.ratrace_dev_board(text, integer, integer) to service_role;
grant execute on function public.ratrace_dev_place_of(text, integer, integer, bigint, uuid) to service_role;
