create table private.email_outbox (
  id bigint generated always as identity primary key,
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  event_type text not null,
  recipient extensions.citext not null,
  status text not null default 'queued',
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  constraint email_outbox_event_type_check
    check (event_type in ('invitation.created', 'invitation.resent')),
  constraint email_outbox_status_check
    check (status in ('queued', 'sent', 'failed')),
  constraint email_outbox_attempts_check check (attempts >= 0),
  constraint email_outbox_delivery_state_check check (
    (status = 'sent' and sent_at is not null)
    or (status <> 'sent' and sent_at is null)
  )
);

alter table private.email_outbox enable row level security;

create index email_outbox_status_created_idx
on private.email_outbox (status, created_at);

create index email_outbox_invitation_idx
on private.email_outbox (invitation_id, created_at desc);

comment on table private.email_outbox is
  'Metadados de entrega de e-mail. Tokens de convite nunca sao persistidos aqui.';

create or replace function private.guard_invitation_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current_email extensions.citext;
  v_space_status public.space_status;
  v_token_rotation_allowed boolean :=
    coalesce(pg_catalog.current_setting('fluxivo.invitation_token_rotation', true), '') = 'on';
begin
  select s.status into v_space_status
  from public.spaces as s
  where s.id = new.space_id
  for update;

  if v_space_status in ('finalized', 'archived') then
    raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
  end if;

  new.email := pg_catalog.lower(pg_catalog.btrim(new.email::text))::extensions.citext;

  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id
      or new.space_id is distinct from old.space_id
      or new.email is distinct from old.email
      or new.role is distinct from old.role
      or (new.token_hash is distinct from old.token_hash and not v_token_rotation_allowed)
      or new.invited_by is distinct from old.invited_by
      or new.created_at is distinct from old.created_at then
      raise exception using errcode = 'P0001', message = 'INVITATION_IMMUTABLE_FIELD';
    end if;

    if new.accepted_at is distinct from old.accepted_at then
      if old.accepted_at is not null then
        raise exception using errcode = 'P0001', message = 'CONFLICT';
      end if;

      if old.revoked_at is not null then
        raise exception using errcode = 'P0001', message = 'INVITATION_REVOKED';
      end if;

      if old.expires_at <= pg_catalog.now() then
        raise exception using errcode = 'P0001', message = 'INVITATION_EXPIRED';
      end if;

      select private.current_user_email() into v_current_email;

      if v_current_email is null or v_current_email <> old.email then
        raise exception using errcode = 'P0001', message = 'INVITATION_EMAIL_MISMATCH';
      end if;

      if new.expires_at is distinct from old.expires_at
        or new.revoked_at is distinct from old.revoked_at
        or new.last_sent_at is distinct from old.last_sent_at
        or new.token_hash is distinct from old.token_hash then
        raise exception using errcode = 'P0001', message = 'INVITATION_ACCEPTANCE_ONLY';
      end if;

      new.accepted_at := pg_catalog.now();
    end if;
  end if;

  return new;
end;
$$;

