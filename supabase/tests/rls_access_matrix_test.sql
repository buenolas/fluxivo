begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'owner@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Responsável"}', now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'collaborator@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Colaborador"}', now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'viewer@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Visualizador"}', now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'outsider@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Outro Espaço"}', now(), now()
  );

insert into public.spaces (
  id, name, target_amount_cents, currency, status, created_by
) values
  (
    '20000000-0000-4000-8000-000000000001', 'Espaço A', 100000, 'BRL', 'active',
    '10000000-0000-4000-8000-000000000001'
  ),
  (
    '20000000-0000-4000-8000-000000000002', 'Espaço B', 200000, 'BRL', 'active',
    '10000000-0000-4000-8000-000000000004'
  );

insert into public.space_members (id, space_id, user_id, role) values
  (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'owner'
  ),
  (
    '30000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    'collaborator'
  ),
  (
    '30000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000003',
    'viewer'
  ),
  (
    '30000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000004',
    'owner'
  );

insert into public.transactions (
  id, space_id, type, status, amount_cents, description, payment_method,
  contributor_member_id, created_by
) values
  (
    '40000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'income', 'planned', 1000, 'Entrada do responsável', 'pix',
    '30000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001'
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000001',
    'income', 'planned', 2000, 'Entrada do colaborador', 'pix',
    '30000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002'
  );

insert into public.invitations (
  id, space_id, email, role, token_hash, expires_at, invited_by
) values (
  '50000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001',
  'outsider@fluxivo.test',
  'viewer',
  repeat('a', 64),
  now() + interval '7 days',
  '10000000-0000-4000-8000-000000000001'
);

insert into public.notifications (id, user_id, space_id, type, title, body) values
  (
    '60000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'system', 'Do responsável', 'Somente o destinatário lê'
  ),
  (
    '60000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000002',
    'system', 'Do outro usuário', 'Não deve vazar'
  );

insert into public.audit_events (
  space_id, actor_id, entity_type, entity_id, action, after_data
) values
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'space', '20000000-0000-4000-8000-000000000001', 'created', '{}'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000004',
    'space', '20000000-0000-4000-8000-000000000002', 'created', '{}'
  );

set local role anon;
select throws_ok(
  $$ select * from public.spaces $$,
  '42501'::char(5),
  'permission denied for table spaces',
  'usuário anônimo não consulta dados de aplicação'
);
reset role;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-4000-8000-000000000004","role":"authenticated","email":"outsider@fluxivo.test"}',
  true
);
set local role authenticated;

select results_eq(
  $$ select count(*)::bigint from public.spaces $$,
  $$ values (1::bigint) $$,
  'membro de outro Espaço enxerga somente o próprio Espaço'
);
select results_eq(
  $$ select count(*)::bigint from public.spaces where id = '20000000-0000-4000-8000-000000000001' $$,
  $$ values (0::bigint) $$,
  'membro externo não enxerga o Espaço A'
);
select results_eq(
  $$ select count(*)::bigint from public.invitations $$,
  $$ values (1::bigint) $$,
  'destinatário autenticado enxerga o convite nominal'
);
select throws_ok(
  $$ select token_hash from public.invitations $$,
  '42501'::char(5),
  'permission denied for table invitations',
  'hash do token não é exposto nem ao destinatário'
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated","email":"viewer@fluxivo.test"}',
  true
);

select throws_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      contributor_member_id, created_by
    ) values (
      '20000000-0000-4000-8000-000000000001', 'income', 'planned', 1000,
      'Visualizador não escreve', 'pix', '30000000-0000-4000-8000-000000000003',
      '10000000-0000-4000-8000-000000000003'
    )
  $$,
  '42501'::char(5),
  'new row violates row-level security policy for table "transactions"',
  'Visualizador não cria movimentação'
);
select results_eq(
  $$
    with changed as (
      update public.transactions
      set description = 'Tentativa do visualizador'
      where id = '40000000-0000-4000-8000-000000000001'
      returning 1
    ) select count(*)::bigint from changed
  $$,
  $$ values (0::bigint) $$,
  'Visualizador não altera movimentação'
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated","email":"collaborator@fluxivo.test"}',
  true
);

select lives_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      contributor_member_id, created_by
    ) values (
      '20000000-0000-4000-8000-000000000001', 'income', 'pending', 3000,
      'Entrada pendente própria', 'pix', '30000000-0000-4000-8000-000000000002',
      '10000000-0000-4000-8000-000000000002'
    )
  $$,
  'Colaborador cria movimentação própria pendente'
);
select lives_ok(
  $$
    update public.transactions
    set description = 'Entrada própria editada'
    where id = '40000000-0000-4000-8000-000000000002'
  $$,
  'Colaborador edita movimentação própria'
);
select results_eq(
  $$
    with changed as (
      update public.transactions
      set description = 'Tentativa em registro alheio'
      where id = '40000000-0000-4000-8000-000000000001'
      returning 1
    ) select count(*)::bigint from changed
  $$,
  $$ values (0::bigint) $$,
  'Colaborador não edita movimentação de outra pessoa'
);
select throws_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      confirmed_date, contributor_member_id, created_by
    ) values (
      '20000000-0000-4000-8000-000000000001', 'income', 'confirmed', 3000,
      'Confirmação indevida', 'pix', current_date,
      '30000000-0000-4000-8000-000000000002',
      '10000000-0000-4000-8000-000000000002'
    )
  $$,
  'P0001'::char(5),
  'ONLY_OWNER_CAN_CONFIRM',
  'Colaborador não confirma movimentação'
);

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated","email":"owner@fluxivo.test"}',
  true
);

select lives_ok(
  $$
    update public.transactions
    set description = 'Responsável gerencia registro alheio'
    where id = '40000000-0000-4000-8000-000000000002'
  $$,
  'Responsável altera qualquer movimentação do Espaço'
);
select results_eq(
  $$ select count(*)::bigint from public.profiles $$,
  $$ values (1::bigint) $$,
  'tabela profiles expõe ao usuário somente o próprio perfil completo'
);
select results_eq(
  $$ select count(*)::bigint from public.shared_profiles $$,
  $$ values (3::bigint) $$,
  'view limitada expõe os três perfis relacionados ativos'
);
select lives_ok(
  $$
    update public.space_members
    set removed_at = now()
    where id = '30000000-0000-4000-8000-000000000002'
  $$,
  'Responsável remove logicamente um Colaborador'
);
select results_eq(
  $$
    select display_name_snapshot
    from public.space_members
    where id = '30000000-0000-4000-8000-000000000002'
  $$,
  $$ values ('Colaborador') $$,
  'nome histórico permanece disponível após remoção'
);
select results_eq(
  $$ select count(*)::bigint from public.shared_profiles $$,
  $$ values (2::bigint) $$,
  'perfil completo relacionado deixa de ser exposto após remoção'
);
select results_eq(
  $$ select count(*)::bigint from public.notifications $$,
  $$ values (1::bigint) $$,
  'notificação é visível somente ao destinatário'
);
select results_eq(
  $$
    select count(*)::bigint
    from public.audit_events
    where space_id = '20000000-0000-4000-8000-000000000002'
  $$,
  $$ values (0::bigint) $$,
  'auditoria de outro Espaço não vaza'
);

reset role;

select * from finish();
rollback;
