alter table private.email_outbox
  add column provider_message_id text,
  add column updated_at timestamptz not null default now();

create trigger set_email_outbox_updated_at
before update on private.email_outbox
for each row execute function private.set_updated_at();

create function private.get_invitation_email_outbox(p_invitation_id uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_outbox_id bigint;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;

  if not exists (
    select 1
    from public.invitations as i
    where i.id = p_invitation_id
      and private.is_space_owner(i.space_id)
  ) then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN';
  end if;

  select o.id into v_outbox_id
  from private.email_outbox as o
  where o.invitation_id = p_invitation_id
    and o.status in ('queued', 'failed')
  order by o.created_at desc
  limit 1;

  if v_outbox_id is null then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  return v_outbox_id;
end;
$$;

create function public.get_invitation_email_outbox(p_invitation_id uuid)
returns bigint
language sql
security invoker
set search_path = ''
as $$
  select private.get_invitation_email_outbox(p_invitation_id)
$$;

create function private.prepare_invitation_email(p_outbox_id bigint, p_token text)
returns table (
  outbox_id bigint,
  recipient text,
  event_type text,
  space_name text,
  inviter_name text,
  invitation_role public.member_role,
  expires_at timestamptz,
  attempt integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_delivery record;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;

  select
    o.id,
    o.recipient,
    o.event_type,
    o.status,
    o.attempts,
    i.token_hash,
    i.role,
    i.expires_at,
    i.accepted_at,
    i.revoked_at,
    s.id as space_id,
    s.name as space_name,
    p.full_name as inviter_name
  into v_delivery
  from private.email_outbox as o
  join public.invitations as i on i.id = o.invitation_id
  join public.spaces as s on s.id = i.space_id
  join public.profiles as p on p.id = i.invited_by
  where o.id = p_outbox_id;

  if not found or not private.is_space_owner(v_delivery.space_id) then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN';
  end if;

  if v_delivery.status = 'sent'
    or v_delivery.accepted_at is not null
    or v_delivery.revoked_at is not null
    or v_delivery.expires_at <= pg_catalog.now() then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  if pg_catalog.encode(extensions.digest(p_token, 'sha256'), 'hex') <> v_delivery.token_hash then
    raise exception using errcode = 'P0001', message = 'INVITATION_INVALID';
  end if;

  update private.email_outbox
  set status = 'queued', attempts = attempts + 1, last_error = null
  where id = p_outbox_id;

  return query select
    v_delivery.id,
    v_delivery.recipient::text,
    v_delivery.event_type,
    v_delivery.space_name,
    v_delivery.inviter_name,
    v_delivery.role,
    v_delivery.expires_at,
    v_delivery.attempts + 1;
end;
$$;

create function public.prepare_invitation_email(p_outbox_id bigint, p_token text)
returns table (
  outbox_id bigint,
  recipient text,
  event_type text,
  space_name text,
  inviter_name text,
  invitation_role public.member_role,
  expires_at timestamptz,
  attempt integer
)
language sql
security invoker
set search_path = ''
as $$
  select * from private.prepare_invitation_email(p_outbox_id, p_token)
$$;

create function private.finish_invitation_email(
  p_outbox_id bigint,
  p_success boolean,
  p_provider_message_id text default null,
  p_error text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.role()) <> 'service_role' then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN';
  end if;

  update private.email_outbox
  set
    status = case when p_success then 'sent' else 'failed' end,
    sent_at = case when p_success then pg_catalog.now() else null end,
    provider_message_id = case when p_success then pg_catalog.left(p_provider_message_id, 200) else null end,
    last_error = case when p_success then null else pg_catalog.left(coalesce(p_error, 'UNKNOWN'), 500) end
  where id = p_outbox_id;

  if not found then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;
end;
$$;

create function public.finish_invitation_email(
  p_outbox_id bigint,
  p_success boolean,
  p_provider_message_id text default null,
  p_error text default null
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.finish_invitation_email(p_outbox_id, p_success, p_provider_message_id, p_error)
$$;

revoke all on function public.get_invitation_email_outbox(uuid) from public, anon;
revoke all on function public.prepare_invitation_email(bigint, text) from public, anon;
revoke all on function public.finish_invitation_email(bigint, boolean, text, text) from public, anon, authenticated;
grant execute on function public.get_invitation_email_outbox(uuid) to authenticated, service_role;
grant execute on function public.prepare_invitation_email(bigint, text) to authenticated, service_role;
grant execute on function public.finish_invitation_email(bigint, boolean, text, text) to service_role;

revoke all on function private.get_invitation_email_outbox(uuid) from public, anon, authenticated, service_role;
revoke all on function private.prepare_invitation_email(bigint, text) from public, anon, authenticated, service_role;
revoke all on function private.finish_invitation_email(bigint, boolean, text, text) from public, anon, authenticated;
grant execute on function private.get_invitation_email_outbox(uuid) to authenticated, service_role;
grant execute on function private.prepare_invitation_email(bigint, text) to authenticated, service_role;
grant execute on function private.finish_invitation_email(bigint, boolean, text, text) to service_role;
