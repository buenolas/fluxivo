create or replace function public.record_email_delivery_event(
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
  v_delivery_id bigint;
  normalized_reason text := pg_catalog.left(p_reason, 500);
begin
  select id into v_delivery_id
  from private.email_deliveries
  where provider_message_id = p_provider_message_id;

  if v_delivery_id is null then
    raise exception using errcode = 'P0002', message = 'DELIVERY_NOT_FOUND';
  end if;

  insert into private.email_delivery_events (delivery_id, event_type, occurred_at, reason)
  values (v_delivery_id, p_event_type, p_occurred_at, normalized_reason)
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
  where id = v_delivery_id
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
