-- Pagalba šalia: Supabase schema (Postgres + PostGIS). Run once in Supabase SQL Editor.
-- Principle: clients NEVER read open requests directly. Everything goes through the RPC functions below.
--
-- Revision 3 (help flow: offer -> author confirms -> delivered -> done; timeouts; planned trips;
-- radius expansion with coarse location; notification preferences). Revision 2 = security + GDPR/BDAR.
-- Summary of changes is in supabase/SCHEMA_CHANGES.md. Every security invariant from CLAUDE.md is kept
-- or strengthened; the exact address now reaches a helper only after the AUTHOR confirms that helper.
--
-- Legal parameters (CONFIRM WITH A LAWYER before launch):
--   * Minimum age 14 = Lithuanian age of digital consent (ADTAĮ art. 6, GDPR art. 8).
--   * 14-17: verifiable guardian consent is recorded in `consents` (kind 'guardian').
--   * Retention periods: see purge_old_data() below.

-- Supabase installs extensions into the `extensions` schema. All functions therefore use
-- search_path = public, extensions (rev. 1 used only `public`, which breaks PostGIS calls on Supabase).
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
grant usage on schema extensions to anon, authenticated, service_role;  -- Supabase default, made explicit
set search_path = public, extensions;

create type request_category as enum ('shop','pharmacy','ride','car','fix','carry','other');
-- 'planned' = a specific date (needed_on); the request is published automatically a few days before.
create type request_urgency  as enum ('now','today','week','planned');
-- open -> offered (a helper offered; hidden from others; chat, NO address)
--      -> accepted (author confirmed this helper; helper sees the address)
--      -> delivered (helper says it is done) -> done (author confirms; or auto after 24 h)
create type request_status   as enum ('open','offered','accepted','delivered','done','cancelled');
create type consent_kind     as enum ('terms','privacy','guardian');

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------

-- Public profile. Readable only by the owner and by people who share a request with the owner
-- (data minimisation; rev. 1 let every signed-in user list every profile).
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  skills request_category[] not null default '{}',
  helped_count int not null default 0,
  created_at timestamptz not null default now()
);

