begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '14000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'finance-owner@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Responsável Financeiro"}', now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '14000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'finance-collaborator@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Colaborador Financeiro"}', now(), now()
  );

insert into public.spaces (
  id, name, target_amount_cents, currency, status, created_by
) values
  (
    '24000000-0000-4000-8000-000000000001', 'Financeiro A', 10000, 'BRL', 'active',
    '14000000-0000-4000-8000-000000000001'
  ),
  (
    '24000000-0000-4000-8000-000000000002', 'Financeiro B', 20000, 'BRL', 'active',
    '14000000-0000-4000-8000-000000000001'
  );

insert into public.space_members (id, space_id, user_id, role) values
  (
    '34000000-0000-4000-8000-000000000001',
    '24000000-0000-4000-8000-000000000001',
    '14000000-0000-4000-8000-000000000001', 'owner'
  ),
  (
    '34000000-0000-4000-8000-000000000002',
    '24000000-0000-4000-8000-000000000001',
    '14000000-0000-4000-8000-000000000002', 'collaborator'
  ),
  (
    '34000000-0000-4000-8000-000000000003',
    '24000000-0000-4000-8000-000000000002',
    '14000000-0000-4000-8000-000000000001', 'owner'
  );

insert into public.budget_items (
  id, space_id, name, planned_amount_cents, created_by
) values (
  '44000000-0000-4000-8000-000000000002',
  '24000000-0000-4000-8000-000000000002',
  'Item de outro Espaço', 5000,
  '14000000-0000-4000-8000-000000000001'
);

select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '14000000-0000-4000-8000-000000000002', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"14000000-0000-4000-8000-000000000002","role":"authenticated","email":"finance-collaborator@fluxivo.test"}',
  true
);
set local role authenticated;

select throws_ok(
  $$
    insert into public.budget_items (
      space_id, name, planned_amount_cents, created_by
    ) values (
      '24000000-0000-4000-8000-000000000001', 'Orçamento indevido', 1000,
      '14000000-0000-4000-8000-000000000002'
    )
  $$,
  '42501'::char(5),
  'new row violates row-level security policy for table "budget_items"',
  'Colaborador não gerencia o orçamento'
);

select results_eq(
  $$
    with changed as (
      update public.space_members
      set expected_contribution_cents = 2500
      where id = '34000000-0000-4000-8000-000000000002'
      returning 1
    ) select count(*)::bigint from changed
  $$,
  $$ values (0::bigint) $$,
  'Colaborador não define a própria cota esperada'
);

select set_config('request.jwt.claim.sub', '14000000-0000-4000-8000-000000000001', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"14000000-0000-4000-8000-000000000001","role":"authenticated","email":"finance-owner@fluxivo.test"}',
  true
);

select lives_ok(
  $$
    insert into public.budget_items (
      space_id, name, planned_amount_cents, target_date, created_by
    ) values (
      '24000000-0000-4000-8000-000000000001',
      'Hospedagem', 7000, current_date + 30,
      '14000000-0000-4000-8000-000000000001'
    )
  $$,
  'Responsável cria item de orçamento'
);

select lives_ok(
  $$
    update public.space_members
    set expected_contribution_cents = 5000
    where id = '34000000-0000-4000-8000-000000000002'
  $$,
  'Responsável define cota esperada manualmente'
);

select results_eq(
  $$
    select expected_contribution_cents
    from public.space_members
    where id = '34000000-0000-4000-8000-000000000002'
  $$,
  $$ values (5000::bigint) $$,
  'cota esperada é persistida em centavos'
);

select lives_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      planned_date, external_contributor_name, created_by
    ) values (
      '24000000-0000-4000-8000-000000000001',
      'income', 'pending', 10000, 'Contribuição externa', 'pix', current_date,
      'Patrocinador externo', '14000000-0000-4000-8000-000000000001'
    )
  $$,
  'contribuição externa é suportada sem membro associado'
);

select throws_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method, created_by
    ) values (
      '24000000-0000-4000-8000-000000000001',
      'expense', 'pending', 1000, 'Saída sem orçamento', 'card',
      '14000000-0000-4000-8000-000000000001'
    )
  $$,
  '23514'::char(5),
  'new row for relation "transactions" violates check constraint "transactions_expense_shape_check"',
  'saída exige item de orçamento'
);

select throws_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      budget_item_id, created_by
    ) values (
      '24000000-0000-4000-8000-000000000001',
      'expense', 'pending', 1000, 'Item cruzado', 'card',
      '44000000-0000-4000-8000-000000000002',
      '14000000-0000-4000-8000-000000000001'
    )
  $$,
  '23503'::char(5),
  'insert or update on table "transactions" violates foreign key constraint "transactions_budget_item_space_fkey"',
  'saída não referencia item de outro Espaço'
);

select lives_ok(
  $$
    update public.transactions
    set status = 'confirmed'
    where description = 'Contribuição externa'
  $$,
  'Responsável confirma a entrada externa'
);

select results_eq(
  $$ select status::text from public.spaces where id = '24000000-0000-4000-8000-000000000001' $$,
  $$ values ('achieved') $$,
  'entrada confirmada atinge automaticamente a meta'
);

select lives_ok(
  $$
    update public.transactions
    set amount_cents = 9000, description = 'Contribuição externa corrigida'
    where description = 'Contribuição externa'
  $$,
  'lançamento confirmado pode ser corrigido com auditoria'
);

select results_eq(
  $$ select status::text from public.spaces where id = '24000000-0000-4000-8000-000000000001' $$,
  $$ values ('active') $$,
  'correção abaixo da meta regride automaticamente o objetivo'
);

select results_eq(
  $$
    select before_data ->> 'description', after_data ->> 'description'
    from public.audit_events
    where action = 'transaction.updated'
      and after_data ->> 'description' = 'Contribuição externa corrigida'
    order by id desc
    limit 1
  $$,
  $$ values ('Contribuição externa', 'Contribuição externa corrigida') $$,
  'auditoria da edição preserva antes e depois'
);

select lives_ok(
  $$
    update public.transactions
    set status = 'cancelled', cancellation_reason = 'Lançamento duplicado'
    where description = 'Contribuição externa corrigida'
  $$,
  'cancelamento preserva o registro financeiro'
);

select results_eq(
  $$
    select before_data ->> 'status', after_data ->> 'status'
    from public.audit_events
    where action = 'transaction.cancelled'
      and after_data ->> 'description' = 'Contribuição externa corrigida'
    order by id desc
    limit 1
  $$,
  $$ values ('confirmed', 'cancelled') $$,
  'auditoria do cancelamento preserva antes e depois'
);

select results_eq(
  $$
    select count(*)::bigint
    from public.transactions
    where description = 'Contribuição externa corrigida'
      and status = 'cancelled'
      and cancellation_reason = 'Lançamento duplicado'
  $$,
  $$ values (1::bigint) $$,
  'cancelar não exclui o lançamento'
);

reset role;
select * from finish();
rollback;
