alter table private.email_outbox
  alter column invitation_id drop not null,
  add column audit_event_id bigint references public.audit_events (id) on delete restrict,
  add column user_id uuid references public.profiles (id) on delete restrict,
  add column space_id uuid references public.spaces (id) on delete restrict,
  add column payload jsonb not null default '{}'::jsonb;

alter table private.email_outbox drop constraint email_outbox_event_type_check;
alter table private.email_outbox add constraint email_outbox_event_type_check
  check (event_type in (
    'invitation.created', 'invitation.resent', 'space.achieved',
    'member.role_changed', 'member.removed', 'weekly.summary'
  ));
alter table private.email_outbox add constraint email_outbox_source_check check (
  (invitation_id is not null and audit_event_id is null and user_id is null and space_id is null)
  or (invitation_id is null and audit_event_id is not null and user_id is not null and space_id is not null)
);

create unique index email_outbox_audit_recipient_idx
on private.email_outbox (audit_event_id, user_id)
where audit_event_id is not null;

create function private.enqueue_audit_transactional_emails()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_space_name text;
begin
  if new.action not in ('space.achieved', 'member.role_changed', 'member.removed') then
    return new;
  end if;

  select s.name into v_space_name from public.spaces as s where s.id = new.space_id;

  if new.action = 'space.achieved' then
    insert into private.email_outbox (
      audit_event_id, user_id, space_id, event_type, recipient, payload
    )
    select
      new.id,
      sm.user_id,
      new.space_id,
      new.action,
      u.email::extensions.citext,
      pg_catalog.jsonb_build_object('spaceName', v_space_name, 'spaceId', new.space_id)
    from public.space_members as sm
    join auth.users as u on u.id = sm.user_id
    join public.notification_preferences as preferences on preferences.user_id = sm.user_id
    where sm.space_id = new.space_id
      and sm.removed_at is null
      and u.email is not null
      and preferences.email_goal_achieved;
  else
    v_user_id := (new.after_data ->> 'user_id')::uuid;
    insert into private.email_outbox (
      audit_event_id, user_id, space_id, event_type, recipient, payload
    )
    select
      new.id,
      v_user_id,
      new.space_id,
      new.action,
      u.email::extensions.citext,
      pg_catalog.jsonb_build_object(
        'spaceName', v_space_name,
        'spaceId', new.space_id,
        'memberName', new.after_data ->> 'display_name_snapshot',
        'role', new.after_data ->> 'role'
      )
    from auth.users as u
    join public.notification_preferences as preferences on preferences.user_id = u.id
    where u.id = v_user_id
      and u.email is not null
      and (
        (new.action = 'member.role_changed' and preferences.email_role_changes)
        or (new.action = 'member.removed' and preferences.email_removals)
      );
  end if;

  return new;
end;
$$;

create trigger enqueue_audit_transactional_emails
after insert on public.audit_events
for each row execute function private.enqueue_audit_transactional_emails();

create function private.list_pending_transactional_emails(p_space_id uuid)
returns table (outbox_id bigint)
language sql
security definer
set search_path = ''
as $$
  select o.id
  from private.email_outbox as o
  where o.space_id = p_space_id
    and o.invitation_id is null
    and o.status in ('queued', 'failed')
    and private.is_space_owner(p_space_id)
  order by o.created_at
  limit 50
$$;

create function public.list_pending_transactional_emails(p_space_id uuid)
returns table (outbox_id bigint)
language sql
security invoker
set search_path = ''
as $$ select * from private.list_pending_transactional_emails(p_space_id) $$;

create function private.prepare_transactional_email(p_outbox_id bigint)
returns table (
  outbox_id bigint,
  recipient text,
  event_type text,
  payload jsonb,
  attempt integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_delivery private.email_outbox%rowtype;
begin
  select * into v_delivery from private.email_outbox where id = p_outbox_id for update;
  if not found or v_delivery.invitation_id is not null or not private.is_space_owner(v_delivery.space_id) then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN';
  end if;
  if v_delivery.status = 'sent' then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  update private.email_outbox
  set status = 'queued', attempts = attempts + 1, last_error = null
  where id = p_outbox_id;

  return query select v_delivery.id, v_delivery.recipient::text, v_delivery.event_type,
    v_delivery.payload, v_delivery.attempts + 1;
end;
$$;

create function public.prepare_transactional_email(p_outbox_id bigint)
returns table (outbox_id bigint, recipient text, event_type text, payload jsonb, attempt integer)
language sql
security invoker
set search_path = ''
as $$ select * from private.prepare_transactional_email(p_outbox_id) $$;

create function public.finish_email_delivery(
  p_outbox_id bigint,
  p_success boolean,
  p_provider_message_id text default null,
  p_error text default null
)
returns void
language sql
security invoker
set search_path = ''
as $$ select private.finish_invitation_email(p_outbox_id, p_success, p_provider_message_id, p_error) $$;

revoke all on function public.list_pending_transactional_emails(uuid) from public, anon;
revoke all on function public.prepare_transactional_email(bigint) from public, anon;
revoke all on function public.finish_email_delivery(bigint, boolean, text, text) from public, anon, authenticated;
grant execute on function public.list_pending_transactional_emails(uuid) to authenticated, service_role;
grant execute on function public.prepare_transactional_email(bigint) to authenticated, service_role;
grant execute on function public.finish_email_delivery(bigint, boolean, text, text) to service_role;

revoke all on function private.enqueue_audit_transactional_emails() from public, anon, authenticated, service_role;
revoke all on function private.list_pending_transactional_emails(uuid) from public, anon, authenticated, service_role;
revoke all on function private.prepare_transactional_email(bigint) from public, anon, authenticated, service_role;
grant execute on function private.list_pending_transactional_emails(uuid) to authenticated, service_role;
grant execute on function private.prepare_transactional_email(bigint) to authenticated, service_role;
