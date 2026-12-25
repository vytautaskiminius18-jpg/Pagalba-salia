-- Avatarai: paleisti veikiančioje Supabase duomenų bazėje (SQL Editor > New query > Run).
-- Jei jau leidote ankstesnę šio failo versiją, paleiskite dar kartą. Nieko netrina ir nekeičia esamų duomenų; paleisti pakartotinai saugu. Naujai bazei nereikia: viskas jau yra schema.sql.
begin;

-- Drawn avatar (rev. 4). The code is only digits (parts of a drawing, see src/lib/avatar.ts): no text,
-- links or photos. Other people get it only through request_avatars(), and only while visible is true.
create table if not exists avatars (
  user_id uuid primary key references profiles(id) on delete cascade,
  code text not null check (code ~ '^a[0-9](\.[0-9]){6,12}$'),
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table avatars drop constraint if exists avatars_code_check;
alter table avatars add constraint avatars_code_check check (code ~ '^a[0-9](\.[0-9]){6,12}$');
alter table avatars enable row level security;
drop policy if exists avatars_own on avatars;
create policy avatars_own on avatars for select to authenticated using (user_id = auth.uid());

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

-- Same as before, plus the avatar in "Atsisiųsti mano duomenis".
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

revoke all on table avatars from public, anon, authenticated;
grant select on table avatars to authenticated;  -- own row only (policy above)
grant all on table avatars to service_role;
revoke execute on function set_avatar(text,boolean), request_avatars(uuid[]) from public, anon, authenticated;
grant execute on function set_avatar(text,boolean), request_avatars(uuid[]) to authenticated;

commit;