create function private.create_invitation(
  p_space_id uuid,
  p_email text,
  p_role public.member_role
)
returns table (invitation_id uuid, token text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_email extensions.citext;
  v_token text;
  v_invitation_id uuid;
begin
  if v_user_id is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;

  if not private.is_space_owner(p_space_id) then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN';
  end if;

  if not private.space_is_writable(p_space_id) then
    raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
  end if;

  v_email := pg_catalog.lower(pg_catalog.btrim(p_email))::extensions.citext;

  if v_email is null
    or v_email::text !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    or p_role not in ('collaborator', 'viewer') then
    raise exception using errcode = 'P0001', message = 'VALIDATION_ERROR';
  end if;

  if v_email = private.current_user_email() then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  if exists (
    select 1
    from auth.users as u
    join public.space_members as sm on sm.user_id = u.id
    where sm.space_id = p_space_id
      and sm.removed_at is null
      and pg_catalog.lower(u.email::text) = v_email::text
  ) then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  update public.invitations
  set revoked_at = pg_catalog.now()
  where space_id = p_space_id
    and email = v_email
    and accepted_at is null
    and revoked_at is null;

  v_token := pg_catalog.encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.invitations (
    space_id, email, role, token_hash, expires_at, invited_by
  ) values (
    p_space_id,
    v_email,
    p_role,
    pg_catalog.encode(extensions.digest(v_token, 'sha256'), 'hex'),
    pg_catalog.now() + interval '7 days',
    v_user_id
  )
  returning id into v_invitation_id;

  insert into private.email_outbox (invitation_id, event_type, recipient)
  values (v_invitation_id, 'invitation.created', v_email);

  return query select v_invitation_id, v_token;
end;
$$;

create function public.create_invitation(
  p_space_id uuid,
  p_email text,
  p_role public.member_role
)
returns table (invitation_id uuid, token text)
language sql
security invoker
set search_path = ''
as $$
  select * from private.create_invitation(p_space_id, p_email, p_role)
$$;

create function private.resend_invitation(p_invitation_id uuid)
returns table (invitation_id uuid, token text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.invitations%rowtype;
  v_token text;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;

  select i.* into v_invitation
  from public.invitations as i
  where i.id = p_invitation_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  if not private.is_space_owner(v_invitation.space_id) then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN';
  end if;

  if not private.space_is_writable(v_invitation.space_id) then
    raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
  end if;

  if v_invitation.accepted_at is not null then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  if v_invitation.revoked_at is not null then
    raise exception using errcode = 'P0001', message = 'INVITATION_REVOKED';
  end if;

  v_token := pg_catalog.encode(extensions.gen_random_bytes(32), 'hex');
  perform pg_catalog.set_config('fluxivo.invitation_token_rotation', 'on', true);

  update public.invitations
  set token_hash = pg_catalog.encode(extensions.digest(v_token, 'sha256'), 'hex'),
      expires_at = pg_catalog.now() + interval '7 days',
      last_sent_at = pg_catalog.now()
  where id = v_invitation.id;

  insert into private.email_outbox (invitation_id, event_type, recipient)
  values (v_invitation.id, 'invitation.resent', v_invitation.email);

  return query select v_invitation.id, v_token;
end;
$$;

create function public.resend_invitation(p_invitation_id uuid)
returns table (invitation_id uuid, token text)
language sql
security invoker
set search_path = ''
as $$
  select * from private.resend_invitation(p_invitation_id)
$$;

create function private.revoke_invitation(p_invitation_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.invitations%rowtype;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;

  select i.* into v_invitation
  from public.invitations as i
  where i.id = p_invitation_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  if not private.is_space_owner(v_invitation.space_id) then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN';
  end if;

  if not private.space_is_writable(v_invitation.space_id) then
    raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
  end if;

  if v_invitation.accepted_at is not null then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  update public.invitations
  set revoked_at = coalesce(revoked_at, pg_catalog.now())
  where id = v_invitation.id;

  return v_invitation.id;
end;
$$;

create function public.revoke_invitation(p_invitation_id uuid)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.revoke_invitation(p_invitation_id)
$$;

create function private.update_member_role(
  p_member_id uuid,
  p_role public.member_role
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.space_members%rowtype;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;

  select sm.* into v_member
  from public.space_members as sm
  where sm.id = p_member_id
  for update;

  if not found or v_member.removed_at is not null then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  if not private.is_space_owner(v_member.space_id) then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN';
  end if;

  update public.space_members set role = p_role where id = v_member.id;
  return v_member.id;
end;
$$;

create function public.update_member_role(
  p_member_id uuid,
  p_role public.member_role
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.update_member_role(p_member_id, p_role)
$$;

create function private.remove_member(p_member_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.space_members%rowtype;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;

  select sm.* into v_member
  from public.space_members as sm
  where sm.id = p_member_id
  for update;

  if not found or v_member.removed_at is not null then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  if not private.is_space_owner(v_member.space_id) then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN';
  end if;

  update public.space_members set removed_at = pg_catalog.now() where id = v_member.id;
  return v_member.id;
end;
$$;

create function public.remove_member(p_member_id uuid)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.remove_member(p_member_id)
$$;

create function private.transition_space_status(
  p_space_id uuid,
  p_status public.space_status
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;

  if not private.is_space_owner(p_space_id) then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN';
  end if;

  update public.spaces set status = p_status where id = p_space_id;

  if not found then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  return p_space_id;
end;
$$;

create function public.transition_space_status(
  p_space_id uuid,
  p_status public.space_status
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.transition_space_status(p_space_id, p_status)
$$;

create function private.get_invitation_preview(p_token text)
returns table (
  space_name text,
  inviter_name text,
  role public.member_role,
  expires_at timestamptz,
  state text,
  recipient_hint text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    s.name,
    p.full_name,
    i.role,
    i.expires_at,
    case
      when i.accepted_at is not null then 'accepted'
      when i.revoked_at is not null then 'revoked'
      when i.expires_at <= pg_catalog.now() then 'expired'
      else 'pending'
    end,
    pg_catalog.left(i.email::text, 2) || '***@' || pg_catalog.split_part(i.email::text, '@', 2)
  from public.invitations as i
  join public.spaces as s on s.id = i.space_id
  join public.profiles as p on p.id = i.invited_by
  where i.token_hash = pg_catalog.encode(extensions.digest(p_token, 'sha256'), 'hex')
  limit 1
$$;

create function public.get_invitation_preview(p_token text)
returns table (
  space_name text,
  inviter_name text,
  role public.member_role,
  expires_at timestamptz,
  state text,
  recipient_hint text
)
language sql
security invoker
set search_path = ''
as $$
  select * from private.get_invitation_preview(p_token)
$$;

create function private.list_my_pending_invitations()
returns table (
  invitation_id uuid,
  space_id uuid,
  space_name text,
  inviter_name text,
  role public.member_role,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.space_id, s.name, p.full_name, i.role, i.expires_at
  from public.invitations as i
  join public.spaces as s on s.id = i.space_id
  join public.profiles as p on p.id = i.invited_by
  where i.email = private.current_user_email()
    and i.accepted_at is null
    and i.revoked_at is null
    and i.expires_at > pg_catalog.now()
  order by i.expires_at
$$;

create function public.list_my_pending_invitations()
returns table (
  invitation_id uuid,
  space_id uuid,
  space_name text,
  inviter_name text,
  role public.member_role,
  expires_at timestamptz
)
language sql
security invoker
set search_path = ''
as $$
  select * from private.list_my_pending_invitations()
$$;

revoke all on table private.email_outbox from public, anon, authenticated;

-- O schema nao e exposto pelo PostgREST. O uso permite somente a chamada da
-- funcao de previa explicitamente concedida abaixo; todo o restante segue revogado.
grant usage on schema private to anon;

revoke all on function private.create_invitation(uuid, text, public.member_role) from public;
revoke all on function private.resend_invitation(uuid) from public;
revoke all on function private.revoke_invitation(uuid) from public;
revoke all on function private.update_member_role(uuid, public.member_role) from public;
revoke all on function private.remove_member(uuid) from public;
revoke all on function private.transition_space_status(uuid, public.space_status) from public;
revoke all on function private.get_invitation_preview(text) from public;
revoke all on function private.list_my_pending_invitations() from public;

revoke all on function public.create_invitation(uuid, text, public.member_role) from public, anon;
revoke all on function public.resend_invitation(uuid) from public, anon;
revoke all on function public.revoke_invitation(uuid) from public, anon;
revoke all on function public.update_member_role(uuid, public.member_role) from public, anon;
revoke all on function public.remove_member(uuid) from public, anon;
revoke all on function public.transition_space_status(uuid, public.space_status) from public, anon;
revoke all on function public.list_my_pending_invitations() from public, anon;
revoke all on function public.get_invitation_preview(text) from public;

grant execute on function private.create_invitation(uuid, text, public.member_role) to authenticated;
grant execute on function private.resend_invitation(uuid) to authenticated;
grant execute on function private.revoke_invitation(uuid) to authenticated;
grant execute on function private.update_member_role(uuid, public.member_role) to authenticated;
grant execute on function private.remove_member(uuid) to authenticated;
grant execute on function private.transition_space_status(uuid, public.space_status) to authenticated;
grant execute on function private.get_invitation_preview(text) to anon, authenticated;
grant execute on function private.list_my_pending_invitations() to authenticated;

grant execute on function public.create_invitation(uuid, text, public.member_role) to authenticated;
grant execute on function public.resend_invitation(uuid) to authenticated;
grant execute on function public.revoke_invitation(uuid) to authenticated;
grant execute on function public.update_member_role(uuid, public.member_role) to authenticated;
grant execute on function public.remove_member(uuid) to authenticated;
grant execute on function public.transition_space_status(uuid, public.space_status) to authenticated;
grant execute on function public.list_my_pending_invitations() to authenticated;
grant execute on function public.get_invitation_preview(text) to anon, authenticated;
