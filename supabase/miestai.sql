-- Narių skaičius pagal miestą („Naujoji Akmenė 32 nariai“).
-- Įvykdyti vieną kartą: Supabase > SQL Editor > New query > įklijuoti viską > Run. Galima kartoti.
-- Esamų duomenų nekeičia ir netrina.
begin;

create table if not exists towns (name text primary key);
insert into towns values
  ('Akmenė'),('Alytus'),('Anykščiai'),('Ariogala'),('Baltoji Vokė'),('Birštonas'),('Biržai'),('Daugai'),
  ('Druskininkai'),('Dūkštas'),('Dusetos'),('Eišiškės'),('Elektrėnai'),('Ežerėlis'),('Gargždai'),('Garliava'),
  ('Gelgaudiškis'),('Grigiškės'),('Ignalina'),('Jieznas'),('Jonava'),('Joniškėlis'),('Joniškis'),('Jurbarkas'),
  ('Kaišiadorys'),('Kalvarija'),('Kaunas'),('Kavarskas'),('Kazlų Rūda'),('Kėdainiai'),('Kelmė'),('Kybartai'),
  ('Klaipėda'),('Kretinga'),('Kudirkos Naumiestis'),('Kupiškis'),('Kuršėnai'),('Lazdijai'),('Lentvaris'),('Linkuva'),
  ('Marijampolė'),('Mažeikiai'),('Molėtai'),('Naujoji Akmenė'),('Nemenčinė'),('Neringa'),('Obeliai'),('Pabradė'),
  ('Pagėgiai'),('Pakruojis'),('Palanga'),('Pandėlys'),('Panemunė'),('Panevėžys'),('Papilė'),('Pasvalys'),
  ('Plungė'),('Priekulė'),('Prienai'),('Radviliškis'),('Ramygala'),('Raseiniai'),('Rietavas'),('Rokiškis'),
  ('Rūdiškės'),('Salantai'),('Seda'),('Simnas'),('Skaudvilė'),('Skuodas'),('Smalininkai'),('Subačius'),
  ('Šakiai'),('Šalčininkai'),('Šeduva'),('Šiauliai'),('Šilalė'),('Šilutė'),('Širvintos'),('Švenčionėliai'),
  ('Švenčionys'),('Tauragė'),('Telšiai'),('Tytuvėnai'),('Trakai'),('Troškūnai'),('Ukmergė'),('Utena'),
  ('Užventis'),('Vabalninkas'),('Varėna'),('Varniai'),('Veisiejai'),('Venta'),('Viekšniai'),('Vievis'),
  ('Vilkaviškis'),('Vilkija'),('Vilnius'),('Virbalis'),('Visaginas'),('Zarasai'),('Žagarė'),('Žiežmariai')
on conflict do nothing;

create table if not exists member_towns (
  user_id uuid primary key references profiles(id) on delete cascade,
  town text not null references towns(name)
);

alter table towns        enable row level security;  -- no policies: definer functions only
alter table member_towns enable row level security;  -- no policies: definer functions only

-- Choose (or, with null, remove) the caller's town. Only names from the towns list are accepted.
create or replace function set_town(p_town text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid();
begin
  perform _active_profile();
  perform _rate_limit('set_town', 20, interval '1 day');
  if p_town is null then delete from member_towns where user_id = uid; return; end if;
  if not exists (select 1 from towns where name = p_town) then raise exception 'bad_town'; end if;
  insert into member_towns(user_id, town) values (uid, p_town)
  on conflict (user_id) do update set town = excluded.town;
end $$;

-- How the community grows: members per town, biggest first. Totals only, never who.
create or replace function community_towns() returns table (town text, members int, mine boolean)
language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid();
begin
  perform _active_profile();
  perform _rate_limit('community_towns', 120, interval '1 hour');
  return query
    select m.town, count(*)::int, bool_or(m.user_id = uid)
    from member_towns m group by m.town order by count(*) desc, m.town;
end $$;

-- Same as before, plus the town in "Atsisiųsti mano duomenis".
create or replace function export_my_data() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform _rate_limit('export', 5, interval '1 day');
  return jsonb_build_object(
    'exported_at', now(),
    'account', (select jsonb_build_object('email', email, 'created_at', created_at) from auth.users where id = uid),
    'profile', (select to_jsonb(p) from profiles p where id = uid),
    'private', (select jsonb_build_object('birth_date', birth_date, 'guardian_email', guardian_email,
                  'guardian_confirmed', guardian_confirmed, 'guardian_confirmed_at', guardian_confirmed_at)
                from profile_private where id = uid),
    'avatar', (select jsonb_build_object('code', code, 'visible', visible) from avatars where user_id = uid),
    'town', (select town from member_towns where user_id = uid),
    'consents', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'version', version,
                  'accepted_at', accepted_at) order by accepted_at), '[]') from consents where user_id = uid),
    'my_requests', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'category', r.category,
                  'urgency', r.urgency, 'body', r.body, 'radius_m', r.radius_m, 'status', r.status,
                  'created_at', r.created_at, 'done_at', r.done_at, 'thanks_note', r.thanks_note,
                  'on_behalf', r.on_behalf, 'needed_on', r.needed_on, 'trip_city', r.trip_city,
                  'trip_area', r.trip_area, 'trip_time', r.trip_time, 'dest_address', rp.dest_address,
                  'exact_lat', ST_Y(rp.exact_location::geometry), 'exact_lng', ST_X(rp.exact_location::geometry),
                  'address_note', rp.address_note) order by r.created_at), '[]')
                from requests r left join request_private rp on rp.request_id = r.id where r.author_id = uid),
    'helped_requests', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'category', category,
                  'status', status, 'accepted_at', accepted_at, 'thanks_note', thanks_note)), '[]')
                from requests where helper_id = uid),
    'messages_sent', (select coalesce(jsonb_agg(jsonb_build_object('request_id', request_id, 'kind', kind,
                  'body', body, 'created_at', created_at) order by created_at), '[]')
                from messages where sender_id = uid),
    'blocks', (select coalesce(jsonb_agg(jsonb_build_object('blocked_id', blocked_id, 'created_at', created_at)), '[]')
                from blocks where blocker_id = uid),
    'reports_made', (select coalesce(jsonb_agg(jsonb_build_object('reason', reason, 'status', status,
                  'created_at', created_at)), '[]') from reports where reporter_id = uid),
    'push_subscriptions', (select count(*) from push_subscriptions where user_id = uid),
    'notification_prefs', (select to_jsonb(np) - 'user_id' from notification_prefs np where user_id = uid)
  );
end $$;

revoke all on table towns, member_towns from public, anon, authenticated;
grant all on table towns, member_towns to service_role;
revoke execute on function set_town(text), community_towns() from public, anon, authenticated;
grant execute on function set_town(text), community_towns() to authenticated;

commit;
