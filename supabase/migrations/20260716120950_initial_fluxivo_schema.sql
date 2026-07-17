-- Fluxivo initial application baseline.
-- This migration is intentionally self-contained and does not reuse the legacy schema.

create extension if not exists citext with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;

revoke all on schema private from public, anon, authenticated, service_role;

alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated, service_role;
alter default privileges in schema private revoke execute on functions from public, anon, authenticated, service_role;

create type public.space_status as enum (
  'planning',
  'active',
  'achieved',
  'finalized',
  'archived'
);

create type public.member_role as enum (
  'owner',
  'collaborator',
  'viewer'
);

create type public.transaction_type as enum (
  'income',
  'expense'
);

create type public.transaction_status as enum (
  'planned',
  'pending',
  'confirmed',
  'cancelled'
);

create type public.notification_type as enum (
  'invitation',
  'transaction',
  'budget',
  'deadline',
  'status',
  'system'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  full_name text not null,
  avatar_path text,
  timezone text not null default 'America/Sao_Paulo',
  locale text not null default 'pt-BR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_length_check
    check (char_length(btrim(full_name)) between 2 and 120),
  constraint profiles_avatar_path_scope_check
    check (avatar_path is null or starts_with(avatar_path, id::text || '/')),
  constraint profiles_timezone_not_blank_check
    check (btrim(timezone) <> ''),
  constraint profiles_locale_not_blank_check
    check (btrim(locale) <> '')
);

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  icon text,
  image_path text,
  target_amount_cents bigint not null,
  currency character(3) not null,
  target_date date,
  status public.space_status not null default 'planning',
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  finalized_at timestamptz,
  constraint spaces_name_length_check
    check (char_length(btrim(name)) between 2 and 100),
  constraint spaces_description_length_check
    check (description is null or char_length(description) <= 1000),
  constraint spaces_target_amount_positive_check
    check (target_amount_cents > 0),
  constraint spaces_currency_iso_shape_check
    check (currency::text ~ '^[A-Z]{3}$'),
  constraint spaces_image_path_scope_check
    check (image_path is null or starts_with(image_path, id::text || '/')),
  constraint spaces_archived_timestamp_check
    check (status <> 'archived' or archived_at is not null),
  constraint spaces_finalized_timestamp_check
    check (status <> 'finalized' or finalized_at is not null)
);

create table public.space_members (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete restrict,
  user_id uuid not null references public.profiles (id) on delete restrict,
  display_name_snapshot text not null,
  role public.member_role not null,
  expected_contribution_cents bigint,
  joined_at timestamptz not null default now(),
  removed_at timestamptz,
  constraint space_members_space_user_key unique (space_id, user_id),
  constraint space_members_id_space_key unique (id, space_id),
  constraint space_members_display_name_snapshot_length_check
    check (char_length(btrim(display_name_snapshot)) between 2 and 120),
  constraint space_members_expected_contribution_positive_check
    check (expected_contribution_cents is null or expected_contribution_cents > 0)
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete restrict,
  email extensions.citext not null,
  role public.member_role not null,
  token_hash text not null unique,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  revoked_at timestamptz,
  invited_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  last_sent_at timestamptz not null default now(),
  constraint invitations_email_not_blank_check
    check (btrim(email::text) <> ''),
  constraint invitations_role_check
    check (role <> 'owner'),
  constraint invitations_token_hash_not_blank_check
    check (btrim(token_hash) <> ''),
  constraint invitations_expiration_check
    check (expires_at > created_at),
  constraint invitations_terminal_state_check
    check (not (accepted_at is not null and revoked_at is not null))
);

