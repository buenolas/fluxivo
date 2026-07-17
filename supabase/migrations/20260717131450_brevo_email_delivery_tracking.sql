create table private.email_deliveries (
  id bigint generated always as identity primary key,
  provider text not null default 'brevo',
  provider_message_id text not null unique,
  source text not null,
  outbox_id bigint references private.email_outbox (id) on delete cascade,
  auth_user_id uuid,
  recipient extensions.citext not null,
  message_kind text not null,
  status text not null default 'accepted',
  accepted_at timestamptz not null default now(),
  delivered_at timestamptz,
  last_event_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  constraint email_deliveries_provider_check check (provider = 'brevo'),
  constraint email_deliveries_source_check check (source in ('auth', 'outbox')),
  constraint email_deliveries_source_reference_check check (
    (source = 'outbox' and outbox_id is not null and auth_user_id is null)
    or (source = 'auth' and outbox_id is null and auth_user_id is not null)
  ),
  constraint email_deliveries_status_check check (
    status in (
      'accepted', 'sent', 'delivered', 'deferred', 'soft_bounce',
      'hard_bounce', 'blocked', 'invalid', 'spam', 'error', 'unsubscribed'
    )
  )
);

create index email_deliveries_outbox_id_idx
  on private.email_deliveries (outbox_id)
  where outbox_id is not null;

create index email_deliveries_auth_user_id_idx
  on private.email_deliveries (auth_user_id)
  where auth_user_id is not null;

create table private.email_delivery_events (
  id bigint generated always as identity primary key,
  delivery_id bigint not null references private.email_deliveries (id) on delete cascade,
  event_type text not null,
  occurred_at timestamptz not null,
  reason text,
  created_at timestamptz not null default now(),
  constraint email_delivery_events_type_check check (
    event_type in (
      'sent', 'delivered', 'deferred', 'soft_bounce', 'hard_bounce',
      'blocked', 'invalid', 'spam', 'error', 'unsubscribed'
    )
  ),
  constraint email_delivery_events_idempotency unique (delivery_id, event_type, occurred_at)
);

alter table private.email_deliveries enable row level security;
alter table private.email_delivery_events enable row level security;

create function public.record_email_delivery(
  p_provider_message_id text,
  p_source text,
  p_outbox_id bigint,
  p_auth_user_id uuid,
  p_recipient text,
  p_message_kind text
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  delivery_id bigint;
begin
  if p_provider_message_id is null or pg_catalog.length(p_provider_message_id) > 200
    or p_recipient is null or pg_catalog.length(p_recipient) > 320
    or p_message_kind is null or pg_catalog.length(p_message_kind) > 100 then
    raise exception using errcode = '22023', message = 'VALIDATION_ERROR';
  end if;

  insert into private.email_deliveries (
    provider_message_id,
    source,
    outbox_id,
    auth_user_id,
    recipient,
    message_kind
  )
  values (
    p_provider_message_id,
    p_source,
    p_outbox_id,
    p_auth_user_id,
    p_recipient,
    p_message_kind
  )
  on conflict (provider_message_id) do nothing
  returning id into delivery_id;

  if delivery_id is null then
    select id into delivery_id
    from private.email_deliveries
    where provider_message_id = p_provider_message_id;
  end if;

  return delivery_id;
end;
$$;

create function public.record_email_delivery_event(
  p_provider_message_id text,
  p_event_type text,
  p_occurred_at timestamptz,
  p_reason text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  delivery_id bigint;
  normalized_reason text := pg_catalog.left(p_reason, 500);
begin
  select id into delivery_id
  from private.email_deliveries
  where provider_message_id = p_provider_message_id;

  if delivery_id is null then
    raise exception using errcode = 'P0002', message = 'DELIVERY_NOT_FOUND';
  end if;

  insert into private.email_delivery_events (delivery_id, event_type, occurred_at, reason)
  values (delivery_id, p_event_type, p_occurred_at, normalized_reason)
  on conflict (delivery_id, event_type, occurred_at) do nothing;

  update private.email_deliveries
  set
    status = p_event_type,
    delivered_at = case
      when p_event_type = 'delivered' then p_occurred_at
      else delivered_at
    end,
    last_event_at = p_occurred_at,
    last_error = case
      when p_event_type in ('deferred', 'soft_bounce', 'hard_bounce', 'blocked', 'invalid', 'spam', 'error')
        then coalesce(normalized_reason, p_event_type)
      else null
    end
  where id = delivery_id
    and (
      last_event_at is null
      or p_occurred_at > last_event_at
      or (
        p_occurred_at = last_event_at
        and array_position(
          array['accepted', 'sent', 'deferred', 'soft_bounce', 'error', 'delivered', 'hard_bounce', 'blocked', 'invalid', 'spam', 'unsubscribed'],
          p_event_type
        ) >= array_position(
          array['accepted', 'sent', 'deferred', 'soft_bounce', 'error', 'delivered', 'hard_bounce', 'blocked', 'invalid', 'spam', 'unsubscribed'],
          status
        )
      )
    );
end;
$$;

revoke all on table private.email_deliveries from public, anon, authenticated;
revoke all on table private.email_delivery_events from public, anon, authenticated;
revoke all on sequence private.email_deliveries_id_seq from public, anon, authenticated;
revoke all on sequence private.email_delivery_events_id_seq from public, anon, authenticated;

grant select, insert, update on table private.email_deliveries to service_role;
grant select, insert on table private.email_delivery_events to service_role;
grant usage, select on sequence private.email_deliveries_id_seq to service_role;
grant usage, select on sequence private.email_delivery_events_id_seq to service_role;

revoke all on function public.record_email_delivery(text, text, bigint, uuid, text, text)
  from public, anon, authenticated;
revoke all on function public.record_email_delivery_event(text, text, timestamptz, text)
  from public, anon, authenticated;
grant execute on function public.record_email_delivery(text, text, bigint, uuid, text, text)
  to service_role;
grant execute on function public.record_email_delivery_event(text, text, timestamptz, text)
  to service_role;
