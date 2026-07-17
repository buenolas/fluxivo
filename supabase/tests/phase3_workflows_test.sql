begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '16000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'owner.phase3@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Responsavel Fase 3"}', now(), now()
  ),
  (
    '00000000-0000-0000-8000-000000000000',
    '16000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'guest.phase3@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Convidada Fase 3"}', now(), now()
  ),
  (
    '00000000-0000-0000-8000-000000000000',
    '16000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'wrong.phase3@fluxivo.test', '', now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Email Incorreto"}', now(), now()
  );

create temporary table phase3_context (
  space_id uuid,
  invitation_id uuid,
  token text,
  first_token_hash text
);
grant select, insert, update on phase3_context to authenticated;
grant select on phase3_context to anon;

select set_config('request.jwt.claim.sub', '16000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000001","role":"authenticated","email":"owner.phase3@fluxivo.test"}',
  true
);
set local role authenticated;

insert into phase3_context (space_id)
select public.create_space('Espaco seguro da Fase 3', 250000, 'brl');

with created as (
  select *
  from public.create_invitation(
    (select space_id from phase3_context),
    ' Guest.Phase3@Fluxivo.Test ',
    'collaborator'
  )
)
update phase3_context as context
set invitation_id = created.invitation_id,
    token = created.token
from created;

select ok(
  (select token ~ '^[0-9a-f]{64}$' from phase3_context),
  'convite retorna token criptograficamente aleatorio e seguro para URL'
);

reset role;

update phase3_context
set first_token_hash = (
  select token_hash
  from public.invitations
  where id = phase3_context.invitation_id
);

select is(
  (select email::text from public.invitations where id = (select invitation_id from phase3_context)),
  'guest.phase3@fluxivo.test',
  'e-mail do convite e normalizado antes da persistencia'
);

select is(
  (
    select count(*)::bigint
    from private.email_outbox
    where invitation_id = (select invitation_id from phase3_context)
  ),
  1::bigint,
  'criacao do convite persiste outbox de teste'
);

select is(
  (
    select count(*)::bigint
    from private.email_outbox
    where invitation_id = (select invitation_id from phase3_context)
      and last_error is null
  ),
  1::bigint,
  'outbox nao persiste token nem segredo em campo de erro'
);

select is(
  (
    select count(*)::bigint
    from pg_policies
    where schemaname = 'private'
      and tablename = 'email_outbox'
      and policyname = 'email_outbox_deny_all'
  ),
  1::bigint,
  'outbox privado possui policy deny-all explicita'
);

set local role anon;
select is(
  (
    select state
    from public.get_invitation_preview((select token from phase3_context))
  ),
  'pending',
  'token valido permite visualizar somente a previa segura do convite'
);
select results_eq(
  $$ select count(*)::bigint from public.get_invitation_preview('token-invalido') $$,
  $$ values (0::bigint) $$,
  'token invalido nao revela convite'
);
reset role;

select set_config('request.jwt.claim.sub', '16000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000003","role":"authenticated","email":"wrong.phase3@fluxivo.test"}',
  true
);
set local role authenticated;
select throws_ok(
  format('select public.accept_invitation(%L)', (select token from phase3_context)),
  'P0001'::char(5),
  'INVITATION_EMAIL_MISMATCH',
  'conta com e-mail diferente nao aceita o convite'
);
reset role;

select set_config('request.jwt.claim.sub', '16000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000001","role":"authenticated","email":"owner.phase3@fluxivo.test"}',
  true
);
set local role authenticated;

with resent as (
  select * from public.resend_invitation((select invitation_id from phase3_context))
)
update phase3_context as context
set token = resent.token
from resent;

reset role;

select isnt(
  (select first_token_hash from phase3_context),
  (select token_hash from public.invitations where id = (select invitation_id from phase3_context)),
  'reenvio rotaciona o token armazenado somente como hash'
);

select is(
  (
    select count(*)::bigint
    from private.email_outbox
    where invitation_id = (select invitation_id from phase3_context)
  ),
  2::bigint,
  'reenvio persiste novo evento de outbox sem token'
);

select set_config('request.jwt.claim.sub', '16000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000002","role":"authenticated","email":"guest.phase3@fluxivo.test"}',
  true
);
set local role authenticated;

select is(
  (select count(*)::bigint from public.list_my_pending_invitations()),
  1::bigint,
  'destinataria lista o proprio convite pendente com nome do Espaco'
);

select lives_ok(
  format('select public.accept_invitation(%L)', (select token from phase3_context)),
  'destinataria aceita convite valido'
);

select lives_ok(
  format('select public.accept_invitation(%L)', (select token from phase3_context)),
  'aceite repetido e idempotente'
);

select is(
  (
    select count(*)::bigint
    from public.space_members
    where space_id = (select space_id from phase3_context)
      and user_id = '16000000-0000-4000-8000-000000000002'
      and role = 'collaborator'
      and removed_at is null
  ),
  1::bigint,
  'aceite cria uma unica associacao ativa no papel convidado'
);

reset role;

select set_config('request.jwt.claim.sub', '16000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"16000000-0000-4000-8000-000000000001","role":"authenticated","email":"owner.phase3@fluxivo.test"}',
  true
);
set local role authenticated;

select lives_ok(
  format(
    'select public.update_member_role(%L, %L)',
    (
      select id from public.space_members
      where space_id = (select space_id from phase3_context)
        and user_id = '16000000-0000-4000-8000-000000000002'
    ),
    'viewer'
  ),
  'Responsavel altera papel de participante'
);

select throws_ok(
  format(
    'select public.update_member_role(%L, %L)',
    (
      select id from public.space_members
      where space_id = (select space_id from phase3_context)
        and user_id = '16000000-0000-4000-8000-000000000001'
    ),
    'collaborator'
  ),
  'P0001'::char(5),
  'LAST_OWNER',
  'ultimo Responsavel nao pode ser rebaixado'
);

select lives_ok(
  format(
    'select public.transition_space_status(%L, %L)',
    (select space_id from phase3_context),
    'active'
  ),
  'Responsavel ativa Espaco em planejamento'
);

reset role;

select ok(
  exists (
    select 1 from public.audit_events
    where space_id = (select space_id from phase3_context)
      and action = 'space.activated'
  ),
  'transicao de status e registrada na auditoria'
);

select * from finish();
rollback;
