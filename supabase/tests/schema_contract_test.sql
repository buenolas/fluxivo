begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

select has_schema('private', 'o schema privado existe');
select has_extension('citext', 'citext está habilitado para convites');

select ok(
  (
    select array_agg(e.enumlabel::text order by e.enumsortorder)
    from pg_type t
    join pg_enum e on e.enumtypid = t.oid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'space_status'
  ) = array['planning', 'active', 'achieved', 'finalized', 'archived'],
  'space_status preserva todos os estados oficiais'
);

select ok(
  (
    select array_agg(e.enumlabel::text order by e.enumsortorder)
    from pg_type t
    join pg_enum e on e.enumtypid = t.oid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'member_role'
  ) = array['owner', 'collaborator', 'viewer'],
  'member_role preserva os três papéis oficiais'
);

select ok(
  (
    select array_agg(e.enumlabel::text order by e.enumsortorder)
    from pg_type t
    join pg_enum e on e.enumtypid = t.oid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'transaction_status'
  ) = array['planned', 'pending', 'confirmed', 'cancelled'],
  'transaction_status preserva todos os estados oficiais'
);

select has_table('public', 'profiles', 'profiles existe');
select has_table('public', 'spaces', 'spaces existe');
select has_table('public', 'space_members', 'space_members existe');
select has_table('public', 'invitations', 'invitations existe');
select has_table('public', 'budget_items', 'budget_items existe');
select has_table('public', 'transactions', 'transactions existe');
select has_table('public', 'attachments', 'attachments existe');
select has_table('public', 'audit_events', 'audit_events existe');
select has_table('public', 'notifications', 'notifications existe');
select has_table('public', 'notification_preferences', 'notification_preferences existe');

select col_is_pk('public', 'profiles', 'id', 'profiles.id é a chave primária');
select col_is_pk('public', 'spaces', 'id', 'spaces.id é a chave primária');
select col_is_pk('public', 'space_members', 'id', 'space_members.id é a chave primária');
select col_is_pk('public', 'invitations', 'id', 'invitations.id é a chave primária');
select col_is_pk('public', 'budget_items', 'id', 'budget_items.id é a chave primária');
select col_is_pk('public', 'transactions', 'id', 'transactions.id é a chave primária');
select col_is_pk('public', 'attachments', 'id', 'attachments.id é a chave primária');
select col_is_pk('public', 'audit_events', 'id', 'audit_events.id é a chave primária');
select col_is_pk('public', 'notifications', 'id', 'notifications.id é a chave primária');
select col_is_pk('public', 'notification_preferences', 'user_id', 'preferências usam o usuário como chave');

select has_column('public', 'profiles', 'avatar_path', 'perfil usa caminho privado de avatar');
select has_column('public', 'spaces', 'image_path', 'Espaço usa caminho privado de imagem');
select has_column('public', 'spaces', 'target_amount_cents', 'meta é armazenada em centavos');
select has_column('public', 'space_members', 'expected_contribution_cents', 'cota esperada é opcional em centavos');
select has_column('public', 'invitations', 'token_hash', 'convite persiste somente o hash do token');
select has_column('public', 'budget_items', 'archived_at', 'orçamento possui arquivamento lógico');
select has_column('public', 'transactions', 'cancelled_at', 'movimentação possui cancelamento lógico');
select has_column('public', 'attachments', 'removed_at', 'comprovante possui remoção lógica');
select has_column('public', 'audit_events', 'before_data', 'auditoria registra estado anterior');
select has_column('public', 'audit_events', 'after_data', 'auditoria registra estado novo');
select has_column('public', 'notifications', 'expires_at', 'alertas temporários podem expirar');

select ok(
  (
    select count(*) = 10
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = any(array[
        'profiles', 'spaces', 'space_members', 'invitations', 'budget_items',
        'transactions', 'attachments', 'audit_events', 'notifications',
        'notification_preferences'
      ])
      and c.relrowsecurity
  ),
  'RLS está habilitado em todas as dez tabelas expostas'
);

select ok(
  not exists (
    select 1
    from information_schema.role_table_grants
    where grantee = 'anon'
      and table_schema = 'public'
      and table_name = any(array[
        'profiles', 'spaces', 'space_members', 'invitations', 'budget_items',
        'transactions', 'attachments', 'audit_events', 'notifications',
        'notification_preferences'
      ])
  ),
  'anon não possui grants nas tabelas de aplicação'
);

select ok(
  not exists (
    select 1
    from information_schema.role_table_grants
    where grantee = 'authenticated'
      and table_schema = 'public'
      and privilege_type = 'DELETE'
      and table_name = any(array[
        'profiles', 'spaces', 'space_members', 'invitations', 'budget_items',
        'transactions', 'attachments', 'audit_events'
      ])
  ),
  'authenticated não recebe DELETE sobre registros preservados'
);

select ok(
  not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and cmd = 'UPDATE'
      and (qual is null or with_check is null)
  ),
  'todas as policies UPDATE possuem USING e WITH CHECK'
);

select ok(
  not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.prosecdef
      and not exists (
        select 1
        from unnest(coalesce(p.proconfig, array[]::text[])) setting
        where setting like 'search_path=%'
      )
  ),
  'toda função SECURITY DEFINER privada fixa search_path'
);

select ok(
  not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and has_function_privilege('public', p.oid, 'execute')
  ),
  'PUBLIC não executa funções privadas'
);

select ok(
  not exists (
    select 1
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'v'
      and not coalesce(c.reloptions, array[]::text[]) @> array['security_invoker=true']
  ),
  'toda view exposta usa security_invoker'
);

select has_index('public', 'space_members', 'space_members_space_user_key', 'associação é única por Espaço e usuário');
select has_index('public', 'invitations', 'invitations_email_pending_idx', 'convites pendentes são indexados por e-mail');
select has_index('public', 'budget_items', 'budget_items_id_space_key', 'item suporta FK composta por Espaço');
select has_index('public', 'audit_events', 'audit_events_space_created_idx', 'histórico é indexado por Espaço e data');

select * from finish();
rollback;
