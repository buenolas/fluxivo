begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

select results_eq(
  $$
    select id, public, file_size_limit
    from storage.buckets
    where id in ('avatars', 'receipts', 'space-images')
    order by id
  $$,
  $$
    values
      ('avatars'::text, false, 5242880::bigint),
      ('receipts'::text, false, 10485760::bigint),
      ('space-images'::text, false, 10485760::bigint)
  $$,
  'os três buckets existem, são privados e respeitam os limites definidos'
);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '12000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'storage-owner@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Responsável Storage"}', now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '12000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'storage-member@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Membro Storage"}', now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '12000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'storage-removed@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Ex-membro Storage"}', now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '12000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'storage-outsider@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Outro Storage"}', now(), now()
  );

insert into public.spaces (id, name, target_amount_cents, currency, status, created_by) values
  (
    '22000000-0000-4000-8000-000000000001', 'Espaço Storage A', 10000, 'BRL', 'active',
    '12000000-0000-4000-8000-000000000001'
  ),
  (
    '22000000-0000-4000-8000-000000000002', 'Espaço Storage B', 10000, 'BRL', 'active',
    '12000000-0000-4000-8000-000000000004'
  );

insert into public.space_members (id, space_id, user_id, role, removed_at) values
  (
    '32000000-0000-4000-8000-000000000001',
    '22000000-0000-4000-8000-000000000001',
    '12000000-0000-4000-8000-000000000001', 'owner', null
  ),
  (
    '32000000-0000-4000-8000-000000000002',
    '22000000-0000-4000-8000-000000000001',
    '12000000-0000-4000-8000-000000000002', 'collaborator', null
  ),
  (
    '32000000-0000-4000-8000-000000000003',
    '22000000-0000-4000-8000-000000000001',
    '12000000-0000-4000-8000-000000000003', 'viewer', now()
  ),
  (
    '32000000-0000-4000-8000-000000000004',
    '22000000-0000-4000-8000-000000000002',
    '12000000-0000-4000-8000-000000000004', 'owner', null
  );

insert into public.transactions (
  id, space_id, type, status, amount_cents, description, payment_method,
  contributor_member_id, created_by
) values (
  '42000000-0000-4000-8000-000000000001',
  '22000000-0000-4000-8000-000000000001',
  'income', 'planned', 1000, 'Movimentação com comprovante', 'pix',
  '32000000-0000-4000-8000-000000000002',
  '12000000-0000-4000-8000-000000000002'
);

insert into storage.objects (bucket_id, name) values
  (
    'receipts',
    '22000000-0000-4000-8000-000000000001/42000000-0000-4000-8000-000000000001/original.pdf'
  ),
  (
    'avatars',
    '12000000-0000-4000-8000-000000000001/avatar.webp'
  ),
  (
    'avatars',
    '12000000-0000-4000-8000-000000000003/avatar.webp'
  ),
  (
    'space-images',
    '22000000-0000-4000-8000-000000000001/cover.webp'
  );

select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '12000000-0000-4000-8000-000000000002', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"12000000-0000-4000-8000-000000000002","role":"authenticated","email":"storage-member@fluxivo.test"}',
  true
);
set local role authenticated;

select results_eq(
  $$ select count(*)::bigint from storage.objects where bucket_id = 'receipts' $$,
  $$ values (1::bigint) $$,
  'membro ativo lê comprovante do Espaço'
);
select results_eq(
  $$ select count(*)::bigint from storage.objects where bucket_id = 'space-images' $$,
  $$ values (1::bigint) $$,
  'membro ativo lê imagem do Espaço'
);
select results_eq(
  $$ select count(*)::bigint from storage.objects where bucket_id = 'avatars' $$,
  $$ values (1::bigint) $$,
  'membro ativo lê somente avatar relacionado ativo'
);
select lives_ok(
  $$
    insert into storage.objects (bucket_id, name) values (
      'receipts',
      '22000000-0000-4000-8000-000000000001/42000000-0000-4000-8000-000000000001/member-copy.pdf'
    )
  $$,
  'criador autorizado da movimentação anexa comprovante'
);

select set_config('request.jwt.claim.sub', '12000000-0000-4000-8000-000000000003', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"12000000-0000-4000-8000-000000000003","role":"authenticated","email":"storage-removed@fluxivo.test"}',
  true
);

select results_eq(
  $$ select count(*)::bigint from storage.objects where bucket_id = 'receipts' $$,
  $$ values (0::bigint) $$,
  'ex-membro perde imediatamente o acesso a comprovantes'
);
select results_eq(
  $$ select count(*)::bigint from storage.objects where bucket_id = 'space-images' $$,
  $$ values (0::bigint) $$,
  'ex-membro perde imediatamente o acesso à imagem do Espaço'
);
select results_eq(
  $$ select count(*)::bigint from storage.objects where bucket_id = 'avatars' $$,
  $$ values (1::bigint) $$,
  'ex-membro ainda lê o próprio avatar'
);

select set_config('request.jwt.claim.sub', '12000000-0000-4000-8000-000000000004', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"12000000-0000-4000-8000-000000000004","role":"authenticated","email":"storage-outsider@fluxivo.test"}',
  true
);

select results_eq(
  $$
    select count(*)::bigint
    from storage.objects
    where name like '22000000-0000-4000-8000-000000000001/%'
  $$,
  $$ values (0::bigint) $$,
  'usuário de outro Espaço não lê arquivos do Espaço A'
);
select throws_ok(
  $$
    insert into storage.objects (bucket_id, name) values (
      'space-images',
      '22000000-0000-4000-8000-000000000001/outsider.webp'
    )
  $$,
  '42501'::char(5),
  'new row violates row-level security policy for table "objects"',
  'usuário externo não grava imagem em outro Espaço'
);

select set_config('request.jwt.claim.sub', '12000000-0000-4000-8000-000000000001', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"12000000-0000-4000-8000-000000000001","role":"authenticated","email":"storage-owner@fluxivo.test"}',
  true
);

select lives_ok(
  $$
    select set_config('storage.allow_delete_query', 'true', true);
    delete from storage.objects
    where bucket_id = 'space-images'
      and name = '22000000-0000-4000-8000-000000000001/cover.webp'
  $$,
  'Responsável remove o objeto privado autorizado'
);

reset role;

select * from finish();
rollback;
