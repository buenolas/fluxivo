begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  '15000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'dashboard-owner@fluxivo.test', '', now(),
  '{"provider":"email","providers":["email"]}', '{"full_name":"Responsável Dashboard"}', now(), now()
);

insert into public.spaces (id, name, target_amount_cents, currency, status, created_by) values (
  '25000000-0000-4000-8000-000000000001', 'Dashboard', 10000, 'BRL', 'active',
  '15000000-0000-4000-8000-000000000001'
);
insert into public.space_members (id, space_id, user_id, role) values (
  '35000000-0000-4000-8000-000000000001',
  '25000000-0000-4000-8000-000000000001',
  '15000000-0000-4000-8000-000000000001', 'owner'
);

select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '15000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"15000000-0000-4000-8000-000000000001","role":"authenticated","email":"dashboard-owner@fluxivo.test"}', true);
set local role authenticated;

select lives_ok(
  $$
    insert into public.transactions (
      space_id, type, status, amount_cents, description, payment_method,
      contributor_member_id, created_by
    ) values (
      '25000000-0000-4000-8000-000000000001', 'income', 'confirmed', 10000,
      'Meta do dashboard', 'pix', '35000000-0000-4000-8000-000000000001',
      '15000000-0000-4000-8000-000000000001'
    )
  $$,
  'atingir a meta cria notificação transacional'
);

select results_eq(
  $$
    select title, action_url
    from public.notifications
    where user_id = '15000000-0000-4000-8000-000000000001'
  $$,
  $$ values ('Objetivo alcançado', '/espacos/25000000-0000-4000-8000-000000000001') $$,
  'destinatário recebe link interno seguro'
);

select lives_ok(
  $$
    update public.transactions set amount_cents = 9000 where description = 'Meta do dashboard';
    update public.transactions set amount_cents = 10000 where description = 'Meta do dashboard'
  $$,
  'objetivo pode regredir e voltar a ser alcançado'
);

select results_eq(
  $$ select count(*)::bigint from public.notifications where title = 'Objetivo alcançado' $$,
  $$ values (1::bigint) $$,
  'notificação não lida não é duplicada'
);

select lives_ok(
  $$ update public.notifications set read_at = now() where title = 'Objetivo alcançado' $$,
  'destinatário marca a notificação como lida'
);

select lives_ok(
  $$
    update public.transactions set amount_cents = 9000 where description = 'Meta do dashboard';
    update public.transactions set amount_cents = 10000 where description = 'Meta do dashboard'
  $$,
  'novo ciclo alcançado gera nova comunicação'
);

select results_eq(
  $$ select count(*)::bigint from public.notifications where title = 'Objetivo alcançado' $$,
  $$ values (2::bigint) $$,
  'novo alerta é criado depois que o anterior foi lido'
);

reset role;
select * from finish();
rollback;
