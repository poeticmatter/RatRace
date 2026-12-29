-- She can have a cat as well as a dog. Runs from before cats have none.
alter table public.ratrace_runs add column cats smallint not null default 0;

-- A function's returned columns can't be changed in place, so the board is dropped and made again.
drop function public.ratrace_board(text);

create function public.ratrace_board(p_fingerprint text)
returns table (place bigint, player_id uuid, initials text, seed bigint, score bigint, life_ms integer,
               wives smallint, kids smallint, dogs smallint, cats smallint)
language sql stable security invoker set search_path = ''
as $$
  with best as (
    select distinct on (r.player_id) r.*
    from public.ratrace_runs r
    where r.rules_fingerprint = p_fingerprint and r.initials is not null and not r.is_hidden
    order by r.player_id, r.score desc, r.finished_at
  )
  select row_number() over (order by b.score desc, b.finished_at), b.player_id, b.initials, b.seed,
         b.score, b.life_ms, b.wives, b.kids, b.dogs, b.cats
  from best b
  order by 1;
$$;

revoke execute on function public.ratrace_board(text) from public, anon, authenticated;
grant execute on function public.ratrace_board(text) to service_role;
