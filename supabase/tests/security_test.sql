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
 ('00000000-0000-0000-0000-000000000010','g@x.lt');  -- 13 years old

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

-- Accept, exact location, chat ------------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000b');
select accept_request((select id from ids where category = 'car'));
select tests.ok((select count(*) from request_private) = 1, 'accepted helper reads exact location');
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
select tests.ok((select count(*) from messages) = 1, 'author still sees the old thread');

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

-- Complete, data rights -------------------------------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000b');
select accept_request((select id from ids where category = 'shop'));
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
-- anon cannot call anything
set role anon;
select tests.throws($$select * from nearby_requests(54.68, 25.28)$$, 'permission denied', 'anon cannot call nearby_requests');
select tests.throws($$select * from profiles$$, 'permission denied', 'anon cannot read profiles');
reset role;
set role service_role;
select purge_old_data();
reset role;
select tests.ok(true, 'purge_old_data runs');
\echo ALL TESTS PASSED