-- Drawn avatar (rev. 4). The code is only digits (parts of a drawing, see src/lib/avatar.ts): no text,
-- links or photos. Other people get it only through request_avatars(), and only while visible is true.
create table avatars (
  user_id uuid primary key references profiles(id) on delete cascade,
  code text not null check (code ~ '^a[0-9](\.[0-9]){6,12}$'),
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Towns a member can choose, and the choice. Shown to others only as totals per town (community_towns()).
-- Keep the list equal to src/lib/towns.json.
create table towns (name text primary key);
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
  ('Vilkaviškis'),('Vilkija'),('Vilnius'),('Virbalis'),('Visaginas'),('Zarasai'),('Žagarė'),('Žiežmariai');

create table member_towns (
  user_id uuid primary key references profiles(id) on delete cascade,
  town text not null references towns(name)
);

-- Private profile data (only the owner can read; nobody can write directly)
create table profile_private (
  id uuid primary key references profiles(id) on delete cascade,
  birth_date date not null,
  guardian_email text check (guardian_email is null or guardian_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  guardian_confirmed boolean not null default false, -- set only by confirm_guardian() (service role)
  guardian_confirmed_at timestamptz,
  suspended_until timestamptz,                       -- moderation; set by service role
  fuzz_m int not null,                               -- stable per-user location offset (meters)
  fuzz_az double precision not null                  -- azimuth in radians
);

-- Proof of consent (GDPR art. 7(1): controller must be able to demonstrate consent).
create table consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  kind consent_kind not null,
  version text not null check (char_length(version) between 1 and 40),
  evidence text,              -- e.g. guardian email the confirmation link was sent to
  accepted_at timestamptz not null default now()
);
create index consents_user_idx on consents (user_id, kind, accepted_at desc);

create table requests (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  category request_category not null,
  urgency request_urgency not null,
  body text not null check (char_length(body) between 5 and 500),
  radius_m int not null check (radius_m in (500,1000,2000,5000,10000)),
  public_location geography(point,4326) not null, -- FUZZED location only (coarser above 2 km)
  place_name text,                                -- settlement name when the location is coarse
  status request_status not null default 'open',
  helper_id uuid references profiles(id) on delete set null,
  declined_helpers uuid[] not null default '{}',  -- helpers the author turned down (cannot re-offer)
  on_behalf boolean not null default false,       -- posted for someone else (e.g. a grandparent)
  needed_on date,                                 -- planned requests only
  publish_at timestamptz not null default now(),  -- planned requests become visible at this time
  published_at timestamptz,                       -- set when visible to helpers (drives notifications)
  trip_city text check (char_length(trip_city) <= 60),
  trip_area text check (char_length(trip_area) <= 60),
  trip_time text check (trip_time ~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$'),
  return_trip boolean not null default false,
  thanks_note text,
  created_at timestamptz not null default now(),
  offered_at timestamptz,
  accepted_at timestamptz,
  check_asked_at timestamptz,                     -- "did the helper come?" asked (2 h after accept)
  delivered_at timestamptz,
  done_at timestamptz,
  closed_at timestamptz                           -- set on done/cancel, drives retention
);
create index requests_loc_idx on requests using gist (public_location);
create index requests_status_idx on requests (status, created_at desc);
create index requests_author_idx on requests (author_id);
create index requests_helper_idx on requests (helper_id);
create index requests_publish_idx on requests (publish_at) where published_at is null;

-- Exact location: visible only to the author and the CURRENTLY accepted helper
create table request_private (
  request_id uuid primary key references requests(id) on delete cascade,
  exact_location geography(point,4326) not null,
  address_note text check (char_length(address_note) <= 300),
  dest_address text check (char_length(dest_address) <= 200)   -- trips: exact destination
);

-- Settlement centres (villages, towns). Optional public reference data imported by the operator
-- (e.g. from OpenStreetMap place=village/town/city/hamlet). When a request is shown further than
-- 2 km away, its public point is the nearest settlement centre, so a single farmstead is never pinned.
create table settlements (
  id bigint generated always as identity primary key,
  name text not null,
  location geography(point,4326) not null
);
create index settlements_loc_idx on settlements using gist (location);

-- Notification preferences. Sound/vibration are applied by the service worker from the payload;
-- quiet hours apply to "help needed nearby" alerts only (news about the user's own request always goes).
create table notification_prefs (
  user_id uuid primary key references profiles(id) on delete cascade,
  sound boolean not null default true,
  vibrate boolean not null default true,
  quiet boolean not null default true,
  quiet_from time not null default '22:00',
  quiet_to time not null default '07:00',
  notify_nearby boolean not null default true,
  notify_messages boolean not null default true
);

create table preset_messages (code text primary key, text_lt text not null unique);
insert into preset_messages values
 ('going','Einu padėti'),('ten_min','Būsiu per 10 minučių'),('at_door','Jau esu prie durų'),
 ('left_door','Palikau prie durų'),('thanks','Ačiū!'),('cant','Nepavyko, atsiprašau');

-- helper_id = the helper of the request when the message was sent. A chat thread therefore belongs
-- to one (author, helper) pair: a new helper never sees the previous helper's chat (rev. 1 leaked it,
-- including any address typed in free text).
create table messages (
  id bigint generated always as identity primary key,
  request_id uuid not null references requests(id) on delete cascade,
  helper_id uuid references profiles(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('text','preset')),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index messages_request_idx on messages (request_id, created_at);

create table blocks (
  blocker_id uuid not null references profiles(id) on delete cascade,
  blocked_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- Notice-and-action log (EU Digital Services Act art. 16). Handled by moderators via service role.
create table reports (
  id bigint generated always as identity primary key,
  reporter_id uuid references profiles(id) on delete set null,
  reported_user_id uuid references profiles(id) on delete set null,
  request_id uuid references requests(id) on delete set null,
  message_id bigint references messages(id) on delete set null,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'new' check (status in ('new','reviewing','action_taken','dismissed')),
  decision_note text,                       -- statement of reasons (DSA art. 17)
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://'),
  p256dh text not null,
  auth text not null,
  notify_area geography(point,4326),  -- optional; snapped to the 250 m grid, never exact
  created_at timestamptz not null default now()
);
create index push_area_idx on push_subscriptions using gist (notify_area);

-- One-time guardian confirmation links. Only a SHA-256 hash of the token is stored.
create table guardian_tokens (
  token_hash bytea primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  guardian_email text not null,
  expires_at timestamptz not null,
  used_at timestamptz
);

-- Server-side rate limiting (a Next.js route handler alone is not enough: clients can call the
-- RPC endpoints of Supabase directly).
create table rate_limits (
  user_id uuid not null references auth.users on delete cascade,
  action text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (user_id, action, window_start)
);

-- ---------------------------------------------------------------------------------------------
-- Internal helpers (not callable by clients)
-- ---------------------------------------------------------------------------------------------

create or replace function _age_years(p_birth date) returns int
language sql stable set search_path = public, extensions as $$
  select date_part('year', age(current_date, p_birth))::int
$$;

-- Returns the caller's private profile; raises if not onboarded or suspended.
create or replace function _active_profile() returns profile_private
language plpgsql stable security definer set search_path = public, extensions as $$
declare pp profile_private;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into pp from profile_private where id = auth.uid();
  if not found then raise exception 'onboarding_required'; end if;
  if pp.suspended_until is not null and pp.suspended_until > now() then raise exception 'suspended'; end if;
  return pp;
end $$;

-- Fixed-window rate limiter. Raises 'rate_limited' when the caller exceeds p_max hits per window.
create or replace function _rate_limit(p_action text, p_max int, p_window interval) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare ws timestamptz := to_timestamp(floor(extract(epoch from now()) / extract(epoch from p_window))
                                       * extract(epoch from p_window));
        n int;
begin
  insert into rate_limits(user_id, action, window_start, hits) values (auth.uid(), p_action, ws, 1)
  on conflict (user_id, action, window_start) do update set hits = rate_limits.hits + 1
  returning hits into n;
  if n > p_max then raise exception 'rate_limited'; end if;
end $$;

create or replace function _is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a))
$$;

-- Public point = exact point snapped to a ~250 m grid, then moved by the user's stable offset.
-- Rev. 1 used only the stable offset: a helper who saw one exact + public pair could compute the
-- offset and recover the exact address of every later request by that author. With the grid
-- snap, knowing the offset reveals at most a 250 m cell.
create or replace function _fuzz_point_cell(p_lat double precision, p_lng double precision, cell double precision,
  p_fuzz_m int, p_fuzz_az double precision) returns geography
language plpgsql immutable set search_path = public, extensions as $$
declare dlat double precision := cell / 111320.0;
        slat double precision := round(p_lat / dlat) * dlat;
        dlng double precision := cell / (111320.0 * greatest(cos(radians(slat)), 0.01));
        slng double precision := round(p_lng / dlng) * dlng;
begin
  return ST_Project(ST_SetSRID(ST_MakePoint(slng, slat), 4326)::geography, p_fuzz_m, p_fuzz_az)::geography;
end $$;

create or replace function _fuzz_point(p_lat double precision, p_lng double precision,
  p_fuzz_m int, p_fuzz_az double precision) returns geography
language sql immutable set search_path = public, extensions as $$
  select _fuzz_point_cell(p_lat, p_lng, 250, p_fuzz_m, p_fuzz_az)
$$;


-- Public location for a request. Up to 2 km: the ~250 m grid + stable offset above. Further away
-- (the author chose to reach more people, e.g. in the countryside): the nearest settlement centre
-- within 5 km, or a 2 km grid cell with a larger offset when no settlement data is loaded.
create or replace function _public_location(p_lat double precision, p_lng double precision, p_radius int,
  p_fuzz_m int, p_fuzz_az double precision, out pt geography, out place text)
language plpgsql stable security definer set search_path = public, extensions as $$
declare exact geography := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
begin
  place := null;
  if p_radius <= 2000 then
    pt := _fuzz_point(p_lat, p_lng, p_fuzz_m, p_fuzz_az);
    return;
  end if;
  select s.location, s.name into pt, place from settlements s
  where ST_DWithin(s.location, exact, 5000) order by ST_Distance(s.location, exact) limit 1;
  if pt is null then
    pt := _fuzz_point_cell(p_lat, p_lng, 2000, p_fuzz_m * 3, p_fuzz_az);
  end if;
end $$;

-- Quiet hours (Europe/Vilnius local time), wrapping past midnight.
create or replace function _in_quiet(np notification_prefs) returns boolean
language sql stable set search_path = public, extensions as $$
  select coalesce(np.quiet, false) and (
    case when np.quiet_from <= np.quiet_to
         then (now() at time zone 'Europe/Vilnius')::time >= np.quiet_from and (now() at time zone 'Europe/Vilnius')::time < np.quiet_to
         else (now() at time zone 'Europe/Vilnius')::time >= np.quiet_from or (now() at time zone 'Europe/Vilnius')::time < np.quiet_to end)
$$;

-- Messages: stamp the current helper on insert (clients cannot choose it).
create or replace function _messages_set_helper() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  select helper_id into new.helper_id from requests where id = new.request_id;
  return new;
end $$;
create trigger messages_set_helper before insert on messages
  for each row execute function _messages_set_helper();

-- ---------------------------------------------------------------------------------------------
-- Client-callable helpers
-- ---------------------------------------------------------------------------------------------

-- Free text chat only if NO participant is under 18. Answers only for participants
-- (rev. 1 let anyone probe whether a request involves a minor).
create or replace function free_text_allowed(p_request uuid) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from requests r where r.id = p_request and auth.uid() in (r.author_id, r.helper_id))
     and not exists (
       select 1 from requests r
       join profile_private pp on pp.id in (r.author_id, r.helper_id)
       where r.id = p_request and _age_years(pp.birth_date) < 18)
$$;

-- Used by the messages_send policy and by the UI. Answers only about the caller's own chats:
-- caller is a participant, a helper is attached (offered/accepted/delivered), nobody blocked, caller
-- not suspended, and the message is a preset or free text is allowed (no minor participates).
create or replace function can_send_message(p_request uuid, p_kind text, p_body text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from requests r where r.id = p_request and r.status in ('offered','accepted','delivered')
                 and auth.uid() in (r.author_id, r.helper_id)
                 and not _is_blocked(r.author_id, r.helper_id))
     and not exists (select 1 from profile_private pp where pp.id = auth.uid()
                     and pp.suspended_until is not null and pp.suspended_until > now())
     and ((p_kind = 'text' and free_text_allowed(p_request))
       or (p_kind = 'preset' and exists (select 1 from preset_messages pm where pm.text_lt = p_body)))
$$;

-- ---------------------------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------------------------
alter table profiles           enable row level security;
alter table avatars            enable row level security;
alter table profile_private    enable row level security;
alter table consents           enable row level security;
alter table towns              enable row level security;  -- no policies: definer functions only
alter table member_towns       enable row level security;  -- no policies: definer functions only
alter table requests           enable row level security;
alter table request_private    enable row level security;
alter table preset_messages    enable row level security;
alter table messages           enable row level security;
alter table blocks             enable row level security;
alter table reports            enable row level security;
alter table push_subscriptions enable row level security;
alter table guardian_tokens    enable row level security;  -- no policies: service role only
alter table settlements        enable row level security;  -- no policies: read by definer functions only
alter table notification_prefs enable row level security;
alter table rate_limits        enable row level security;  -- no policies: service role only

create policy profiles_read on profiles for select to authenticated
  using (id = auth.uid() or exists (select 1 from requests r
    where (r.author_id = auth.uid() and r.helper_id = profiles.id)
       or (r.helper_id = auth.uid() and r.author_id = profiles.id)));
create policy avatars_own on avatars for select to authenticated using (user_id = auth.uid());
create policy profile_private_own on profile_private for select to authenticated using (id = auth.uid());
create policy consents_own on consents for select to authenticated using (user_id = auth.uid());
-- requests: only own requests or those you are helping (open ones only via nearby_requests)
create policy requests_participants on requests for select to authenticated
  using (author_id = auth.uid() or helper_id = auth.uid());
-- The helper sees the exact location only after the author CONFIRMED them (not while 'offered').
create policy request_private_participants on request_private for select to authenticated
  using (exists (select 1 from requests r where r.id = request_id and (
    r.author_id = auth.uid() or (r.helper_id = auth.uid() and r.status in ('accepted','delivered')))));
create policy notification_prefs_own on notification_prefs for select to authenticated using (user_id = auth.uid());
create policy presets_read on preset_messages for select to authenticated using (true);
-- author sees all threads of own request; a helper sees only the thread from their own helping
create policy messages_read on messages for select to authenticated
  using (helper_id = auth.uid()
      or exists (select 1 from requests r where r.id = request_id and r.author_id = auth.uid()));
create policy messages_send on messages for insert to authenticated
  with check (sender_id = auth.uid() and can_send_message(request_id, kind, body));
create policy blocks_own_read on blocks for select to authenticated using (blocker_id = auth.uid());
create policy push_own_read   on push_subscriptions for select to authenticated using (user_id = auth.uid());
-- blocks, reports and push subscriptions are written only through RPCs below (invariant 5)

-- ---------------------------------------------------------------------------------------------
-- RPC: onboarding and consent
-- ---------------------------------------------------------------------------------------------

-- Minimum age 14; 14-17 need a guardian email. Terms and privacy policy versions must be accepted.
create or replace function complete_onboarding(p_name text, p_birth date, p_skills request_category[],
  p_terms_version text, p_privacy_version text, p_guardian_email text default null)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid(); a int; old profile_private; g text := nullif(lower(trim(p_guardian_email)), '');
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if coalesce(p_terms_version,'') = '' or coalesce(p_privacy_version,'') = '' then
    raise exception 'consent_required';
  end if;
  select * into old from profile_private where id = uid;
  -- birth date can never be changed afterwards
  a := _age_years(coalesce(old.birth_date, p_birth));
  if a is null or a < 14 then raise exception 'too_young'; end if;
  if a >= 120 then raise exception 'bad_birth_date'; end if;
  if a < 18 and g is null then raise exception 'guardian_required'; end if;
  if g is not null and g = lower((select email from auth.users where id = uid)) then
    raise exception 'guardian_email_is_own';
  end if;

  insert into profiles(id, display_name, skills)
  values (uid, trim(p_name),
          case when a < 18 then array(select distinct s from unnest(p_skills) s where s in ('shop','carry'))
               else array(select distinct s from unnest(p_skills) s) end)
  on conflict (id) do update set display_name = excluded.display_name, skills = excluded.skills;

  insert into profile_private(id, birth_date, guardian_email, fuzz_m, fuzz_az)
  values (uid, p_birth, case when a < 18 then g end, 150 + floor(random()*150)::int, random()*2*pi())
  on conflict (id) do update set
    guardian_email = case when _age_years(profile_private.birth_date) < 18 then excluded.guardian_email end,
    -- changing the guardian email voids the previous confirmation (rev. 1 kept it)
    guardian_confirmed = profile_private.guardian_confirmed
                         and profile_private.guardian_email is not distinct from excluded.guardian_email,
    guardian_confirmed_at = case when profile_private.guardian_email is not distinct from excluded.guardian_email
                                 then profile_private.guardian_confirmed_at end;

  insert into consents(user_id, kind, version) values (uid, 'terms', p_terms_version), (uid, 'privacy', p_privacy_version);
end $$;

-- Re-accept updated terms / privacy policy.
create or replace function accept_document(p_kind consent_kind, p_version text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform _active_profile();
  if p_kind = 'guardian' then raise exception 'not_allowed'; end if;
  insert into consents(user_id, kind, version) values (auth.uid(), p_kind, p_version);
end $$;

-- SERVICE ROLE ONLY (Edge Function): create a one-time guardian link token for the caller's current
-- guardian email. Returns the raw token to put into the email link; only its hash is stored.
create or replace function issue_guardian_token(p_user uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare pp profile_private; tok text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  select * into pp from profile_private where id = p_user;
  if not found or pp.guardian_email is null then raise exception 'no_guardian'; end if;
  if (select count(*) from guardian_tokens where user_id = p_user and expires_at > now() - interval '1 day') >= 5 then
    raise exception 'rate_limited';
  end if;
  insert into guardian_tokens(token_hash, user_id, guardian_email, expires_at)
  values (sha256(convert_to(tok, 'UTF8')), p_user, pp.guardian_email, now() + interval '72 hours');
  return tok;
end $$;

-- SERVICE ROLE ONLY (Edge Function behind the email link): guardian gives (true) or refuses /
-- withdraws (false) consent. Consent is recorded as evidence in `consents`.
create or replace function confirm_guardian(p_token text, p_consent boolean, p_version text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare t guardian_tokens;
begin
  select * into t from guardian_tokens where token_hash = sha256(convert_to(p_token, 'UTF8')) for update;
  if not found or t.used_at is not null or t.expires_at < now() then raise exception 'invalid_token'; end if;
  -- the token is valid only for the email it was sent to
  if not exists (select 1 from profile_private where id = t.user_id and guardian_email = t.guardian_email) then
    raise exception 'invalid_token';
  end if;
  update guardian_tokens set used_at = now() where token_hash = t.token_hash;
  update profile_private set guardian_confirmed = p_consent,
         guardian_confirmed_at = case when p_consent then now() end
  where id = t.user_id;
  if p_consent then
    insert into consents(user_id, kind, version, evidence) values (t.user_id, 'guardian', p_version, t.guardian_email);
  else
    -- withdrawal: release anything the minor is currently helping with
    update requests set status = 'open', helper_id = null, offered_at = null, accepted_at = null, check_asked_at = null
    where helper_id = t.user_id and status in ('offered','accepted','delivered');
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------
-- RPC: requests
-- ---------------------------------------------------------------------------------------------

-- Create a request (minors cannot post requests; max 3 active; location is fuzzed here).
-- Trips ('ride') may reach 5 or 10 km; planned requests ('planned' + needed_on) are published
-- p_publish_lead_days before the date at 08:00 Vilnius time.
create or replace function create_request(p_category request_category, p_urgency request_urgency, p_body text,
  p_radius int, p_lat double precision, p_lng double precision, p_address_note text default null,
  p_on_behalf boolean default false, p_needed_on date default null, p_publish_lead_days int default 0,
  p_trip_city text default null, p_trip_area text default null, p_trip_time text default null,
  p_return_trip boolean default false, p_dest_address text default null)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare pp profile_private := _active_profile(); uid uuid := auth.uid(); rid uuid; loc record;
        pub timestamptz := now(); city text := nullif(trim(p_trip_city), ''); area text := nullif(trim(p_trip_area), '');
        tt text := nullif(trim(p_trip_time), '');
begin
  if _age_years(pp.birth_date) < 18 then raise exception 'minors_cannot_request'; end if;
  perform _rate_limit('create_request', 10, interval '1 day');
  if not (p_radius in (500,1000,2000) or (p_radius in (5000,10000) and p_category = 'ride')) then
    raise exception 'bad_radius';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'bad_location';
  end if;
  if p_urgency = 'planned' then
    if p_needed_on is null or p_needed_on < current_date or p_needed_on > current_date + 90 then raise exception 'bad_date'; end if;
    if coalesce(p_publish_lead_days, 0) not between 0 and 7 then raise exception 'bad_date'; end if;
    pub := greatest(now(), ((p_needed_on - coalesce(p_publish_lead_days, 0))::timestamp + time '08:00') at time zone 'Europe/Vilnius');
  elsif p_needed_on is not null then
    raise exception 'bad_date';
  end if;
  if p_category = 'ride' and (city is null or char_length(city) < 2) then raise exception 'trip_city_required'; end if;
  if tt is not null and tt !~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'bad_time'; end if;
  if (select count(*) from requests where author_id = uid and status in ('open','offered','accepted','delivered')) >= 3 then
    raise exception 'too_many_open';
  end if;
  select * into loc from _public_location(p_lat, p_lng, p_radius, pp.fuzz_m, pp.fuzz_az);
  insert into requests(author_id, category, urgency, body, radius_m, public_location, place_name, on_behalf,
    needed_on, publish_at, published_at, trip_city, trip_area, trip_time, return_trip)
  values (uid, p_category, p_urgency, trim(p_body), p_radius, loc.pt, loc.place, coalesce(p_on_behalf, false),
    p_needed_on, pub, case when pub <= now() then now() end,
    case when p_category = 'ride' then left(city, 60) end, case when p_category = 'ride' then left(area, 60) end,
    case when p_category = 'ride' then tt end, p_category = 'ride' and coalesce(p_return_trip, false))
  returning id into rid;
  insert into request_private(request_id, exact_location, address_note, dest_address)
  values (rid, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography, nullif(trim(p_address_note), ''),
          case when p_category = 'ride' then left(nullif(trim(p_dest_address), ''), 200) end);
  return rid;
end $$;

-- Open, published requests whose author-chosen radius reaches the caller. Uses FUZZED location only
-- (spoofing the caller position can therefore never reveal an exact address). Rate limited to make
-- scanning a whole city by spoofing positions slow. VOLATILE because it writes the rate limit counter.
create or replace function nearby_requests(p_lat double precision, p_lng double precision)
returns table(id uuid, category request_category, urgency request_urgency, body text, radius_m int,
  approx_distance_m int, public_lat double precision, public_lng double precision, approx_m int, place_name text,
  created_at timestamptz, author_name text, on_behalf boolean, needed_on date,
  trip_city text, trip_area text, trip_time text, return_trip boolean)
language plpgsql security definer set search_path = public, extensions as $$
declare pp profile_private := _active_profile(); uid uuid := auth.uid(); me geography; minor boolean;
begin
  perform _rate_limit('nearby_min', 10, interval '1 minute');
  perform _rate_limit('nearby_hour', 120, interval '1 hour');
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'bad_location';
  end if;
  minor := _age_years(pp.birth_date) < 18;
  if minor and not pp.guardian_confirmed then return; end if;
  me := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
  return query
    select r.id, r.category, r.urgency, r.body, r.radius_m,
           (round(ST_Distance(r.public_location, me) / case when r.radius_m > 2000 then 500 else 50 end)
             * case when r.radius_m > 2000 then 500 else 50 end)::int,
           ST_Y(r.public_location::geometry), ST_X(r.public_location::geometry),
           case when r.radius_m > 2000 then 1500 else 350 end, r.place_name,
           r.created_at, p.display_name, r.on_behalf, r.needed_on,
           r.trip_city, r.trip_area, r.trip_time, r.return_trip
    from requests r join profiles p on p.id = r.author_id
    left join profile_private ap on ap.id = r.author_id
    where r.status = 'open' and r.author_id <> uid and r.published_at is not null
      and ((r.needed_on is null and r.published_at > now() - interval '3 days') or r.needed_on >= current_date)
      and not (uid = any(r.declined_helpers))
      and ST_DWithin(r.public_location, me, r.radius_m)
      and (not minor or r.category in ('shop','carry'))
      and (ap.suspended_until is null or ap.suspended_until <= now())
      and not _is_blocked(uid, r.author_id)
    order by (r.urgency = 'now') desc, (r.urgency = 'today') desc, r.needed_on nulls first, ST_Distance(r.public_location, me);
end $$;

-- Offer help (atomic; first come first served). The request disappears for everyone else, the
-- author is notified and must CONFIRM the helper before the helper sees the address.
-- Minors need guardian confirmation and only shop/carry; blocks respected.
create or replace function accept_request(p_request uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare pp profile_private := _active_profile(); uid uuid := auth.uid(); r requests;
begin
  perform _rate_limit('accept_request', 20, interval '1 day');
  select * into r from requests where requests.id = p_request for update;
  if not found or r.status <> 'open' or r.published_at is null
     or (r.needed_on is null and r.published_at <= now() - interval '3 days')
     or (r.needed_on is not null and r.needed_on < current_date) then
    raise exception 'not_available';
  end if;
  if r.author_id = uid then raise exception 'own_request'; end if;
  if _is_blocked(uid, r.author_id) or uid = any(r.declined_helpers) then raise exception 'not_available'; end if;
  if _age_years(pp.birth_date) < 18 then
    if not pp.guardian_confirmed then raise exception 'guardian_required'; end if;
    if r.category not in ('shop','carry') then raise exception 'not_allowed_for_minor'; end if;
  end if;
  update requests set status = 'offered', helper_id = uid, offered_at = now() where id = p_request;
end $$;

-- Author confirms the helper who offered: only now the helper may read the exact location.
create or replace function confirm_helper(p_request uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform _active_profile();
  update requests set status = 'accepted', accepted_at = now()
  where id = p_request and author_id = auth.uid() and status = 'offered' and helper_id is not null
    and not _is_blocked(author_id, helper_id);
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- Author turns down the helper (or says the helper did not come): the request is searched again,
-- and that helper cannot offer again on this request.
create or replace function decline_helper(p_request uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  update requests set status = 'open', declined_helpers = array_append(declined_helpers, helper_id),
         helper_id = null, offered_at = null, accepted_at = null, check_asked_at = null, delivered_at = null
  where id = p_request and author_id = auth.uid() and status in ('offered','accepted','delivered') and helper_id is not null;
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- Helper says the help was given; the author is asked to confirm (auto-closed after 24 h).
create or replace function mark_delivered(p_request uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  update requests set status = 'delivered', delivered_at = now()
  where id = p_request and helper_id = auth.uid() and status = 'accepted';
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- Author confirms the help was received and says thanks. Exact location is no longer needed and is deleted.
create or replace function complete_request(p_request uuid, p_thanks text default null) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare r requests;
begin
  select * into r from requests where requests.id = p_request for update;
  if not found or r.author_id <> auth.uid() or r.status not in ('accepted','delivered') then raise exception 'not_allowed'; end if;
  update requests set status = 'done', done_at = now(), closed_at = now(),
         thanks_note = left(nullif(trim(p_thanks), ''), 300) where id = p_request;
  update profiles set helped_count = helped_count + 1 where id = r.helper_id;
  delete from request_private where request_id = p_request;
end $$;

-- Author cancels. Exact location is deleted.
create or replace function cancel_request(p_request uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  update requests set status = 'cancelled', closed_at = now()
  where id = p_request and author_id = auth.uid() and status in ('open','offered','accepted','delivered');
  if not found then raise exception 'not_allowed'; end if;
  delete from request_private where request_id = p_request;
end $$;

-- Helper withdraws the offer or backs out; the request becomes open again
create or replace function release_request(p_request uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  update requests set status = 'open', helper_id = null, offered_at = null, accepted_at = null, check_asked_at = null
  where id = p_request and helper_id = auth.uid() and status in ('offered','accepted');
  if not found then raise exception 'not_allowed'; end if;
end $$;

-- Nobody answered: the author agrees to reach further (2 -> 5 -> 10 km). Above 2 km the public point
-- becomes coarse (nearest settlement), so the wider audience never sees a precise area.
create or replace function expand_radius(p_request uuid, p_radius int) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare pp profile_private := _active_profile(); r requests; ex geography; loc record;
begin
  perform _rate_limit('expand_radius', 10, interval '1 day');
  select * into r from requests where id = p_request and author_id = auth.uid() for update;
  if not found or r.status <> 'open' then raise exception 'not_allowed'; end if;
  if p_radius not in (2000,5000,10000) or p_radius <= r.radius_m then raise exception 'bad_radius'; end if;
  select exact_location into ex from request_private where request_id = p_request;
  if ex is null then raise exception 'not_allowed'; end if;
  select * into loc from _public_location(ST_Y(ex::geometry), ST_X(ex::geometry), p_radius, pp.fuzz_m, pp.fuzz_az);
  update requests set radius_m = p_radius, public_location = loc.pt, place_name = loc.place where id = p_request;
end $$;

-- Notification preferences of the caller.
create or replace function set_notification_prefs(p_sound boolean, p_vibrate boolean, p_quiet boolean,
  p_quiet_from time, p_quiet_to time, p_nearby boolean, p_messages boolean) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform _active_profile();
  insert into notification_prefs(user_id, sound, vibrate, quiet, quiet_from, quiet_to, notify_nearby, notify_messages)
  values (auth.uid(), p_sound, p_vibrate, p_quiet, coalesce(p_quiet_from, '22:00'), coalesce(p_quiet_to, '07:00'), p_nearby, p_messages)
  on conflict (user_id) do update set sound = excluded.sound, vibrate = excluded.vibrate, quiet = excluded.quiet,
    quiet_from = excluded.quiet_from, quiet_to = excluded.quiet_to, notify_nearby = excluded.notify_nearby,
    notify_messages = excluded.notify_messages;
end $$;

-- SERVICE ROLE ONLY: timers. Run every 5 minutes (pg_cron below).
--  * planned requests become visible (published_at set -> webhook notifies helpers nearby)
--  * an offer not confirmed in 1 h (urgent) / 3 h (others) is withdrawn and the request reopened
--  * 2 h after confirmation without "delivered": ask the author whether the helper came (once)
--  * "delivered" not confirmed by the author within 24 h: closed (no helped_count, no thanks)
create or replace function tick_requests() returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  update requests set published_at = now() where published_at is null and publish_at <= now() and status = 'open';
  update requests set status = 'open', helper_id = null, offered_at = null
  where status = 'offered' and offered_at < now() - case when urgency = 'now' then interval '1 hour' else interval '3 hours' end;
  update requests set check_asked_at = now()
  where status = 'accepted' and check_asked_at is null and accepted_at < now() - interval '2 hours';
  update requests set status = 'done', done_at = now(), closed_at = now()
  where status = 'delivered' and delivered_at < now() - interval '24 hours';
  delete from request_private rp using requests r where r.id = rp.request_id and r.status in ('done','cancelled');
end $$;

-- ---------------------------------------------------------------------------------------------
-- RPC: safety (block / report)
-- ---------------------------------------------------------------------------------------------

-- Block another user by request or by user id. Blocking the counterpart of an accepted request
-- releases it (if you are the helper) or reopens it without the blocked helper (if you are the author).
create or replace function block_user(p_user uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid();
begin
  perform _active_profile();
  perform _rate_limit('block', 50, interval '1 day');
  if p_user is null or p_user = uid or not exists (select 1 from profiles where id = p_user) then
    raise exception 'bad_user';
  end if;
  insert into blocks(blocker_id, blocked_id) values (uid, p_user) on conflict do nothing;
  update requests set status = 'open', helper_id = null, offered_at = null, accepted_at = null, check_asked_at = null,
         delivered_at = null
  where status in ('offered','accepted','delivered')
    and ((author_id = uid and helper_id = p_user) or (author_id = p_user and helper_id = uid));
end $$;

create or replace function unblock_user(p_user uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  delete from blocks where blocker_id = auth.uid() and blocked_id = p_user;
end $$;

-- Report a user, a request or a message. The caller must be able to see what they report.
create or replace function report(p_reason text, p_user uuid default null, p_request uuid default null,
  p_message bigint default null) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid(); target uuid := p_user;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform _rate_limit('report', 20, interval '1 day');
  if p_user is null and p_request is null and p_message is null then raise exception 'nothing_to_report'; end if;
  if p_message is not null then
    select m.sender_id into target from messages m join requests r on r.id = m.request_id
    where m.id = p_message and (m.helper_id = uid or r.author_id = uid);
    if not found then raise exception 'not_allowed'; end if;
  end if;
  if p_request is not null then
    -- open requests are visible to anyone nearby, so any user may report them
    if not exists (select 1 from requests where id = p_request) then raise exception 'not_allowed'; end if;
    if target is null then select author_id into target from requests where id = p_request; end if;
  end if;
  if target = uid then raise exception 'not_allowed'; end if;
  insert into reports(reporter_id, reported_user_id, request_id, message_id, reason)
  values (uid, target, p_request, p_message, trim(p_reason));
end $$;

-- ---------------------------------------------------------------------------------------------
-- RPC: web push subscriptions
-- ---------------------------------------------------------------------------------------------
-- p_lat/p_lng (optional): where to get "help needed nearby" alerts. Stored snapped to the 250 m grid.
create or replace function save_push_subscription(p_endpoint text, p_p256dh text, p_auth text,
  p_lat double precision default null, p_lng double precision default null) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare area geography := case when p_lat between -90 and 90 and p_lng between -180 and 180
                              then _fuzz_point(p_lat, p_lng, 0, 0) end;
begin
  perform _active_profile();
  perform _rate_limit('push_sub', 20, interval '1 day');
  insert into push_subscriptions(user_id, endpoint, p256dh, auth, notify_area)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, area)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh,
    auth = excluded.auth, notify_area = excluded.notify_area;
end $$;

-- SERVICE ROLE ONLY (notify Edge Function): subscriptions of people who would see this request in
-- nearby_requests (same radius, minor and block rules), minus those who turned "nearby" alerts off
-- or are in their quiet hours.
create or replace function push_targets_for_request(p_request uuid)
returns table(endpoint text, p256dh text, auth text, sound boolean, vibrate boolean)
language sql stable security definer set search_path = public, extensions as $$
  select s.endpoint, s.p256dh, s.auth, coalesce(np.sound, true), coalesce(np.vibrate, true)
  from requests r
  join push_subscriptions s on s.notify_area is not null
       and ST_DWithin(s.notify_area, r.public_location, r.radius_m)
  join profile_private pp on pp.id = s.user_id
  left join notification_prefs np on np.user_id = s.user_id
  where r.id = p_request and r.status = 'open' and r.published_at is not null and s.user_id <> r.author_id
    and not (s.user_id = any(r.declined_helpers))
    and (pp.suspended_until is null or pp.suspended_until <= now())
    and (_age_years(pp.birth_date) >= 18 or (pp.guardian_confirmed and r.category in ('shop','carry')))
    and not _is_blocked(s.user_id, r.author_id)
    and coalesce(np.notify_nearby, true) and not coalesce(_in_quiet(np), false)
$$;

-- SERVICE ROLE ONLY: devices of one user. p_kind 'message' respects the "messages" switch;
-- 'own' (news about the user's own request or help) always goes.
create or replace function push_targets_for_user(p_user uuid, p_kind text)
returns table(endpoint text, p256dh text, auth text, sound boolean, vibrate boolean)
language sql stable security definer set search_path = public, extensions as $$
  select s.endpoint, s.p256dh, s.auth, coalesce(np.sound, true), coalesce(np.vibrate, true)
  from push_subscriptions s left join notification_prefs np on np.user_id = s.user_id
  where s.user_id = p_user and (p_kind <> 'message' or coalesce(np.notify_messages, true))
$$;

-- Exact location + note of a request, for the author and the current accepted helper only.
-- SECURITY INVOKER: the request_private RLS policy decides who gets a row.
create or replace function request_location(p_request uuid)
returns table(lat double precision, lng double precision, address_note text, dest_address text)
language sql stable security invoker set search_path = public, extensions as $$
  select ST_Y(exact_location::geometry), ST_X(exact_location::geometry), address_note, dest_address
  from request_private where request_id = p_request
$$;

create or replace function delete_push_subscription(p_endpoint text) returns void
language sql security definer set search_path = public, extensions as $$
  delete from push_subscriptions where endpoint = p_endpoint and user_id = auth.uid()
$$;

-- ---------------------------------------------------------------------------------------------
-- RPC: data subject rights (GDPR art. 15, 17, 20)
-- ---------------------------------------------------------------------------------------------

-- Save (or with null: remove) the caller's avatar and choose whether other people see it.
create or replace function set_avatar(p_code text, p_visible boolean) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform _active_profile();
  perform _rate_limit('set_avatar', 60, interval '1 hour');
  if p_code is null then
    delete from avatars where user_id = auth.uid();
    return;
  end if;
  if p_code !~ '^a[0-9](\.[0-9]){6,12}$' then raise exception 'bad_avatar'; end if;
  insert into avatars(user_id, code, visible) values (auth.uid(), p_code, coalesce(p_visible, true))
  on conflict (user_id) do update set code = excluded.code, visible = excluded.visible, updated_at = now();
end $$;

-- Avatars their owners chose to show, for requests the caller takes part in or can see as open.
-- Returns no user ids. The helper's avatar goes only to the two people sharing the request.
create or replace function request_avatars(p_requests uuid[])
returns table (request_id uuid, author_avatar text, helper_avatar text)
language plpgsql stable security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid();
begin
  perform _active_profile();
  return query
    select r.id, a.code, case when uid in (r.author_id, r.helper_id) then h.code end
    from requests r
    left join avatars a on a.user_id = r.author_id and a.visible
    left join avatars h on h.user_id = r.helper_id and h.visible
    where r.id = any(p_requests[1:100])
      and (uid in (r.author_id, r.helper_id) or (r.status = 'open' and r.published_at is not null))
      and not _is_blocked(uid, r.author_id);
end $$;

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

-- Export everything we hold about the caller, as JSON (right of access / portability).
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

-- Delete the caller's account and all personal data (right to erasure). Open/accepted requests are
-- cancelled first so counterparts are not left waiting; requests helped by the user are reopened.
-- Reports about the user are kept with the user reference removed (legitimate interest: safety).
create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  update requests set status = 'open', helper_id = null, offered_at = null, accepted_at = null, check_asked_at = null,
         delivered_at = null
  where helper_id = uid and status in ('offered','accepted','delivered');
  delete from auth.users where id = uid;  -- cascades to profiles and everything below it
end $$;

-- ---------------------------------------------------------------------------------------------
-- Retention (GDPR art. 5(1)(e) storage limitation). Run daily (pg_cron below or an Edge Function).
-- Periods are proposals: CONFIRM WITH A LAWYER and state them in the privacy policy.
-- ---------------------------------------------------------------------------------------------
create or replace function purge_old_data() returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  -- open requests expire 3 days after publication; planned ones once their date has passed
  update requests set status = 'cancelled', closed_at = now()
  where status = 'open' and ((needed_on is null and coalesce(published_at, created_at) < now() - interval '3 days')
                             or (needed_on is not null and needed_on < current_date));
  -- offered/accepted/delivered but never finished: close after 14 days
  update requests set status = 'cancelled', closed_at = now()
  where status in ('offered','accepted','delivered') and coalesce(accepted_at, offered_at, created_at) < now() - interval '14 days';
  -- exact locations of closed requests (normally already deleted on close)
  delete from request_private rp using requests r
  where r.id = rp.request_id and r.status in ('done','cancelled');
  -- chats: 90 days after close, unless under an open report (then kept until resolved)
  delete from messages m using requests r
  where r.id = m.request_id and r.closed_at < now() - interval '90 days'
    and not exists (select 1 from reports rep where rep.status in ('new','reviewing')
                    and (rep.request_id = r.id or rep.message_id = m.id));
  -- closed requests: 12 months
  delete from requests where closed_at < now() - interval '12 months'
    and not exists (select 1 from reports rep where rep.request_id = requests.id and rep.status in ('new','reviewing'));
  -- resolved reports: 24 months
  delete from reports where resolved_at < now() - interval '24 months';
  -- technical data
  delete from rate_limits where window_start < now() - interval '1 day';
  delete from guardian_tokens where expires_at < now() - interval '7 days';
  -- minors whose guardian never confirmed within 30 days: account deleted (consent never obtained)
  delete from auth.users u using profile_private pp, profiles p
  where pp.id = u.id and p.id = u.id and _age_years(pp.birth_date) < 18
    and not pp.guardian_confirmed and pp.guardian_confirmed_at is null
    and p.created_at < now() - interval '30 days'
    and not exists (select 1 from consents c where c.user_id = u.id and c.kind = 'guardian');
end $$;

-- ---------------------------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------------------------
-- Supabase grants table and function privileges to anon/authenticated by default. Lock down
-- explicitly (rev. 1 revoked only from public/anon, so every new helper would have stayed
-- callable by authenticated through Supabase's default grant).
-- Newer Supabase projects no longer apply those defaults to tables created from SQL, so grant the
-- baseline explicitly first (RLS still decides which rows anyone sees), then lock down as before.
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
revoke all on all tables in schema public from anon;
revoke insert, update, delete, truncate on all tables in schema public from authenticated;
revoke all on table guardian_tokens, rate_limits, towns, member_towns from authenticated;
grant insert on table messages to authenticated;  -- still constrained by the messages_send policy

revoke execute on function
  _age_years(date), _active_profile(), _rate_limit(text,int,interval), _is_blocked(uuid,uuid),
  _fuzz_point(double precision,double precision,int,double precision),
  _fuzz_point_cell(double precision,double precision,double precision,int,double precision),
  _public_location(double precision,double precision,int,int,double precision), _in_quiet(notification_prefs),
  _messages_set_helper(),
  free_text_allowed(uuid), can_send_message(uuid,text,text),
  complete_onboarding(text,date,request_category[],text,text,text), accept_document(consent_kind,text),
  issue_guardian_token(uuid), confirm_guardian(text,boolean,text),
  create_request(request_category,request_urgency,text,int,double precision,double precision,text,boolean,date,int,text,text,text,boolean,text),
  nearby_requests(double precision,double precision), accept_request(uuid), complete_request(uuid,text),
  cancel_request(uuid), release_request(uuid), confirm_helper(uuid), decline_helper(uuid), mark_delivered(uuid),
  expand_radius(uuid,int), set_notification_prefs(boolean,boolean,boolean,time,time,boolean,boolean),
  block_user(uuid), unblock_user(uuid), report(text,uuid,uuid,bigint),
  save_push_subscription(text,text,text,double precision,double precision), delete_push_subscription(text),
  push_targets_for_request(uuid), push_targets_for_user(uuid,text), request_location(uuid),
  export_my_data(), delete_my_account(), purge_old_data(), tick_requests(),
  set_avatar(text,boolean), request_avatars(uuid[]), set_town(text), community_towns()
from public, anon, authenticated;

grant execute on function
  free_text_allowed(uuid), can_send_message(uuid,text,text),
  complete_onboarding(text,date,request_category[],text,text,text), accept_document(consent_kind,text),
  create_request(request_category,request_urgency,text,int,double precision,double precision,text,boolean,date,int,text,text,text,boolean,text),
  nearby_requests(double precision,double precision), accept_request(uuid), complete_request(uuid,text),
  cancel_request(uuid), release_request(uuid), confirm_helper(uuid), decline_helper(uuid), mark_delivered(uuid),
  expand_radius(uuid,int), set_notification_prefs(boolean,boolean,boolean,time,time,boolean,boolean),
  block_user(uuid), unblock_user(uuid), report(text,uuid,uuid,bigint),
  save_push_subscription(text,text,text,double precision,double precision), delete_push_subscription(text),
  request_location(uuid), export_my_data(), delete_my_account(),
  set_avatar(text,boolean), request_avatars(uuid[]), set_town(text), community_towns()
to authenticated;

grant execute on function issue_guardian_token(uuid), confirm_guardian(text,boolean,text), purge_old_data(),
  push_targets_for_request(uuid), push_targets_for_user(uuid,text), tick_requests()
to service_role;

-- ---------------------------------------------------------------------------------------------
-- Phone notifications: the database calls the notify Edge Function itself (same as pranesimai.sql)
-- ---------------------------------------------------------------------------------------------
create extension if not exists pg_net;
create table if not exists push_config (
  id boolean primary key default true check (id),
  function_url text,                          -- https://<project>.supabase.co/functions/v1/notify
  webhook_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  vapid_public text,
  vapid_private text
);
alter table push_config enable row level security;   -- no policies: members never read it
revoke all on table push_config from public, anon, authenticated;
grant select, update on table push_config to service_role;
insert into push_config(id) values (true) on conflict do nothing;

-- The public half of the key pair, needed by the phone to subscribe. Not a secret.
create or replace function push_public_key() returns text
language sql stable security definer set search_path = public, extensions as $$
  select vapid_public from push_config where id
$$;

-- Hands a change over to the notify function in the background. Must never stop the change itself.
create or replace function _notify_send(p_payload jsonb) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare c push_config;
begin
  select * into c from push_config where id;
  if c.function_url is null then return; end if;
  perform net.http_post(url := c.function_url, body := p_payload,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', c.webhook_secret),
    timeout_milliseconds := 20000);
exception when others then
  raise warning 'notify failed: %', sqlerrm;
end $$;

create or replace function _notify_change() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform _notify_send(jsonb_build_object('type', tg_op, 'table', tg_table_name, 'record',
    case when tg_table_name = 'push_subscriptions' then jsonb_build_object('id', to_jsonb(new)->'id') else to_jsonb(new) end,
    'old_record', case when tg_op = 'UPDATE' then to_jsonb(old) end));
  return null;
end $$;

drop trigger if exists notify_requests on requests;
create trigger notify_requests after insert or update on requests for each row execute function _notify_change();
drop trigger if exists notify_messages on messages;
create trigger notify_messages after insert on messages for each row execute function _notify_change();
-- A phone that has just turned notifications on gets a first one at once: proof that it works.
drop trigger if exists notify_push_subscriptions on push_subscriptions;
create trigger notify_push_subscriptions after insert on push_subscriptions for each row execute function _notify_change();

-- Run once after the function is deployed: it makes the key pair.
create or replace function push_setup() returns void
language sql security definer set search_path = public, extensions as $$
  select _notify_send('{"type":"SETUP","table":"push_config","record":{}}'::jsonb)
$$;

revoke execute on function push_public_key(), _notify_send(jsonb), _notify_change(), push_setup() from public, anon, authenticated;
grant execute on function push_public_key() to authenticated;

-- Anonymous visit totals (also in lankomumas.sql for a running project). Daily numbers only, nothing about the person.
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

-- Realtime (respects RLS)
alter publication supabase_realtime add table requests, messages;

-- Daily retention job and the 5-minute timer job, if pg_cron is enabled (Database > Extensions > pg_cron).
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('purge-old-data', '17 3 * * *', 'select public.purge_old_data()');
    perform cron.schedule('tick-requests', '*/5 * * * *', 'select public.tick_requests()');
  end if;
end $$;
