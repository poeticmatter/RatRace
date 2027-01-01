-- The dev version's own leaderboard, apart from the jam version's ratrace_ tables. In the shared game-lab project.
-- Only the leaderboard function (service role) touches these. Browsers have no access at all.

create table public.ratrace_dev_runs (
  id uuid primary key default gen_random_uuid(),
  seed bigint not null,
  rules_fingerprint text not null,
  network_hash text not null,
  issued_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  picks jsonb,
  score bigint,
  life_ms integer,
  wives smallint,
  kids smallint,
  dogs smallint,
  player_id uuid,
  initials text check (initials ~ '^[A-Z]{3}$'),
  is_suspicious boolean not null default false,
  is_hidden boolean not null default false
);

comment on column public.ratrace_dev_runs.is_suspicious is 'Inhumanly fast or even timing. Only a hint for a person to look at; still shown.';
comment on column public.ratrace_dev_runs.is_hidden is 'Set to true by hand to take a run off the leaderboard.';

create index ratrace_dev_runs_board_index on public.ratrace_dev_runs (rules_fingerprint, player_id, score desc)
  where initials is not null and not is_hidden;
create index ratrace_dev_runs_network_index on public.ratrace_dev_runs (network_hash, issued_at);

alter table public.ratrace_dev_runs enable row level security;
revoke all on public.ratrace_dev_runs from anon, authenticated;
grant select, insert, update on public.ratrace_dev_runs to service_role;

-- Each player's best signed run under one set of rules, best first.
create function public.ratrace_dev_board(p_fingerprint text)
returns table (place bigint, player_id uuid, initials text, seed bigint, score bigint, life_ms integer,
               wives smallint, kids smallint, dogs smallint)
language sql stable security invoker set search_path = ''
as $$
  with best as (
    select distinct on (r.player_id) r.*
    from public.ratrace_dev_runs r
    where r.rules_fingerprint = p_fingerprint and r.initials is not null and not r.is_hidden
    order by r.player_id, r.score desc, r.finished_at
  )
  select row_number() over (order by b.score desc, b.finished_at), b.player_id, b.initials, b.seed,
         b.score, b.life_ms, b.wives, b.kids, b.dogs
  from best b
  order by 1;
$$;

-- The place a score takes among the other players.
create function public.ratrace_dev_place_of(p_fingerprint text, p_score bigint, p_player_id uuid)
returns bigint
language sql stable security invoker set search_path = ''
as $$
  select count(*) + 1 from public.ratrace_dev_board(p_fingerprint) b
  where b.score >= p_score and b.player_id is distinct from p_player_id;
$$;

revoke execute on function public.ratrace_dev_board(text) from public, anon, authenticated;
revoke execute on function public.ratrace_dev_place_of(text, bigint, uuid) from public, anon, authenticated;
grant execute on function public.ratrace_dev_board(text) to service_role;
grant execute on function public.ratrace_dev_place_of(text, bigint, uuid) to service_role;