create table public.budget_items (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete restrict,
  name text not null,
  planned_amount_cents bigint not null,
  target_date date,
  sort_order integer not null default 0,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint budget_items_id_space_key unique (id, space_id),
  constraint budget_items_name_not_blank_check
    check (btrim(name) <> ''),
  constraint budget_items_planned_amount_positive_check
    check (planned_amount_cents > 0),
  constraint budget_items_sort_order_nonnegative_check
    check (sort_order >= 0)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete restrict,
  type public.transaction_type not null,
  status public.transaction_status not null,
  amount_cents bigint not null,
  description text not null,
  payment_method text not null,
  planned_date date,
  confirmed_date date,
  budget_item_id uuid,
  contributor_member_id uuid,
  external_contributor_name text,
  paid_by_member_id uuid,
  created_by uuid not null references public.profiles (id) on delete restrict,
  cancelled_at timestamptz,
  cancellation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transactions_id_space_key unique (id, space_id),
  constraint transactions_budget_item_space_fkey
    foreign key (budget_item_id, space_id)
    references public.budget_items (id, space_id) on delete restrict,
  constraint transactions_contributor_member_space_fkey
    foreign key (contributor_member_id, space_id)
    references public.space_members (id, space_id) on delete restrict,
  constraint transactions_paid_by_member_space_fkey
    foreign key (paid_by_member_id, space_id)
    references public.space_members (id, space_id) on delete restrict,
  constraint transactions_amount_positive_check
    check (amount_cents > 0),
  constraint transactions_description_not_blank_check
    check (btrim(description) <> ''),
  constraint transactions_payment_method_check
    check (payment_method in ('pix', 'bank_transfer', 'cash', 'card', 'boleto', 'other')),
  constraint transactions_external_contributor_not_blank_check
    check (external_contributor_name is null or btrim(external_contributor_name) <> ''),
  constraint transactions_income_shape_check
    check (
      type <> 'income'
      or (
        budget_item_id is null
        and paid_by_member_id is null
        and ((contributor_member_id is not null)::integer + (external_contributor_name is not null)::integer = 1)
      )
    ),
  constraint transactions_expense_shape_check
    check (
      type <> 'expense'
      or (
        budget_item_id is not null
        and contributor_member_id is null
        and external_contributor_name is null
      )
    ),
  constraint transactions_confirmed_date_check
    check (
      (status = 'confirmed' and confirmed_date is not null)
      or (status in ('planned', 'pending') and confirmed_date is null)
      or status = 'cancelled'
    ),
  constraint transactions_cancellation_check
    check (
      (
        status = 'cancelled'
        and cancelled_at is not null
        and cancellation_reason is not null
        and btrim(cancellation_reason) <> ''
      )
      or (
        status <> 'cancelled'
        and cancelled_at is null
        and cancellation_reason is null
      )
    )
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete restrict,
  transaction_id uuid not null,
  storage_path text not null unique,
  file_name text not null,
  content_type text not null,
  size_bytes bigint not null,
  uploaded_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  removed_at timestamptz,
  constraint attachments_transaction_space_fkey
    foreign key (transaction_id, space_id)
    references public.transactions (id, space_id) on delete restrict,
  constraint attachments_storage_path_scope_check
    check (
      starts_with(storage_path, space_id::text || '/' || transaction_id::text || '/')
      and storage_path !~ '(^|/)\.\.?(/|$)'
    ),
  constraint attachments_file_name_not_blank_check
    check (btrim(file_name) <> ''),
  constraint attachments_content_type_check
    check (content_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  constraint attachments_file_extension_check
    check (
      (content_type = 'image/jpeg' and lower(file_name) ~ '\.jpe?g$')
      or (content_type = 'image/png' and lower(file_name) ~ '\.png$')
      or (content_type = 'image/webp' and lower(file_name) ~ '\.webp$')
      or (content_type = 'application/pdf' and lower(file_name) ~ '\.pdf$')
    ),
  constraint attachments_storage_path_extension_check
    check (lower(storage_path) ~ '\.(jpe?g|png|webp|pdf)$'),
  constraint attachments_size_check
    check (size_bytes between 1 and 10485760)
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  space_id uuid not null references public.spaces (id) on delete restrict,
  actor_id uuid references public.profiles (id) on delete restrict,
  entity_type text not null,
  entity_id text not null,
  action text not null,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now(),
  constraint audit_events_entity_type_not_blank_check
    check (btrim(entity_type) <> ''),
  constraint audit_events_entity_id_not_blank_check
    check (btrim(entity_id) <> ''),
  constraint audit_events_action_not_blank_check
    check (btrim(action) <> '')
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  space_id uuid references public.spaces (id) on delete restrict,
  type public.notification_type not null,
  title text not null,
  body text not null,
  action_url text,
  read_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_title_not_blank_check
    check (btrim(title) <> ''),
  constraint notifications_body_not_blank_check
    check (btrim(body) <> ''),
  constraint notifications_action_url_not_blank_check
    check (action_url is null or btrim(action_url) <> '')
);

create table public.notification_preferences (
  user_id uuid primary key references public.profiles (id) on delete restrict,
  email_invitations boolean not null default true,
  email_role_changes boolean not null default true,
  email_removals boolean not null default true,
  email_goal_achieved boolean not null default true,
  email_transactions boolean not null default false,
  email_deadlines boolean not null default true,
  email_weekly_summary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notification_preferences_transactional_invitations_check check (email_invitations),
  constraint notification_preferences_transactional_role_changes_check check (email_role_changes),
  constraint notification_preferences_transactional_removals_check check (email_removals),
  constraint notification_preferences_transactional_goal_achieved_check check (email_goal_achieved)
);

create index spaces_created_by_idx on public.spaces (created_by);
create index spaces_status_updated_at_idx on public.spaces (status, updated_at desc);
create index spaces_active_target_date_idx on public.spaces (target_date)
  where status in ('planning', 'active', 'achieved') and target_date is not null;

create index space_members_user_active_idx on public.space_members (user_id, space_id)
  where removed_at is null;
create index space_members_user_id_idx on public.space_members (user_id);
create index space_members_space_role_active_idx on public.space_members (space_id, role)
  where removed_at is null;

create index invitations_space_created_idx on public.invitations (space_id, created_at desc);
create index invitations_email_pending_idx on public.invitations (email, expires_at)
  where accepted_at is null and revoked_at is null;
create index invitations_email_idx on public.invitations (email);
create index invitations_space_email_pending_idx on public.invitations (space_id, email)
  where accepted_at is null and revoked_at is null;
create index invitations_invited_by_idx on public.invitations (invited_by);

create index budget_items_space_active_sort_idx on public.budget_items (space_id, sort_order, created_at)
  where archived_at is null;
create index budget_items_space_id_idx on public.budget_items (space_id);
create index budget_items_created_by_idx on public.budget_items (created_by);

create index transactions_space_status_created_idx on public.transactions (space_id, status, created_at desc);
create index transactions_space_type_confirmed_date_idx on public.transactions (space_id, type, confirmed_date)
  where status = 'confirmed';
create index transactions_created_by_idx on public.transactions (created_by);
create index transactions_budget_item_idx on public.transactions (budget_item_id)
  where budget_item_id is not null;
create index transactions_budget_item_space_idx on public.transactions (budget_item_id, space_id);
create index transactions_contributor_member_idx on public.transactions (contributor_member_id)
  where contributor_member_id is not null;
create index transactions_contributor_member_space_idx on public.transactions (contributor_member_id, space_id);
create index transactions_paid_by_member_idx on public.transactions (paid_by_member_id)
  where paid_by_member_id is not null;
create index transactions_paid_by_member_space_idx on public.transactions (paid_by_member_id, space_id);

create index attachments_transaction_active_idx on public.attachments (transaction_id, created_at)
  where removed_at is null;
create index attachments_transaction_space_idx on public.attachments (transaction_id, space_id);
create index attachments_space_active_idx on public.attachments (space_id, created_at desc)
  where removed_at is null;
create index attachments_space_id_idx on public.attachments (space_id);
create index attachments_uploaded_by_idx on public.attachments (uploaded_by);

create index audit_events_space_created_idx on public.audit_events (space_id, created_at desc, id desc);
create index audit_events_actor_idx on public.audit_events (actor_id)
  where actor_id is not null;

create index notifications_user_unread_idx on public.notifications (user_id, created_at desc)
  where read_at is null;
create index notifications_user_id_idx on public.notifications (user_id);
create index notifications_space_idx on public.notifications (space_id, created_at desc)
  where space_id is not null;

create function private.path_uuid(p_path text, p_position integer)
returns uuid
language plpgsql
immutable
security invoker
set search_path = ''
as $$
declare
  v_segment text;
begin
  if p_path is null or p_position < 1 then
    return null;
  end if;

  v_segment := pg_catalog.split_part(p_path, '/', p_position);

  if v_segment ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return v_segment::uuid;
  end if;

  return null;
end;
$$;

create function private.current_user_email()
returns extensions.citext
language sql
stable
security definer
set search_path = ''
as $$
  select pg_catalog.lower(u.email)::extensions.citext
  from auth.users as u
  where (select auth.uid()) is not null
    and u.id = (select auth.uid())
$$;

create function private.is_active_space_member(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and p_space_id is not null
    and exists (
      select 1
      from public.space_members as sm
      where sm.space_id = p_space_id
        and sm.user_id = (select auth.uid())
        and sm.removed_at is null
    )
$$;

create function private.is_space_owner(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and p_space_id is not null
    and exists (
      select 1
      from public.space_members as sm
      where sm.space_id = p_space_id
        and sm.user_id = (select auth.uid())
        and sm.role = 'owner'
        and sm.removed_at is null
    )
$$;

create function private.space_is_writable(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and p_space_id is not null
    and exists (
      select 1
      from public.spaces as s
      where s.id = p_space_id
        and s.status not in ('finalized', 'archived')
    )
$$;

create function private.can_write_transactions(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and p_space_id is not null
    and exists (
      select 1
      from public.space_members as sm
      where sm.space_id = p_space_id
        and sm.user_id = (select auth.uid())
        and sm.role in ('owner', 'collaborator')
        and sm.removed_at is null
    )
$$;

create function private.can_edit_transaction(p_transaction_id uuid, p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and p_transaction_id is not null
    and p_space_id is not null
    and exists (
      select 1
      from public.transactions as t
      join public.space_members as sm
        on sm.space_id = t.space_id
       and sm.user_id = (select auth.uid())
       and sm.removed_at is null
      join public.spaces as s on s.id = t.space_id
      where t.id = p_transaction_id
        and t.space_id = p_space_id
        and s.status not in ('finalized', 'archived')
        and (sm.role = 'owner' or t.created_by = (select auth.uid()))
    )
$$;

create function private.can_delete_receipt(p_storage_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and private.can_edit_transaction(
      private.path_uuid(p_storage_path, 2),
      private.path_uuid(p_storage_path, 1)
    )
    and not exists (
      select 1
      from public.attachments as a
      where a.storage_path = p_storage_path
        and a.removed_at is null
    )
$$;

create function private.can_read_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and p_profile_id is not null
    and (
      p_profile_id = (select auth.uid())
      or exists (
        select 1
        from public.space_members as mine
        join public.space_members as theirs
          on theirs.space_id = mine.space_id
         and theirs.user_id = p_profile_id
         and theirs.removed_at is null
        where mine.user_id = (select auth.uid())
          and mine.removed_at is null
      )
    )
$$;

create function private.shared_profiles_for_current_user()
returns table (
  id uuid,
  full_name text,
  avatar_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct p.id, p.full_name, p.avatar_path
  from public.profiles as p
  where (select auth.uid()) is not null
    and (
      p.id = (select auth.uid())
      or exists (
        select 1
        from public.space_members as mine
        join public.space_members as theirs
          on theirs.space_id = mine.space_id
         and theirs.user_id = p.id
         and theirs.removed_at is null
        where mine.user_id = (select auth.uid())
          and mine.removed_at is null
      )
    )
$$;

create view public.shared_profiles
with (security_invoker = true)
as
select id, full_name, avatar_path
from private.shared_profiles_for_current_user();

create function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create function private.guard_profile_write()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.full_name := pg_catalog.regexp_replace(pg_catalog.btrim(new.full_name), '\s+', ' ', 'g');
  new.timezone := pg_catalog.btrim(new.timezone);
  new.locale := pg_catalog.btrim(new.locale);

  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id or new.created_at is distinct from old.created_at then
      raise exception using errcode = 'P0001', message = 'PROFILE_IMMUTABLE_FIELD';
    end if;
  end if;

  return new;
end;
$$;

create function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
begin
  v_full_name := coalesce(
    nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(pg_catalog.split_part(coalesce(new.email, ''), '@', 1), ''),
    'Usuário Fluxivo'
  );

  v_full_name := pg_catalog.regexp_replace(v_full_name, '\s+', ' ', 'g');

  if pg_catalog.char_length(v_full_name) < 2 then
    v_full_name := 'Usuário Fluxivo';
  end if;

  insert into public.profiles (id, full_name)
  values (new.id, pg_catalog.left(v_full_name, 120));

  insert into public.notification_preferences (user_id)
  values (new.id);

  return new;
end;
$$;

create trigger guard_profiles_write
before insert or update on public.profiles
for each row execute function private.guard_profile_write();

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

create trigger fluxivo_on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_auth_user();

create function private.guard_space_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_confirmed_income bigint;
begin
  if new.id is distinct from old.id
    or new.created_by is distinct from old.created_by
    or new.created_at is distinct from old.created_at then
    raise exception using errcode = 'P0001', message = 'SPACE_IMMUTABLE_FIELD';
  end if;

  if old.status in ('finalized', 'archived') then
    if new.status <> 'active' then
      raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
    end if;

    if new.name is distinct from old.name
      or new.description is distinct from old.description
      or new.icon is distinct from old.icon
      or new.image_path is distinct from old.image_path
      or new.target_amount_cents is distinct from old.target_amount_cents
      or new.currency is distinct from old.currency
      or new.target_date is distinct from old.target_date then
      raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
    end if;
  end if;

  if new.currency is distinct from old.currency
    and exists (select 1 from public.transactions as t where t.space_id = old.id) then
    raise exception using errcode = 'P0001', message = 'CURRENCY_LOCKED';
  end if;

  if new.status is distinct from old.status then
    if not (
      (old.status = 'planning' and new.status in ('active', 'archived'))
      or (old.status = 'active' and new.status in ('achieved', 'finalized', 'archived'))
      or (old.status = 'achieved' and new.status in ('active', 'finalized', 'archived'))
      or (old.status in ('finalized', 'archived') and new.status = 'active')
    ) then
      raise exception using errcode = 'P0001', message = 'INVALID_STATUS_TRANSITION';
    end if;

    if new.status = 'achieved' then
      select coalesce(pg_catalog.sum(t.amount_cents), 0)::bigint
      into v_confirmed_income
      from public.transactions as t
      where t.space_id = new.id
        and t.type = 'income'
        and t.status = 'confirmed';

      if v_confirmed_income < new.target_amount_cents then
        raise exception using errcode = 'P0001', message = 'INVALID_STATUS_TRANSITION';
      end if;
    elsif old.status = 'achieved' and new.status = 'active' then
      select coalesce(pg_catalog.sum(t.amount_cents), 0)::bigint
      into v_confirmed_income
      from public.transactions as t
      where t.space_id = new.id
        and t.type = 'income'
        and t.status = 'confirmed';

      if v_confirmed_income >= new.target_amount_cents then
        raise exception using errcode = 'P0001', message = 'INVALID_STATUS_TRANSITION';
      end if;
    end if;
  end if;

  new.name := pg_catalog.btrim(new.name);
  new.currency := pg_catalog.upper(new.currency::text)::character(3);

  if new.status = 'archived' and old.status <> 'archived' then
    new.archived_at := pg_catalog.now();
    new.finalized_at := null;
  elsif new.status = 'finalized' and old.status <> 'finalized' then
    new.finalized_at := pg_catalog.now();
    new.archived_at := null;
  elsif new.status = 'active' and old.status in ('finalized', 'archived') then
    new.archived_at := null;
    new.finalized_at := null;
  end if;

  return new;
end;
$$;

create trigger guard_spaces_update
before update on public.spaces
for each row execute function private.guard_space_update();

create trigger set_spaces_updated_at
before update on public.spaces
for each row execute function private.set_updated_at();

create function private.guard_space_member_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_other_owner_count integer;
  v_space_status public.space_status;
begin
  if tg_op = 'DELETE' then
    raise exception using errcode = 'P0001', message = 'MEMBERSHIP_DELETE_FORBIDDEN';
  end if;

  select s.status into v_space_status
  from public.spaces as s
  where s.id = new.space_id
  for update;

  if v_space_status in ('finalized', 'archived') then
    raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
  end if;

  if tg_op = 'INSERT' then
    select p.full_name into new.display_name_snapshot
    from public.profiles as p
    where p.id = new.user_id;
  end if;

  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id
      or new.space_id is distinct from old.space_id
      or new.user_id is distinct from old.user_id
      or new.display_name_snapshot is distinct from old.display_name_snapshot
      or new.joined_at is distinct from old.joined_at then
      raise exception using errcode = 'P0001', message = 'MEMBERSHIP_IMMUTABLE_FIELD';
    end if;

    if old.role = 'owner'
      and old.removed_at is null
      and (new.role <> 'owner' or new.removed_at is not null) then
      select pg_catalog.count(*)::integer
      into v_other_owner_count
      from public.space_members as sm
      where sm.space_id = old.space_id
        and sm.id <> old.id
        and sm.role = 'owner'
        and sm.removed_at is null;

      if v_other_owner_count = 0 then
        raise exception using errcode = 'P0001', message = 'LAST_OWNER';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger guard_space_members_write
before insert or update or delete on public.space_members
for each row execute function private.guard_space_member_write();

create function private.guard_invitation_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current_email extensions.citext;
  v_space_status public.space_status;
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
      or new.token_hash is distinct from old.token_hash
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
        or new.last_sent_at is distinct from old.last_sent_at then
        raise exception using errcode = 'P0001', message = 'INVITATION_ACCEPTANCE_ONLY';
      end if;

      new.accepted_at := pg_catalog.now();
    end if;
  end if;

  return new;
end;
$$;

create trigger guard_invitations_write
before insert or update on public.invitations
for each row execute function private.guard_invitation_write();

create function private.guard_budget_item_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.space_status;
begin
  select s.status into v_status
  from public.spaces as s
  where s.id = new.space_id
  for update;

  if v_status in ('finalized', 'archived') then
    raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
  end if;

  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id
      or new.space_id is distinct from old.space_id
      or new.created_by is distinct from old.created_by
      or new.created_at is distinct from old.created_at then
      raise exception using errcode = 'P0001', message = 'BUDGET_ITEM_IMMUTABLE_FIELD';
    end if;
  end if;

  new.name := pg_catalog.btrim(new.name);
  return new;
end;
$$;

create trigger guard_budget_items_write
before insert or update on public.budget_items
for each row execute function private.guard_budget_item_write();

create trigger set_budget_items_updated_at
before update on public.budget_items
for each row execute function private.set_updated_at();

create function private.guard_transaction_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space_status public.space_status;
  v_actor_id uuid;
  v_actor_is_owner boolean;
begin
  if tg_op = 'DELETE' then
    raise exception using errcode = 'P0001', message = 'TRANSACTION_DELETE_FORBIDDEN';
  end if;

  select s.status into v_space_status
  from public.spaces as s
  where s.id = new.space_id
  for update;

  if v_space_status in ('finalized', 'archived') then
    raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
  end if;

  if v_space_status = 'planning' and new.status <> 'planned' then
    raise exception using errcode = 'P0001', message = 'PLANNING_REQUIRES_PLANNED_TRANSACTION';
  end if;

  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id
      or new.space_id is distinct from old.space_id
      or new.created_by is distinct from old.created_by
      or new.created_at is distinct from old.created_at then
      raise exception using errcode = 'P0001', message = 'TRANSACTION_IMMUTABLE_FIELD';
    end if;

    if old.status = 'cancelled' then
      raise exception using errcode = 'P0001', message = 'CANCELLED_TRANSACTION_READ_ONLY';
    end if;

    if not (
      old.status = new.status
      or (old.status = 'planned' and new.status in ('pending', 'confirmed', 'cancelled'))
      or (old.status = 'pending' and new.status in ('planned', 'confirmed', 'cancelled'))
      or (old.status = 'confirmed' and new.status = 'cancelled')
    ) then
      raise exception using errcode = 'P0001', message = 'INVALID_TRANSACTION_STATUS_TRANSITION';
    end if;

    if old.status <> 'cancelled' and new.status = 'cancelled'
      and (
        new.type is distinct from old.type
        or new.amount_cents is distinct from old.amount_cents
        or new.description is distinct from old.description
        or new.payment_method is distinct from old.payment_method
        or new.planned_date is distinct from old.planned_date
        or new.confirmed_date is distinct from old.confirmed_date
        or new.budget_item_id is distinct from old.budget_item_id
        or new.contributor_member_id is distinct from old.contributor_member_id
        or new.external_contributor_name is distinct from old.external_contributor_name
        or new.paid_by_member_id is distinct from old.paid_by_member_id
      ) then
      raise exception using errcode = 'P0001', message = 'CANCELLATION_ONLY';
    end if;
  elsif new.status = 'cancelled' then
    raise exception using errcode = 'P0001', message = 'VALIDATION_ERROR';
  end if;

  v_actor_id := (select auth.uid());

  select exists (
    select 1
    from public.space_members as sm
    where sm.space_id = new.space_id
      and sm.user_id = v_actor_id
      and sm.role = 'owner'
      and sm.removed_at is null
  ) into v_actor_is_owner;

  if new.status = 'confirmed'
    and (tg_op = 'INSERT' or old.status <> 'confirmed')
    and not coalesce(v_actor_is_owner, false) then
    raise exception using errcode = 'P0001', message = 'ONLY_OWNER_CAN_CONFIRM';
  end if;

  new.description := pg_catalog.btrim(new.description);
  new.payment_method := pg_catalog.lower(pg_catalog.btrim(new.payment_method));

  if new.external_contributor_name is not null then
    new.external_contributor_name := pg_catalog.btrim(new.external_contributor_name);
  end if;

  if new.status = 'confirmed' then
    new.confirmed_date := coalesce(new.confirmed_date, current_date);
    new.cancelled_at := null;
    new.cancellation_reason := null;
  elsif new.status = 'cancelled' then
    new.cancelled_at := coalesce(new.cancelled_at, pg_catalog.now());
    if new.cancellation_reason is not null then
      new.cancellation_reason := pg_catalog.btrim(new.cancellation_reason);
    end if;
  else
    new.confirmed_date := null;
    new.cancelled_at := null;
    new.cancellation_reason := null;
  end if;

  return new;
end;
$$;

create trigger guard_transactions_write
before insert or update or delete on public.transactions
for each row execute function private.guard_transaction_write();

create trigger set_transactions_updated_at
before update on public.transactions
for each row execute function private.set_updated_at();

create function private.guard_attachment_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.space_status;
begin
  select s.status into v_status
  from public.spaces as s
  where s.id = new.space_id
  for update;

  if v_status in ('finalized', 'archived') then
    raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
  end if;

  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id
      or new.space_id is distinct from old.space_id
      or new.transaction_id is distinct from old.transaction_id
      or new.uploaded_by is distinct from old.uploaded_by
      or new.created_at is distinct from old.created_at then
      raise exception using errcode = 'P0001', message = 'ATTACHMENT_IMMUTABLE_FIELD';
    end if;

    if old.removed_at is not null then
      raise exception using errcode = 'P0001', message = 'ATTACHMENT_REMOVED';
    end if;
  end if;

  new.storage_path := pg_catalog.btrim(new.storage_path);
  new.file_name := pg_catalog.btrim(new.file_name);
  new.content_type := pg_catalog.lower(pg_catalog.btrim(new.content_type));

  if new.removed_at is null
    and not exists (
      select 1
      from storage.objects as o
      where o.bucket_id = 'receipts'
        and o.name = new.storage_path
    ) then
    raise exception using errcode = 'P0001', message = 'ATTACHMENT_INVALID';
  end if;

  return new;
end;
$$;

create trigger guard_attachments_write
before insert or update on public.attachments
for each row execute function private.guard_attachment_write();

create function private.guard_notification_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
    or new.user_id is distinct from old.user_id
    or new.space_id is distinct from old.space_id
    or new.type is distinct from old.type
    or new.title is distinct from old.title
    or new.body is distinct from old.body
    or new.action_url is distinct from old.action_url
    or new.expires_at is distinct from old.expires_at
    or new.created_at is distinct from old.created_at then
    raise exception using errcode = 'P0001', message = 'NOTIFICATION_IMMUTABLE_FIELD';
  end if;

  return new;
end;
$$;

create trigger guard_notifications_update
before update on public.notifications
for each row execute function private.guard_notification_update();

create trigger set_notification_preferences_updated_at
before update on public.notification_preferences
for each row execute function private.set_updated_at();

create function private.guard_audit_event_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception using errcode = 'P0001', message = 'AUDIT_APPEND_ONLY';
end;
$$;

create trigger guard_audit_events_append_only
before update or delete on public.audit_events
for each row execute function private.guard_audit_event_change();

create function private.record_audit_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before jsonb;
  v_after jsonb;
  v_row jsonb;
  v_space_id uuid;
  v_entity_id text;
  v_action text;
begin
  if tg_op = 'INSERT' then
    v_after := pg_catalog.to_jsonb(new);
    v_row := v_after;
  elsif tg_op = 'UPDATE' then
    v_before := pg_catalog.to_jsonb(old);
    v_after := pg_catalog.to_jsonb(new);
    v_row := v_after;
  else
    v_before := pg_catalog.to_jsonb(old);
    v_row := v_before;
  end if;

  if tg_table_name = 'invitations' then
    v_before := v_before - 'token_hash';
    v_after := v_after - 'token_hash';
  end if;

  if tg_table_name = 'spaces' then
    v_space_id := (v_row ->> 'id')::uuid;
  else
    v_space_id := (v_row ->> 'space_id')::uuid;
  end if;

  v_entity_id := v_row ->> 'id';

  if tg_table_name = 'spaces' then
    if tg_op = 'INSERT' then
      v_action := 'space.created';
    elsif old.status is distinct from new.status then
      v_action := case new.status
        when 'active' then
          case when old.status in ('finalized', 'archived') then 'space.reopened' else 'space.activated' end
        when 'achieved' then 'space.achieved'
        when 'finalized' then 'space.finalized'
        when 'archived' then 'space.archived'
        else 'space.status_changed'
      end;
    else
      v_action := 'space.updated';
    end if;
  elsif tg_table_name = 'space_members' then
    if tg_op = 'INSERT' then
      v_action := 'member.added';
    elsif old.removed_at is null and new.removed_at is not null then
      v_action := 'member.removed';
    elsif old.removed_at is not null and new.removed_at is null then
      v_action := 'member.reactivated';
    elsif old.role is distinct from new.role then
      v_action := 'member.role_changed';
    else
      v_action := 'member.updated';
    end if;
  elsif tg_table_name = 'invitations' then
    if tg_op = 'INSERT' then
      v_action := 'invitation.created';
    elsif old.accepted_at is null and new.accepted_at is not null then
      v_action := 'invitation.accepted';
    elsif old.revoked_at is null and new.revoked_at is not null then
      v_action := 'invitation.revoked';
    elsif new.last_sent_at is distinct from old.last_sent_at then
      v_action := 'invitation.resent';
    else
      v_action := 'invitation.updated';
    end if;
  elsif tg_table_name = 'budget_items' then
    if tg_op = 'INSERT' then
      v_action := 'budget_item.created';
    elsif old.archived_at is null and new.archived_at is not null then
      v_action := 'budget_item.archived';
    else
      v_action := 'budget_item.updated';
    end if;
  elsif tg_table_name = 'transactions' then
    if tg_op = 'INSERT' then
      v_action := 'transaction.created';
    elsif old.status <> 'confirmed' and new.status = 'confirmed' then
      v_action := 'transaction.confirmed';
    elsif old.status <> 'cancelled' and new.status = 'cancelled' then
      v_action := 'transaction.cancelled';
    else
      v_action := 'transaction.updated';
    end if;
  elsif tg_table_name = 'attachments' then
    if tg_op = 'INSERT' then
      v_action := 'attachment.added';
    elsif old.removed_at is null and new.removed_at is not null then
      v_action := 'attachment.removed';
    else
      v_action := 'attachment.updated';
    end if;
  else
    v_action := tg_table_name || '.' || pg_catalog.lower(tg_op);
  end if;

  insert into public.audit_events (
    space_id,
    actor_id,
    entity_type,
    entity_id,
    action,
    before_data,
    after_data
  ) values (
    v_space_id,
    (select auth.uid()),
    tg_table_name,
    v_entity_id,
    v_action,
    v_before,
    v_after
  );

  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger audit_spaces
after insert or update on public.spaces
for each row execute function private.record_audit_event();

create trigger audit_space_members
after insert or update on public.space_members
for each row execute function private.record_audit_event();

create trigger audit_invitations
after insert or update on public.invitations
for each row execute function private.record_audit_event();

create trigger audit_budget_items
after insert or update on public.budget_items
for each row execute function private.record_audit_event();

create trigger audit_transactions
after insert or update on public.transactions
for each row execute function private.record_audit_event();

create trigger audit_attachments
after insert or update on public.attachments
for each row execute function private.record_audit_event();

create function private.recalculate_space_achievement(p_space_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.space_status;
  v_target bigint;
  v_confirmed_income bigint;
  v_desired_status public.space_status;
begin
  select s.status, s.target_amount_cents
  into v_status, v_target
  from public.spaces as s
  where s.id = p_space_id
  for update;

  if not found or v_status not in ('active', 'achieved') then
    return;
  end if;

  select coalesce(pg_catalog.sum(t.amount_cents), 0)::bigint
  into v_confirmed_income
  from public.transactions as t
  where t.space_id = p_space_id
    and t.type = 'income'
    and t.status = 'confirmed';

  v_desired_status := case
    when v_confirmed_income >= v_target then 'achieved'::public.space_status
    else 'active'::public.space_status
  end;

  if v_desired_status is distinct from v_status then
    update public.spaces
    set status = v_desired_status
    where id = p_space_id;
  end if;
end;
$$;

create function private.recalculate_space_after_transaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.recalculate_space_achievement(
    case when tg_op = 'DELETE' then old.space_id else new.space_id end
  );
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger recalculate_space_after_transaction
after insert or update or delete on public.transactions
for each row execute function private.recalculate_space_after_transaction();

create function private.recalculate_space_after_target_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.target_amount_cents is distinct from old.target_amount_cents then
    perform private.recalculate_space_achievement(new.id);
  end if;
  return new;
end;
$$;

create trigger recalculate_space_after_target_change
after update of target_amount_cents on public.spaces
for each row execute function private.recalculate_space_after_target_change();

create function private.create_space(
  p_name text,
  p_target_amount_cents bigint,
  p_currency character(3),
  p_description text default null,
  p_icon text default null,
  p_image_path text default null,
  p_target_date date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_space_id uuid := gen_random_uuid();
begin
  v_user_id := (select auth.uid());

  if v_user_id is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;

  if not exists (select 1 from public.profiles as p where p.id = v_user_id) then
    raise exception using errcode = 'P0001', message = 'PROFILE_NOT_FOUND';
  end if;

  insert into public.spaces (
    id,
    name,
    description,
    icon,
    image_path,
    target_amount_cents,
    currency,
    target_date,
    created_by
  ) values (
    v_space_id,
    pg_catalog.btrim(p_name),
    p_description,
    p_icon,
    p_image_path,
    p_target_amount_cents,
    pg_catalog.upper(p_currency::text)::character(3),
    p_target_date,
    v_user_id
  );

  insert into public.space_members (space_id, user_id, role)
  values (v_space_id, v_user_id, 'owner');

  return v_space_id;
end;
$$;

create function public.create_space(
  p_name text,
  p_target_amount_cents bigint,
  p_currency character(3),
  p_description text default null,
  p_icon text default null,
  p_image_path text default null,
  p_target_date date default null
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.create_space(
    p_name,
    p_target_amount_cents,
    p_currency,
    p_description,
    p_icon,
    p_image_path,
    p_target_date
  )
$$;

create function private.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_user_email extensions.citext;
  v_token_hash text;
  v_invitation public.invitations%rowtype;
begin
  v_user_id := (select auth.uid());

  if v_user_id is null then
    raise exception using errcode = 'P0001', message = 'UNAUTHENTICATED';
  end if;

  if p_token is null or pg_catalog.btrim(p_token) = '' then
    raise exception using errcode = 'P0001', message = 'VALIDATION_ERROR';
  end if;

  select private.current_user_email() into v_user_email;
  v_token_hash := pg_catalog.encode(extensions.digest(p_token, 'sha256'), 'hex');

  select i.* into v_invitation
  from public.invitations as i
  where i.token_hash = v_token_hash
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'CONFLICT';
  end if;

  if v_user_email is null or v_user_email <> v_invitation.email then
    raise exception using errcode = 'P0001', message = 'INVITATION_EMAIL_MISMATCH';
  end if;

  if v_invitation.accepted_at is not null then
    return v_invitation.space_id;
  end if;

  if not exists (
    select 1
    from public.spaces as s
    where s.id = v_invitation.space_id
      and s.status not in ('finalized', 'archived')
  ) then
    raise exception using errcode = 'P0001', message = 'SPACE_READ_ONLY';
  end if;

  if v_invitation.revoked_at is not null then
    raise exception using errcode = 'P0001', message = 'INVITATION_REVOKED';
  end if;

  if v_invitation.expires_at <= pg_catalog.now() then
    raise exception using errcode = 'P0001', message = 'INVITATION_EXPIRED';
  end if;

  insert into public.space_members (space_id, user_id, role)
  values (v_invitation.space_id, v_user_id, v_invitation.role)
  on conflict (space_id, user_id) do update
  set role = case
        when public.space_members.removed_at is null then public.space_members.role
        else excluded.role
      end,
      joined_at = case
        when public.space_members.removed_at is null then public.space_members.joined_at
        else pg_catalog.now()
      end,
      removed_at = null;

  update public.invitations
  set accepted_at = pg_catalog.now()
  where id = v_invitation.id;

  return v_invitation.space_id;
end;
$$;

create function public.accept_invitation(p_token text)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.accept_invitation(p_token)
$$;

alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.invitations enable row level security;
alter table public.budget_items enable row level security;
alter table public.transactions enable row level security;
alter table public.attachments enable row level security;
alter table public.audit_events enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;

create policy profiles_select_own
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

create policy profiles_update_own
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy spaces_select_active_member
on public.spaces
for select
to authenticated
using (private.is_active_space_member(id));

create policy spaces_update_owner
on public.spaces
for update
to authenticated
using (private.is_space_owner(id))
with check (private.is_space_owner(id));

create policy space_members_select_active_member
on public.space_members
for select
to authenticated
using (private.is_active_space_member(space_id));

create policy space_members_insert_owner
on public.space_members
for insert
to authenticated
with check (
  private.is_space_owner(space_id)
  and private.space_is_writable(space_id)
  and role in ('collaborator', 'viewer')
  and removed_at is null
);

create policy space_members_update_owner
on public.space_members
for update
to authenticated
using (
  private.is_space_owner(space_id)
  and private.space_is_writable(space_id)
)
with check (
  private.is_space_owner(space_id)
  and private.space_is_writable(space_id)
);

create policy invitations_select_owner_or_recipient
on public.invitations
for select
to authenticated
using (
  private.is_space_owner(space_id)
  or private.current_user_email() = email
);

create policy invitations_insert_owner
on public.invitations
for insert
to authenticated
with check (
  private.is_space_owner(space_id)
  and private.space_is_writable(space_id)
  and invited_by = (select auth.uid())
  and role in ('collaborator', 'viewer')
  and accepted_at is null
  and revoked_at is null
);

create policy invitations_update_owner
on public.invitations
for update
to authenticated
using (
  private.is_space_owner(space_id)
  and private.space_is_writable(space_id)
  and accepted_at is null
)
with check (
  private.is_space_owner(space_id)
  and private.space_is_writable(space_id)
  and accepted_at is null
);

create policy budget_items_select_active_member
on public.budget_items
for select
to authenticated
using (private.is_active_space_member(space_id));

create policy budget_items_insert_owner
on public.budget_items
for insert
to authenticated
with check (
  private.is_space_owner(space_id)
  and private.space_is_writable(space_id)
  and created_by = (select auth.uid())
);

create policy budget_items_update_owner
on public.budget_items
for update
to authenticated
using (
  private.is_space_owner(space_id)
  and private.space_is_writable(space_id)
)
with check (
  private.is_space_owner(space_id)
  and private.space_is_writable(space_id)
);

create policy transactions_select_active_member
on public.transactions
for select
to authenticated
using (private.is_active_space_member(space_id));

create policy transactions_insert_writer
on public.transactions
for insert
to authenticated
with check (
  private.can_write_transactions(space_id)
  and private.space_is_writable(space_id)
  and created_by = (select auth.uid())
  and (
    private.is_space_owner(space_id)
    or status in ('planned', 'pending')
  )
);

create policy transactions_update_owner_or_creator
on public.transactions
for update
to authenticated
using (
  private.can_write_transactions(space_id)
  and private.space_is_writable(space_id)
  and (
    private.is_space_owner(space_id)
    or created_by = (select auth.uid())
  )
)
with check (
  private.can_write_transactions(space_id)
  and private.space_is_writable(space_id)
  and (
    private.is_space_owner(space_id)
    or (
      created_by = (select auth.uid())
      and status in ('planned', 'pending', 'cancelled')
    )
  )
);

create policy attachments_select_active_member
on public.attachments
for select
to authenticated
using (private.is_active_space_member(space_id));

create policy attachments_insert_authorized_editor
on public.attachments
for insert
to authenticated
with check (
  uploaded_by = (select auth.uid())
  and private.can_edit_transaction(transaction_id, space_id)
);

create policy attachments_update_authorized_editor
on public.attachments
for update
to authenticated
using (private.can_edit_transaction(transaction_id, space_id))
with check (private.can_edit_transaction(transaction_id, space_id));

create policy audit_events_select_active_member
on public.audit_events
for select
to authenticated
using (private.is_active_space_member(space_id));

create policy notifications_select_recipient
on public.notifications
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy notifications_update_recipient
on public.notifications
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy notification_preferences_select_own
on public.notification_preferences
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy notification_preferences_update_own
on public.notification_preferences
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

do $storage_contract$
begin
  if pg_catalog.to_regclass('storage.buckets') is null
    or pg_catalog.to_regclass('storage.objects') is null then
    raise exception using
      errcode = 'P0001',
      message = 'SUPABASE_STORAGE_SCHEMA_REQUIRED';
  end if;
end;
$storage_contract$;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
) values
  (
    'receipts',
    'receipts',
    false,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
  ),
  (
    'avatars',
    'avatars',
    false,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']::text[]
  ),
  (
    'space-images',
    'space-images',
    false,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp']::text[]
  )
on conflict (id) do update
set name = excluded.name,
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy fluxivo_receipts_select_active_member
on storage.objects
for select
to authenticated
using (
  bucket_id = 'receipts'
  and private.is_active_space_member(private.path_uuid(name, 1))
);

create policy fluxivo_receipts_insert_authorized_editor
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'receipts'
  and pg_catalog.lower(name) ~ '\.(jpe?g|png|webp|pdf)$'
  and name !~ '(^|/)\.\.?(/|$)'
  and private.can_edit_transaction(
    private.path_uuid(name, 2),
    private.path_uuid(name, 1)
  )
);

create policy fluxivo_receipts_update_authorized_editor
on storage.objects
for update
to authenticated
using (
  bucket_id = 'receipts'
  and private.can_edit_transaction(
    private.path_uuid(name, 2),
    private.path_uuid(name, 1)
  )
)
with check (
  bucket_id = 'receipts'
  and pg_catalog.lower(name) ~ '\.(jpe?g|png|webp|pdf)$'
  and name !~ '(^|/)\.\.?(/|$)'
  and private.can_edit_transaction(
    private.path_uuid(name, 2),
    private.path_uuid(name, 1)
  )
);

create policy fluxivo_receipts_delete_authorized_editor
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'receipts'
  and private.can_delete_receipt(name)
);

create policy fluxivo_avatars_select_related_profile
on storage.objects
for select
to authenticated
using (
  bucket_id = 'avatars'
  and private.can_read_profile(private.path_uuid(name, 1))
);

create policy fluxivo_avatars_insert_owner
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and pg_catalog.lower(name) ~ '\.(jpe?g|png|webp)$'
  and name !~ '(^|/)\.\.?(/|$)'
  and private.path_uuid(name, 1) = (select auth.uid())
);

create policy fluxivo_avatars_update_owner
on storage.objects
for update
to authenticated
using (
  bucket_id = 'avatars'
  and private.path_uuid(name, 1) = (select auth.uid())
)
with check (
  bucket_id = 'avatars'
  and pg_catalog.lower(name) ~ '\.(jpe?g|png|webp)$'
  and name !~ '(^|/)\.\.?(/|$)'
  and private.path_uuid(name, 1) = (select auth.uid())
);

create policy fluxivo_avatars_delete_owner
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'avatars'
  and private.path_uuid(name, 1) = (select auth.uid())
);

create policy fluxivo_space_images_select_active_member
on storage.objects
for select
to authenticated
using (
  bucket_id = 'space-images'
  and private.is_active_space_member(private.path_uuid(name, 1))
);

create policy fluxivo_space_images_insert_owner
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'space-images'
  and pg_catalog.lower(name) ~ '\.(jpe?g|png|webp)$'
  and name !~ '(^|/)\.\.?(/|$)'
  and private.is_space_owner(private.path_uuid(name, 1))
  and private.space_is_writable(private.path_uuid(name, 1))
);

create policy fluxivo_space_images_update_owner
on storage.objects
for update
to authenticated
using (
  bucket_id = 'space-images'
  and private.is_space_owner(private.path_uuid(name, 1))
  and private.space_is_writable(private.path_uuid(name, 1))
)
with check (
  bucket_id = 'space-images'
  and pg_catalog.lower(name) ~ '\.(jpe?g|png|webp)$'
  and name !~ '(^|/)\.\.?(/|$)'
  and private.is_space_owner(private.path_uuid(name, 1))
  and private.space_is_writable(private.path_uuid(name, 1))
);

create policy fluxivo_space_images_delete_owner
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'space-images'
  and private.is_space_owner(private.path_uuid(name, 1))
  and private.space_is_writable(private.path_uuid(name, 1))
);

revoke all on table
  public.profiles,
  public.spaces,
  public.space_members,
  public.invitations,
  public.budget_items,
  public.transactions,
  public.attachments,
  public.audit_events,
  public.notifications,
  public.notification_preferences,
  public.shared_profiles
from public, anon, authenticated, service_role;

revoke all on sequence public.audit_events_id_seq
from public, anon, authenticated, service_role;

grant usage on schema public to anon, authenticated, service_role;
grant usage on schema private to authenticated, service_role;

grant usage on type
  public.space_status,
  public.member_role,
  public.transaction_type,
  public.transaction_status,
  public.notification_type
to authenticated, service_role;

grant select on public.profiles to authenticated;
grant update (full_name, avatar_path, timezone, locale)
on public.profiles to authenticated;

grant select on public.spaces to authenticated;
grant update (
  name,
  description,
  icon,
  image_path,
  target_amount_cents,
  currency,
  target_date,
  status
) on public.spaces to authenticated;

grant select on public.space_members to authenticated;
grant insert (space_id, user_id, role, expected_contribution_cents)
on public.space_members to authenticated;
grant update (role, expected_contribution_cents, removed_at)
on public.space_members to authenticated;

grant select (
  id,
  space_id,
  email,
  role,
  expires_at,
  accepted_at,
  revoked_at,
  invited_by,
  created_at,
  last_sent_at
) on public.invitations to authenticated;
grant insert (
  space_id,
  email,
  role,
  token_hash,
  expires_at,
  invited_by,
  last_sent_at
) on public.invitations to authenticated;
grant update (expires_at, revoked_at, last_sent_at)
on public.invitations to authenticated;

grant select on public.budget_items to authenticated;
grant insert (
  space_id,
  name,
  planned_amount_cents,
  target_date,
  sort_order,
  created_by
) on public.budget_items to authenticated;
grant update (
  name,
  planned_amount_cents,
  target_date,
  sort_order,
  archived_at
) on public.budget_items to authenticated;

grant select on public.transactions to authenticated;
grant insert (
  space_id,
  type,
  status,
  amount_cents,
  description,
  payment_method,
  planned_date,
  confirmed_date,
  budget_item_id,
  contributor_member_id,
  external_contributor_name,
  paid_by_member_id,
  created_by,
  cancelled_at,
  cancellation_reason
) on public.transactions to authenticated;
grant update (
  type,
  status,
  amount_cents,
  description,
  payment_method,
  planned_date,
  confirmed_date,
  budget_item_id,
  contributor_member_id,
  external_contributor_name,
  paid_by_member_id,
  cancelled_at,
  cancellation_reason
) on public.transactions to authenticated;

grant select on public.attachments to authenticated;
grant insert (
  space_id,
  transaction_id,
  storage_path,
  file_name,
  content_type,
  size_bytes,
  uploaded_by
) on public.attachments to authenticated;
grant update (storage_path, file_name, content_type, size_bytes, removed_at)
on public.attachments to authenticated;

grant select on public.audit_events to authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select on public.notification_preferences to authenticated;
grant update (email_transactions, email_deadlines, email_weekly_summary)
on public.notification_preferences to authenticated;
grant select on public.shared_profiles to authenticated;

grant select, insert, update on public.profiles to service_role;
grant select, insert, update on public.spaces to service_role;
grant select, insert, update on public.space_members to service_role;
grant select, insert, update on public.invitations to service_role;
grant select, insert, update on public.budget_items to service_role;
grant select, insert, update on public.transactions to service_role;
grant select, insert, update on public.attachments to service_role;
grant select, insert on public.audit_events to service_role;
grant select, insert, update, delete on public.notifications to service_role;
grant select, insert, update on public.notification_preferences to service_role;
grant select on public.shared_profiles to service_role;
grant usage, select on sequence public.audit_events_id_seq to service_role;

revoke all on all functions in schema private
from public, anon, authenticated, service_role;

revoke all on function public.create_space(
  text,
  bigint,
  character,
  text,
  text,
  text,
  date
) from public, anon, authenticated, service_role;

revoke all on function public.accept_invitation(text)
from public, anon, authenticated, service_role;

grant execute on function private.path_uuid(text, integer)
to authenticated, service_role;
grant execute on function private.current_user_email()
to authenticated, service_role;
grant execute on function private.is_active_space_member(uuid)
to authenticated, service_role;
grant execute on function private.is_space_owner(uuid)
to authenticated, service_role;
grant execute on function private.space_is_writable(uuid)
to authenticated, service_role;
grant execute on function private.can_write_transactions(uuid)
to authenticated, service_role;
grant execute on function private.can_edit_transaction(uuid, uuid)
to authenticated, service_role;
grant execute on function private.can_delete_receipt(text)
to authenticated, service_role;
grant execute on function private.can_read_profile(uuid)
to authenticated, service_role;
grant execute on function private.shared_profiles_for_current_user()
to authenticated, service_role;
grant execute on function private.create_space(
  text,
  bigint,
  character,
  text,
  text,
  text,
  date
) to authenticated, service_role;
grant execute on function private.accept_invitation(text)
to authenticated, service_role;

grant execute on function public.create_space(
  text,
  bigint,
  character,
  text,
  text,
  text,
  date
) to authenticated, service_role;
grant execute on function public.accept_invitation(text)
to authenticated, service_role;
