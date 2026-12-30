-- Security tests for supabase/schema.sql. Run against a THROWAWAY database (never production):
--   psql "$TEST_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/security_test.sql
-- Prints "ALL TESTS PASSED" or stops at the first failing check.
\set QUIET on
set search_path = public, extensions;
create schema if not exists tests;
grant usage on schema tests to authenticated, anon, service_role;
create or replace function tests.ok(cond boolean, name text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', name; end if; raise notice 'ok - %', name; end $$;
create or replace function tests.throws(q text, expected text, name text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    if sqlerrm like '%' || expected || '%' then raise notice 'ok - %', name; return; end if;
    raise exception 'FAIL: % (got "%", expected "%")', name, sqlerrm, expected;
  end;
  raise exception 'FAIL: % (no error, expected "%")', name, expected;
end $$;
create or replace function tests.login(u uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(u::text, ''), false) $$;
grant execute on all functions in schema tests to authenticated, anon, service_role;

insert into auth.users(id, email) values
 ('00000000-0000-0000-0000-00000000000a','a@x.lt'),  -- adult author
 ('00000000-0000-0000-0000-00000000000b','b@x.lt'),  -- adult helper
 ('00000000-0000-0000-0000-00000000000c','c@x.lt'),  -- second adult helper
 ('00000000-0000-0000-0000-00000000000d','d@x.lt'),  -- minor (16)
 ('00000000-0000-0000-0000-00000000000e','e@x.lt'),  -- stranger
 ('00000000-0000-0000-0000-00000000000f','f@x.lt'),  -- will be blocked
 ('00000000-0000-0000-0000-000000000010','g@x.lt'),  -- 13 years old
 ('00000000-0000-0000-0000-000000000011','h@x.lt');  -- driver for the trip tests

set role authenticated;

-- Onboarding ---------------------------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-000000000010');
select tests.throws($$select complete_onboarding('Jonas', (current_date - interval '13 years')::date, '{shop}', 't1', 'p1', 'mama@x.lt')$$, 'too_young', 'under 14 cannot register');
select tests.login('00000000-0000-0000-0000-00000000000d');
select tests.throws($$select complete_onboarding('Ona', (current_date - interval '16 years')::date, '{shop,car}', 't1', 'p1')$$, 'guardian_required', '14-17 need guardian email');
select tests.throws($$select complete_onboarding('Ona', (current_date - interval '16 years')::date, '{shop,car}', '', 'p1', 'mama@x.lt')$$, 'consent_required', 'terms consent required');
select tests.throws($$select complete_onboarding('Ona', (current_date - interval '16 years')::date, '{shop}', 't1', 'p1', 'D@x.lt')$$, 'guardian_email_is_own', 'guardian email cannot be own email');
select complete_onboarding('Ona', (current_date - interval '16 years')::date, '{shop,car,carry}', 't1', 'p1', 'mama@x.lt');
select tests.ok((select skills from profiles where id = auth.uid()) = '{shop,carry}', 'minor skills limited to shop/carry');
select tests.ok((select count(*) from consents where user_id = auth.uid()) = 2, 'terms + privacy consent recorded');
select tests.login('00000000-0000-0000-0000-00000000000a'); select complete_onboarding('Algis', '1980-01-01', '{car,fix}', 't1', 'p1');
select tests.login('00000000-0000-0000-0000-00000000000b'); select complete_onboarding('Birutė', '1990-01-01', '{shop}', 't1', 'p1');
select tests.login('00000000-0000-0000-0000-00000000000c'); select complete_onboarding('Cezaris', '1985-01-01', '{shop}', 't1', 'p1');
select tests.login('00000000-0000-0000-0000-00000000000e'); select complete_onboarding('Eglė', '1970-01-01', '{}', 't1', 'p1');
select tests.login('00000000-0000-0000-0000-00000000000f'); select complete_onboarding('Feliksas', '1975-01-01', '{}', 't1', 'p1');
select tests.login('00000000-0000-0000-0000-000000000011'); select complete_onboarding('Henrikas', '1972-01-01', '{}', 't1', 'p1');
select tests.login('00000000-0000-0000-0000-00000000000a');
select complete_onboarding('Algis', '2010-01-01', '{car,fix}', 't1', 'p1');
select tests.ok((select birth_date from profile_private where id = auth.uid()) = '1980-01-01', 'birth date cannot be changed');

-- Direct writes are impossible ----------------------------------------------------------------
select tests.throws($$insert into requests(author_id, category, urgency, body, radius_m, public_location) values (auth.uid(), 'shop', 'now', 'hello world', 500, 'POINT(25 54)')$$, 'permission denied', 'no direct insert into requests');
select tests.throws($$update profile_private set guardian_confirmed = true$$, 'permission denied', 'no direct update of profile_private');
select tests.throws($$insert into blocks values (auth.uid(), '00000000-0000-0000-0000-00000000000b')$$, 'permission denied', 'no direct insert into blocks');
select tests.throws($$insert into reports(reporter_id, reason) values (auth.uid(), 'spam spam')$$, 'permission denied', 'no direct insert into reports');
select tests.throws($$select purge_old_data()$$, 'permission denied', 'purge_old_data is service-only');
select tests.throws($$select confirm_guardian('x', true, 'g1')$$, 'permission denied', 'confirm_guardian is service-only');
select tests.throws($$select issue_guardian_token(auth.uid())$$, 'permission denied', 'issue_guardian_token is service-only');
select tests.throws($$select _fuzz_point(54.0, 25.0, 200, 1.0)$$, 'permission denied', '_fuzz_point is internal');
select tests.throws($$select * from rate_limits$$, 'permission denied', 'rate_limits not readable');

-- Create requests (Vilnius) ---------------------------------------------------------------------
select tests.ok(create_request('car', 'now', 'Išsikrovė akumuliatorius', 1000, 54.6872, 25.2797, 'Kiemas prie 3 laiptinės') is not null, 'adult creates request');
select create_request('shop', 'today', 'Reikia duonos ir pieno', 2000, 54.6872, 25.2797);
select tests.login('00000000-0000-0000-0000-00000000000d');
select tests.throws($$select create_request('shop', 'now', 'Reikia duonos', 500, 54.68, 25.28)$$, 'minors_cannot_request', 'minor cannot post');
reset role;
create temp table ids as select id, category from requests;
grant select on ids to authenticated;
select tests.ok((select count(*) from requests r join request_private p on p.request_id = r.id
  where ST_Distance(r.public_location, p.exact_location) between 1 and 600) = 2, 'public location is fuzzed but within 600 m');
select tests.ok((select count(distinct public_location::text) from requests) = 1, 'same address gives same public point (no averaging attack)');
set role authenticated;

-- Fuzz: knowing the offset does not reveal the address (grid snap)
reset role;
select tests.ok(_fuzz_point(54.68720, 25.27970, 200, 1.0)::text = _fuzz_point(54.68780, 25.28050, 200, 1.0)::text,
  'two addresses ~80 m apart in one cell get the same public point');
set role authenticated;

-- Discovery only via nearby_requests ------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok((select count(*) from requests) = 0, 'stranger cannot select open requests directly');
select tests.ok((select count(*) from request_private) = 0, 'stranger cannot read exact locations');
select tests.ok((select count(*) from profiles) = 1, 'stranger sees only own profile');
select tests.ok((select count(*) from nearby_requests(54.6890, 25.2800)) = 2, 'helper ~200 m away sees both');
select tests.ok((select count(*) from nearby_requests(54.7500, 25.2800)) = 0, 'helper 7 km away sees nothing');
select tests.ok((select min(approx_distance_m) % 50 from nearby_requests(54.6890, 25.2800)) = 0, 'distance rounded to 50 m');
select tests.ok((select bool_and(free_text_allowed(id)) is false from ids), 'free_text_allowed says nothing to non-participants');

-- Minors ------------------------------------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000d');
select tests.ok((select count(*) from nearby_requests(54.6890, 25.2800)) = 0, 'unconfirmed minor sees nothing');
select tests.throws(format('select accept_request(%L)', (select id from ids where category = 'shop')), 'guardian_required', 'unconfirmed minor cannot accept');
reset role;
set role service_role;
select tests.login(null);
create temp table tok as select issue_guardian_token('00000000-0000-0000-0000-00000000000d') t;
select tests.throws($$select confirm_guardian('wrong', true, 'g1')$$, 'invalid_token', 'bad token rejected');
select confirm_guardian((select t from tok), true, 'g1');
select tests.throws(format('select confirm_guardian(%L, true, %L)', (select t from tok), 'g1'), 'invalid_token', 'token is single-use');
reset role;
select tests.ok((select guardian_confirmed from profile_private where id = '00000000-0000-0000-0000-00000000000d'), 'guardian confirmed');
select tests.ok(exists (select 1 from consents where user_id = '00000000-0000-0000-0000-00000000000d' and kind = 'guardian' and evidence = 'mama@x.lt'), 'guardian consent evidence stored');
set role authenticated;
select tests.login('00000000-0000-0000-0000-00000000000d');
select tests.ok((select array_agg(category::text) from nearby_requests(54.6890, 25.2800)) = '{shop}', 'confirmed minor sees only shop/carry');
select tests.throws(format('select accept_request(%L)', (select id from ids where category = 'car')), 'not_allowed_for_minor', 'minor cannot accept car request');
-- changing guardian email voids confirmation
select complete_onboarding('Ona', (current_date - interval '16 years')::date, '{shop}', 't1', 'p1', 'kitas@x.lt');
select tests.ok((select not guardian_confirmed from profile_private where id = auth.uid()), 'changing guardian email resets confirmation');
select tests.ok((select count(*) from nearby_requests(54.6890, 25.2800)) = 0, 'minor with new unconfirmed guardian sees nothing again');
reset role; update profile_private set guardian_confirmed = true where id = '00000000-0000-0000-0000-00000000000d'; set role authenticated;

-- Offer, author confirms, exact location, chat ------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000b');
select accept_request((select id from ids where category = 'car'));
select tests.ok((select status = 'offered' from requests where id = (select id from ids where category = 'car')), 'offering sets status offered');
select tests.ok((select count(*) from request_private) = 0, 'offered helper does NOT see exact location yet');
select tests.ok((select count(*) from request_location((select id from ids where category = 'car'))) = 0, 'request_location empty before confirmation');
insert into messages(request_id, sender_id, kind, body) values ((select id from ids where category = 'car'), auth.uid(), 'preset', 'Einu padėti');
select tests.throws(format('select confirm_helper(%L)', (select id from ids where category = 'car')), 'not_allowed', 'helper cannot confirm themselves');
select tests.login('00000000-0000-0000-0000-00000000000c');
select tests.ok((select count(*) from nearby_requests(54.6890, 25.2800) where category = 'car') = 0, 'offered request hidden from other helpers');
select tests.throws(format('select accept_request(%L)', (select id from ids where category = 'car')), 'not_available', 'second helper cannot offer on an offered request');
select tests.login('00000000-0000-0000-0000-00000000000a');
select confirm_helper((select id from ids where category = 'car'));
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok((select count(*) from request_private) = 1, 'confirmed helper reads exact location');
select tests.ok((select count(*) from request_location((select id from ids where category = 'car'))) = 1, 'request_location works for the helper');
select tests.ok((select count(*) from profiles) = 2, 'helper sees author profile');
select tests.throws(format('select accept_request(%L)', (select id from ids where category = 'car')), 'not_available', 'cannot accept twice');
insert into messages(request_id, sender_id, kind, body) values ((select id from ids where category = 'car'), auth.uid(), 'text', 'Mano adresas: Gedimino 1');
select tests.login('00000000-0000-0000-0000-00000000000e');
select tests.ok((select count(*) from messages) = 0, 'stranger cannot read chat');
select tests.ok((select count(*) from request_private) = 0, 'stranger still cannot read exact location');
select tests.ok((select count(*) from request_location((select id from ids where category = 'car'))) = 0, 'request_location empty for a stranger');
select tests.throws($$select * from push_targets_for_request(gen_random_uuid())$$, 'permission denied', 'push targets are service-only');
select tests.throws(format($q$insert into messages(request_id, sender_id, kind, body) values (%L, auth.uid(), 'text', 'labas')$q$, (select id from ids where category = 'car')), 'row-level security', 'stranger cannot post in chat');
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.throws(format($q$insert into messages(request_id, sender_id, kind, body) values (%L, '00000000-0000-0000-0000-00000000000a', 'text', 'fake')$q$, (select id from ids where category = 'car')), 'row-level security', 'cannot send as someone else');
select release_request((select id from ids where category = 'car'));
select tests.ok((select count(*) from request_private) = 0, 'released helper loses exact location');
select tests.login('00000000-0000-0000-0000-00000000000c');
select accept_request((select id from ids where category = 'car'));
select tests.ok((select count(*) from messages) = 0, 'new helper cannot read previous helper chat');
select tests.login('00000000-0000-0000-0000-00000000000a');
select confirm_helper((select id from ids where category = 'car'));
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.ok((select count(*) from messages) = 2, 'author still sees the old thread');

-- Minor chat: presets only
select tests.login('00000000-0000-0000-0000-00000000000d');
select accept_request((select id from ids where category = 'shop'));
select tests.throws(format($q$insert into messages(request_id, sender_id, kind, body) values (%L, auth.uid(), 'text', 'labas')$q$, (select id from ids where category = 'shop')), 'row-level security', 'minor cannot send free text');
insert into messages(request_id, sender_id, kind, body) values ((select id from ids where category = 'shop'), auth.uid(), 'preset', 'Einu padėti');
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.throws(format($q$insert into messages(request_id, sender_id, kind, body) values (%L, auth.uid(), 'text', 'ateik į vidų')$q$, (select id from ids where category = 'shop')), 'row-level security', 'adult cannot free-text a minor');
select tests.ok(not free_text_allowed((select id from ids where category = 'shop')), 'UI can see free text is off');
-- guardian withdraws consent: minor's accepted request is released
reset role; set role service_role; select tests.login(null);
select confirm_guardian(issue_guardian_token('00000000-0000-0000-0000-00000000000d'), false, 'g1');
reset role;
select tests.ok((select status = 'open' from requests where category = 'shop'), 'guardian withdrawal releases minor''s task');
set role authenticated;

-- Blocking ---------------------------------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000a');
select block_user('00000000-0000-0000-0000-00000000000f');
select tests.throws($$select block_user(auth.uid())$$, 'bad_user', 'cannot block self');
select tests.login('00000000-0000-0000-0000-00000000000f');
select tests.ok((select count(*) from nearby_requests(54.6890, 25.2800)) = 0, 'blocked user does not see author requests');
select tests.throws(format('select accept_request(%L)', (select id from ids where category = 'shop')), 'not_available', 'blocked user cannot accept by id');
select tests.login('00000000-0000-0000-0000-00000000000a');
select block_user('00000000-0000-0000-0000-00000000000c');
select tests.ok((select status = 'open' and helper_id is null from requests where category = 'car'), 'blocking current helper reopens request');

-- Reports ----------------------------------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000e');
select report('Įtartinas prašymas', p_request => (select id from ids where category = 'shop'));
select tests.throws($$select report('labas', p_message => 1)$$, 'not_allowed', 'cannot report a message you cannot see');
select tests.ok((select count(*) from reports) = 0, 'reports are not readable by users');

-- Push targets ------------------------------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000e');
select save_push_subscription('https://push.example/e', 'k', 'a', 54.6890, 25.2800);
select tests.login('00000000-0000-0000-0000-00000000000c');
select save_push_subscription('https://push.example/c', 'k', 'a', 54.80, 25.28);
select tests.login('00000000-0000-0000-0000-00000000000a');
create temp table r3 as select create_request('fix', 'week', 'Reikia pakabinti lentyną', 1000, 54.6872, 25.2797) id;
reset role;
select tests.ok((select array_agg(endpoint) from push_targets_for_request((select id from r3))) = '{https://push.example/e}', 'push goes only to subscribers in range');
select tests.ok((select ST_Distance(notify_area, ST_SetSRID(ST_MakePoint(25.2800, 54.6890), 4326)::geography) > 1 from push_subscriptions where endpoint = 'https://push.example/e'), 'notify area is stored snapped, not exact');
set role authenticated;

-- Rate limiting ------------------------------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000e');
select tests.throws($q$do $d$ begin for i in 1..11 loop perform * from nearby_requests(54.6890, 25.2800 + i * 0.0001); end loop; end $d$$q$, 'rate_limited', 'nearby_requests is rate limited');

-- Decline, deliver, timers, planned trips, wider search -----------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000e');
select accept_request((select id from r3));
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.throws(format('select complete_request(%L)', (select id from r3)), 'not_allowed', 'cannot complete before confirming a helper');
select decline_helper((select id from r3));
select tests.ok((select status = 'open' and helper_id is null from requests where id = (select id from r3)), 'declining reopens the request');
select tests.login('00000000-0000-0000-0000-00000000000e');
select tests.ok((select count(*) from nearby_requests(54.6891, 25.2801) where id = (select id from r3)) = 0, 'declined helper no longer sees the request');
select tests.throws(format('select accept_request(%L)', (select id from r3)), 'not_available', 'declined helper cannot offer again');
-- an unconfirmed offer expires (1 h urgent / 3 h otherwise)
select tests.login('00000000-0000-0000-0000-00000000000f');
select tests.throws(format('select accept_request(%L)', (select id from r3)), 'not_available', 'blocked user still cannot offer');
reset role;
update requests set status = 'offered', helper_id = '00000000-0000-0000-0000-00000000000e', offered_at = now() - interval '4 hours' where id = (select id from r3);
set role service_role; select tests.login(null);
select tick_requests();
reset role;
select tests.ok((select status = 'open' and helper_id is null from requests where id = (select id from r3)), 'stale offer is withdrawn by tick_requests');
set role authenticated;
-- planned trip: published 3 days before the date, may reach 10 km, destination is private
select tests.login('00000000-0000-0000-0000-00000000000a');
select cancel_request((select id from r3));  -- max 3 active requests per author
select tests.throws($$select create_request('shop', 'today', 'Reikia duonos ir pieno', 10000, 54.6872, 25.2797)$$, 'bad_radius', 'only trips may reach 10 km');
select tests.throws($$select create_request('ride', 'planned', 'Nuvežti į Šiaulius', 10000, 54.6872, 25.2797, p_needed_on => current_date - 1, p_trip_city => 'Šiauliai')$$, 'bad_date', 'planned date cannot be in the past');
select tests.throws($$select create_request('ride', 'planned', 'Nuvežti į Šiaulius', 10000, 54.6872, 25.2797, p_needed_on => current_date + 10)$$, 'trip_city_required', 'trip needs a city');
create temp table trip as select create_request('ride', 'planned', 'Nuvežti į Šiaulius ir parvežti', 10000, 54.6872, 25.2797,
  p_needed_on => current_date + 10, p_publish_lead_days => 3, p_trip_city => 'Šiauliai', p_trip_area => 'Centras',
  p_trip_time => '10:00', p_return_trip => true, p_dest_address => 'Vilniaus g. 1') id;
select tests.login('00000000-0000-0000-0000-000000000011');
select tests.ok((select count(*) from nearby_requests(54.6890, 25.2800) where id = (select id from trip)) = 0, 'planned request is not visible before its publish time');
reset role;
update requests set publish_at = now() - interval '1 minute' where id = (select id from trip);
set role service_role; select tests.login(null);
select tick_requests();
reset role;
select tests.ok((select published_at is not null from requests where id = (select id from trip)), 'tick_requests publishes planned requests');
set role authenticated;
select tests.login('00000000-0000-0000-0000-000000000011');
select tests.ok((select trip_city = 'Šiauliai' and return_trip and approx_m = 1500 from nearby_requests(54.7300, 25.2800) where id = (select id from trip)), 'trip ~5 km away visible with coarse area');
select tests.ok((select count(*) from nearby_requests(54.6890, 25.2800) where id = (select id from trip) and approx_distance_m % 500 = 0) = 1, 'distance to coarse requests rounded to 500 m');
select accept_request((select id from trip));
select tests.ok((select count(*) from request_location((select id from trip))) = 0, 'destination hidden before confirmation');
select tests.login('00000000-0000-0000-0000-00000000000a');
select confirm_helper((select id from trip));
select tests.login('00000000-0000-0000-0000-000000000011');
select tests.ok((select dest_address = 'Vilniaus g. 1' from request_location((select id from trip))), 'confirmed driver sees the destination');
select mark_delivered((select id from trip));
select tests.throws(format('select mark_delivered(%L)', (select id from trip)), 'not_allowed', 'cannot mark delivered twice');
reset role;
update requests set delivered_at = now() - interval '25 hours' where id = (select id from trip);
set role service_role; select tests.login(null);
select tick_requests();
reset role;
select tests.ok((select status = 'done' from requests where id = (select id from trip)), 'delivered request auto-closes after 24 h');
select tests.ok((select count(*) from request_private where request_id = (select id from trip)) = 0, 'auto-closed request loses exact location');
select tests.ok((select helped_count from profiles where id = '00000000-0000-0000-0000-000000000011') = 0, 'auto-close does not count as confirmed help');
-- wider search: only the author, only bigger, coarse point = nearest settlement
insert into settlements(name, location) values ('Pavyzdžių k.', ST_SetSRID(ST_MakePoint(25.30, 54.70), 4326)::geography);
set role authenticated;
select tests.login('00000000-0000-0000-0000-00000000000a');
create temp table wide as select create_request('fix', 'week', 'Reikia nukirsti medį sode', 2000, 54.6872, 25.2797) id;
select tests.throws(format('select expand_radius(%L, 1000)', (select id from wide)), 'bad_radius', 'radius can only grow');
select tests.login('00000000-0000-0000-0000-00000000000e');
select tests.throws(format('select expand_radius(%L, 5000)', (select id from wide)), 'not_allowed', 'only the author can widen the search');
select tests.login('00000000-0000-0000-0000-00000000000a');
select expand_radius((select id from wide), 5000);
reset role;
select tests.ok((select radius_m = 5000 and place_name = 'Pavyzdžių k.' and ST_Distance(public_location, ST_SetSRID(ST_MakePoint(25.30, 54.70), 4326)::geography) < 1
  from requests where id = (select id from wide)), 'wider search shows only the settlement centre');
set role authenticated;
-- notification preferences: quiet hours and the "nearby" switch
select tests.login('00000000-0000-0000-0000-00000000000e');
select set_notification_prefs(true, false, true, ((now() at time zone 'Europe/Vilnius')::time - interval '1 hour')::time,
  ((now() at time zone 'Europe/Vilnius')::time + interval '1 hour')::time, true, true);
select tests.ok((select not vibrate from notification_prefs), 'own prefs readable');
reset role;
select tests.ok((select count(*) from push_targets_for_request((select id from wide)) where endpoint = 'https://push.example/e') = 0, 'quiet hours suppress nearby alerts');
select tests.ok((select count(*) from push_targets_for_user('00000000-0000-0000-0000-00000000000e', 'own')) = 1, 'own-request news ignore quiet hours');
set role authenticated;
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok((select count(*) from notification_prefs) = 0, 'other users'' prefs not readable');
select tests.throws($$select tick_requests()$$, 'permission denied', 'tick_requests is service-only');

-- Complete, data rights -------------------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000b');
select accept_request((select id from ids where category = 'shop'));
select tests.login('00000000-0000-0000-0000-00000000000a');
select confirm_helper((select id from ids where category = 'shop'));
-- Avatars ------------------------------------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.throws($$select set_avatar('<script>', true)$$, 'bad_avatar', 'avatar accepts only a drawing code');
select tests.throws($$insert into avatars(user_id, code) values (auth.uid(), 'a2.0.0.0.0.0.0.0.0.0.0')$$, 'permission denied', 'avatars are written only through set_avatar');
select set_avatar('a2.0.1.2.3.4.0.0.1.2.3', true);
select tests.login('00000000-0000-0000-0000-00000000000b');
select set_avatar('a2.1.1.1.1.1.1.1.1.1.1', false);
select tests.ok((select count(*) from avatars) = 1, 'avatars table shows only the own row');
select tests.ok((select author_avatar = 'a2.0.1.2.3.4.0.0.1.2.3' and helper_avatar is null
  from request_avatars(array[(select id from ids where category = 'shop')])), 'helper sees the visible author avatar, not a hidden one');
select set_avatar('a2.1.1.1.1.1.1.1.1.1.1', true);
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.ok((select helper_avatar = 'a2.1.1.1.1.1.1.1.1.1.1' from request_avatars(array[(select id from ids where category = 'shop')])), 'author sees the helper avatar when shown');
select set_avatar('a2.0.1.2.3.4.0.0.1.2.3', false);
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok((select author_avatar is null from request_avatars(array[(select id from ids where category = 'shop')])), 'hidden author avatar is not sent');
select tests.login('00000000-0000-0000-0000-00000000000e');
select tests.throws($$select * from request_avatars(array[gen_random_uuid()])$$, 'onboarding_required', 'avatars need a finished profile') where not exists (select 1 from profiles where id = auth.uid());
select tests.ok((select count(*) from request_avatars(array[(select id from ids where category = 'shop')])) = 0, 'strangers get no avatars of a taken request') where exists (select 1 from profiles where id = auth.uid());

select tests.login('00000000-0000-0000-0000-00000000000a');
select complete_request((select id from ids where category = 'shop'), 'Ačiū labai!');
select tests.ok((select count(*) from request_private where request_id = (select id from ids where category = 'shop')) = 0, 'exact location deleted after completion');
select tests.ok((select export_my_data() -> 'my_requests' ->> 0) is not null, 'export_my_data returns own data');
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok(export_my_data()::text not like '%a@x.lt%', 'export does not contain other users'' emails');
select delete_my_account();
reset role;
select tests.ok(not exists (select 1 from profiles where id = '00000000-0000-0000-0000-00000000000b'), 'account deleted');
select tests.ok((select helper_id is null and status = 'done' from requests where category = 'shop'), 'author keeps own request history after helper deleted');

-- Anonymous visit totals: visitors can only add one, never read
reset role; set role anon;
select count_visit('open', 'reklama-1'); select count_visit('open', 'reklama-1'); select count_visit('hack', 'x'); select count_visit('open', 'Bjaurus <tekstas>');
select tests.throws($$select * from visit_stats$$, 'permission denied', 'visitors cannot read the totals');
reset role;
select tests.ok((select count(*) = 1 and max(n) = 2 from visit_stats), 'visits are added up, wrong input is ignored');
set role authenticated;
select tests.throws($$select * from visit_stats$$, 'permission denied', 'members cannot read the totals');
select tests.throws($$insert into app_owner values ('00000000-0000-0000-0000-00000000000b')$$, 'permission denied', 'nobody can make themselves the owner');
reset role; insert into app_owner values ('00000000-0000-0000-0000-00000000000a'); set role authenticated;
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok((select count(*) = 0 from visit_totals()), 'a member gets no visit totals');
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.ok((select max(n) = 2 from visit_totals()), 'the owner gets the visit totals');

-- Members per town: totals only, names only from the list
set role authenticated;
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.throws($$select set_town('Bjaurus tekstas')$$, 'bad_town', 'only listed towns are accepted');
select set_town('Venta'); select set_town('Naujoji Akmenė');
select tests.login('00000000-0000-0000-0000-00000000000c'); select set_town('Naujoji Akmenė');
select tests.ok((select count(*) = 1 and max(members) = 2 and bool_and(mine) from community_towns()), 'members are counted once per town');
select tests.ok(export_my_data() ->> 'town' = 'Naujoji Akmenė', 'export contains the own town');
select tests.throws($$select * from member_towns$$, 'permission denied', 'nobody can read who chose which town');
select set_town(null);
select tests.ok((select max(members) = 1 and not bool_or(mine) from community_towns()), 'a town can be removed');
select tests.login('00000000-0000-0000-0000-000000000010');
select tests.throws($$select * from community_towns()$$, 'onboarding_required', 'town totals need a finished profile');
reset role;
-- Phone notifications: the database hands changes to the notify function (net.http_post is a stand-in here)
set role authenticated;
select tests.login('00000000-0000-0000-0000-00000000000c');
select tests.throws($$select * from push_config$$, 'permission denied', 'members cannot read the notification keys');
select tests.throws($$select push_setup()$$, 'permission denied', 'members cannot call push_setup');
select tests.throws($$select _notify_send('{}')$$, 'permission denied', 'members cannot send to the notify function');
select tests.ok(push_public_key() is null, 'the public key can be asked for');
select save_push_subscription('https://fcm.googleapis.com/t1', 'k', 'a', 54.68, 25.28);
reset role;
select tests.ok((select count(*) = 0 from net.sent), 'nothing is sent until the function address is set');
update push_config set function_url = 'https://x.supabase.co/functions/v1/notify';
delete from push_subscriptions where endpoint = 'https://fcm.googleapis.com/t1';
delete from rate_limits;
set role authenticated;
select save_push_subscription('https://fcm.googleapis.com/t1', 'k', 'a', 54.68, 25.28);
reset role;
select tests.ok((select count(*) = 1 and bool_and(body->>'table' = 'push_subscriptions' and body->'record' = jsonb_build_object('id', body#>'{record,id}')
  and headers->>'x-webhook-secret' = (select webhook_secret from push_config)) from net.sent), 'a new phone is announced, without its keys');
delete from net.sent;
update requests set status = status where id = (select id from requests limit 1);
select tests.ok((select count(*) = 1 and bool_and(body->>'type' = 'UPDATE' and body->>'table' = 'requests' and body ? 'old_record') from net.sent), 'a changed request is announced');
delete from net.sent;
create or replace function net.http_post(url text, body jsonb, params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000)
  returns bigint language plpgsql as $$ begin raise exception 'net is down'; end $$;
update requests set status = status where id = (select id from requests limit 1);
select tests.ok(true, 'a failed notification never stops the change itself');
-- anon cannot call anything
set role anon;
select tests.throws($$select * from nearby_requests(54.68, 25.28)$$, 'permission denied', 'anon cannot call nearby_requests');
select tests.throws($$select * from request_avatars(array[gen_random_uuid()])$$, 'permission denied', 'anon cannot read avatars');
select tests.throws($$select * from community_towns()$$, 'permission denied', 'anon cannot read town totals');
select tests.throws($$select * from profiles$$, 'permission denied', 'anon cannot read profiles');
select tests.throws($$select push_public_key()$$, 'permission denied', 'anon cannot ask for the push key');
reset role;
set role service_role;
select purge_old_data();
reset role;
select tests.ok(true, 'purge_old_data runs');
\echo ALL TESTS PASSED
