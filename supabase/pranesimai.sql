-- Pranešimai į telefoną: duomenų bazė pati praneša Edge Function „notify“, kai atsiranda ar pasikeičia prašymas ar žinutė.
-- Raktų ranka vesti nereikia: slaptažodį sukuria ši lentelė, o pranešimų raktų porą – pati funkcija (pirmą kartą iškviesta).
-- Galima kartoti. Esamų duomenų nekeičia ir netrina. Tvarka: 1) ši migracija, 2) notify funkcija, 3) select push_setup();
begin;
set local search_path = public, extensions;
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
commit;
