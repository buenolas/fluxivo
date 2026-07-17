begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  '11000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'invariants@fluxivo.test', '', now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Responsável de Invariantes"}', now(), now()
);

insert into public.spaces (
  id, name, target_amount_cents, currency, status, created_by
) values
  (
    '21000000-0000-4000-8000-000000000001', 'Espaço principal', 5000, 'BRL', 'active',
    '11000000-0000-4000-8000-000000000001'
  ),
  (
    '21000000-0000-4000-8000-000000000002', 'Outro Espaço', 9000, 'BRL', 'active',
    '11000000-0000-4000-8000-000000000001'
  ),
  (
    '21000000-0000-4000-8000-000000000003', 'Em planejamento', 7000, 'BRL', 'planning',
    '11000000-0000-4000-8000-000000000001'
  );

insert into public.space_members (id, space_id, user_id, role) values
  (
    '31000000-0000-4000-8000-000000000001',
    '21000000-0000-4000-8000-000000000001',
    '11000000-0000-4000-8000-000000000001', 'owner'
  ),
  (
    '31000000-0000-4000-8000-000000000002',
    '21000000-0000-4000-8000-000000000002',
    '11000000-0000-4000-8000-000000000001', 'owner'
  ),
  (
    '31000000-0000-4000-8000-000000000003',
    '21000000-0000-4000-8000-000000000003',
    '11000000-0000-4000-8000-000000000001', 'owner'
  );

insert into public.budget_items (
  id, space_id, name, planned_amount_cents, created_by
) values (
  '41000000-0000-4000-8000-000000000002',
  '21000000-0000-4000-8000-000000000002',
  'Item do outro Espaço', 3000,
  '11000000-0000-4000-8000-000000000001'
);

select set_config('request.jwt.claim.sub', '11000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"11000000-0000-4000-8000-000000000001","role":"authenticated","email":"invariants@fluxivo.test"}',
  true
);
set local role authenticated;

select lives_ok(
  $$ select public.create_space('Criado atomicamente', 15000, 'brl') $$,
  'RPC cria Espaço e primeiro Responsável atomicamente'
);
select results_eq(
  $$
    select count(*)::bigint
    from public.spaces s
    join public.space_members sm on sm.space_id = s.id
    where s.name = 'Criado atomicamente'
      and sm.user_id = '11000000-0000-4000-8000-000000000001'
      and sm.role = 'owner'
      and sm.removed_at is null
  $$,
  $$ values (1::bigint) $$,
  'RPC não deixa Espaço sem Responsável'
);

select throws_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      contributor_member_id, created_by
    ) values (
      '21000000-0000-4000-8000-000000000001', 'income', 'planned', 0,
      'Valor zero', 'pix', '31000000-0000-4000-8000-000000000001',
      '11000000-0000-4000-8000-000000000001'
    )
  $$,
  '23514'::char(5),
  'new row for relation "transactions" violates check constraint "transactions_amount_positive_check"',
  'movimentação com valor zero é rejeitada'
);

select throws_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      budget_item_id, paid_by_member_id, created_by
    ) values (
      '21000000-0000-4000-8000-000000000001', 'expense', 'planned', 1000,
      'Referência cruzada', 'card', '41000000-0000-4000-8000-000000000002',
      '31000000-0000-4000-8000-000000000001',
      '11000000-0000-4000-8000-000000000001'
    )
  $$,
  '23503'::char(5),
  'insert or update on table "transactions" violates foreign key constraint "transactions_budget_item_space_fkey"',
  'FK composta rejeita item de orçamento de outro Espaço'
);

select throws_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      contributor_member_id, created_by
    ) values (
      '21000000-0000-4000-8000-000000000003', 'income', 'pending', 1000,
      'Pendente no planejamento', 'pix', '31000000-0000-4000-8000-000000000003',
      '11000000-0000-4000-8000-000000000001'
    )
  $$,
  'P0001'::char(5),
  'PLANNING_REQUIRES_PLANNED_TRANSACTION',
  'Planejamento aceita somente movimentação prevista'
);

select lives_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      contributor_member_id, created_by
    ) values (
      '21000000-0000-4000-8000-000000000001', 'income', 'planned', 1000,
      'Registro que bloqueia moeda', 'pix', '31000000-0000-4000-8000-000000000001',
      '11000000-0000-4000-8000-000000000001'
    )
  $$,
  'movimentação válida é persistida'
);

select throws_ok(
  $$
    update public.spaces
    set currency = 'USD'
    where id = '21000000-0000-4000-8000-000000000001'
  $$,
  'P0001'::char(5),
  'CURRENCY_LOCKED',
  'moeda não muda após a primeira movimentação'
);

select throws_ok(
  $$
    update public.space_members
    set role = 'collaborator'
    where id = '31000000-0000-4000-8000-000000000001'
  $$,
  'P0001'::char(5),
  'LAST_OWNER',
  'último Responsável não pode ser rebaixado'
);

select lives_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      confirmed_date, contributor_member_id, created_by
    ) values (
      '21000000-0000-4000-8000-000000000001', 'income', 'confirmed', 5000,
      'Meta confirmada', 'bank_transfer', current_date,
      '31000000-0000-4000-8000-000000000001',
      '11000000-0000-4000-8000-000000000001'
    )
  $$,
  'Responsável confirma movimentação'
);
select results_eq(
  $$
    select status::text
    from public.spaces
    where id = '21000000-0000-4000-8000-000000000001'
  $$,
  $$ values ('achieved') $$,
  'status progride automaticamente para achieved'
);

select lives_ok(
  $$
    update public.transactions
    set status = 'cancelled', cancellation_reason = 'Correção de teste'
    where description = 'Meta confirmada'
  $$,
  'cancelamento preserva o lançamento confirmado'
);
select results_eq(
  $$
    select status::text
    from public.spaces
    where id = '21000000-0000-4000-8000-000000000001'
  $$,
  $$ values ('active') $$,
  'status regride automaticamente quando a meta deixa de ser atingida'
);

select lives_ok(
  $$
    update public.spaces
    set status = 'finalized'
    where id = '21000000-0000-4000-8000-000000000001'
  $$,
  'Responsável finaliza manualmente o Espaço'
);
select throws_ok(
  $$
    update public.spaces
    set name = 'Alteração indevida'
    where id = '21000000-0000-4000-8000-000000000001'
  $$,
  'P0001'::char(5),
  'SPACE_READ_ONLY',
  'Espaço finalizado permanece somente leitura'
);

select throws_ok(
  $$ update public.audit_events set action = 'tampered' $$,
  '42501'::char(5),
  'permission denied for table audit_events',
  'usuário autenticado não adultera auditoria'
);

reset role;

select throws_ok(
  $$ update public.audit_events set action = 'tampered' $$,
  'P0001'::char(5),
  'AUDIT_APPEND_ONLY',
  'trigger append-only também bloqueia alteração privilegiada'
);
select throws_ok(
  $$ delete from public.audit_events $$,
  'P0001'::char(5),
  'AUDIT_APPEND_ONLY',
  'trigger append-only também bloqueia exclusão privilegiada'
);

select * from finish();
rollback;
