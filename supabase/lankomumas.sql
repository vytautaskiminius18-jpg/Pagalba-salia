-- Anoniminis apsilankymų skaičiavimas: kiek žmonių atidarė programėlę, nuėjo jungtis, paprašė kodo ir prisijungė.
-- Saugomi tik dienos skaičiai. Jokio vardo, el. pašto, IP adreso, įrenginio ar slapuko.
-- Įvykdyti vieną kartą: Supabase > SQL Editor > New query > įklijuoti viską > Run. Galima kartoti.
-- Esamų duomenų nekeičia ir netrina.
begin;

create table if not exists visit_stats (
  day    date not null,
  step   text not null check (step in ('open', 'login', 'code', 'joined')),
  source text not null check (source ~ '^[a-z0-9-]{1,60}$'),  -- ad slug, or 'tiesiai' (no ad)
  n      int  not null default 0,
  primary key (day, step, source)
);
alter table visit_stats enable row level security;  -- no policies: definer function only

-- The only function visitors who are not signed in may call. It can only add 1 to a daily total and returns nothing.
-- Caps keep a prankster from filling the table; wrong input is ignored, so counting never disturbs the app.
create or replace function count_visit(p_step text, p_source text default 'tiesiai') returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  d date := (now() at time zone 'Europe/Vilnius')::date;
  s text := coalesce(p_source, 'tiesiai');
begin
  if p_step is null or p_step not in ('open', 'login', 'code', 'joined') or s !~ '^[a-z0-9-]{1,60}$' then return; end if;
  if not exists (select 1 from visit_stats where day = d and step = p_step and source = s)
     and (select count(*) from visit_stats where day = d) >= 400 then return; end if;
  insert into visit_stats as v (day, step, source, n) values (d, p_step, s, 1)
  on conflict (day, step, source) do update set n = v.n + 1 where v.n < 20000;
end $$;

-- Who may see the totals: only the app's owner. One row, added by hand in the SQL Editor (see SCHEMA_CHANGES.md).
create table if not exists app_owner (user_id uuid primary key references auth.users(id) on delete cascade);
alter table app_owner enable row level security;  -- no policies: definer functions only

-- The last 7 days for the owner; everyone else gets nothing, so the app shows them nothing.
create or replace function visit_totals() returns table (day date, step text, source text, n int)
language sql stable security definer set search_path = public, extensions as $$
  select v.day, v.step, v.source, v.n from visit_stats v
  where exists (select 1 from app_owner o where o.user_id = auth.uid())
    and v.day > (now() at time zone 'Europe/Vilnius')::date - 7
  order by v.day desc, v.n desc
$$;

revoke all on table visit_stats from public, anon, authenticated;
grant all on table visit_stats to service_role;
revoke execute on function count_visit(text, text) from public, anon, authenticated;
grant execute on function count_visit(text, text) to anon, authenticated;
revoke all on table app_owner from public, anon, authenticated;
grant all on table app_owner to service_role;
revoke execute on function visit_totals() from public, anon, authenticated;
grant execute on function visit_totals() to authenticated;

commit;
