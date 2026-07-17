begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  '17000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'owner.phase6@fluxivo.test', '', now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Responsável Fase 6"}', now(), now()
), (
  '00000000-0000-0000-0000-000000000000',
  '17000000-0000-4000-8000-000000000002',
  'authenticated', 'authenticated', 'member.phase6@fluxivo.test', '', now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Participante Fase 6"}', now(), now()
);

create temporary table phase6_context (
  invitation_id uuid,
  outbox_id bigint,
  token text
);
grant select, insert, update on phase6_context to authenticated, service_role;

select set_config('request.jwt.claim.sub', '17000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claims', '{"sub":"17000000-0000-4000-8000-000000000001","role":"authenticated","email":"owner.phase6@fluxivo.test"}', true);
set local role authenticated;

with space as (
  select public.create_space('E-mail Fase 6', 50000, 'BRL') as id
), invitation as (
  select invitation_id, token
  from space, lateral public.create_invitation(space.id, 'guest.phase6@fluxivo.test', 'viewer')
)
insert into phase6_context (invitation_id, token)
select invitation_id, token from invitation;

update phase6_context
set outbox_id = public.get_invitation_email_outbox(invitation_id);

select is(
  (select event_type from public.prepare_invitation_email(
    (select outbox_id from phase6_context),
    (select token from phase6_context)
  )),
  'invitation.created',
  'Responsável prepara somente o e-mail persistido do próprio convite'
);

select throws_ok(
  format(
    'select * from public.prepare_invitation_email(%s, %L)',
    (select outbox_id from phase6_context),
    'token-incorreto-com-comprimento-suficiente-00000000000000000000000000000000'
  ),
  'P0001'::char(5),
  'INVITATION_INVALID',
  'token incorreto nunca prepara entrega'
);

reset role;

select is(
  (select attempts from private.email_outbox where id = (select outbox_id from phase6_context)),
  1,
  'tentativa é registrada para observabilidade'
);

select ok(
  not has_function_privilege('authenticated', 'public.finish_invitation_email(bigint,boolean,text,text)', 'EXECUTE'),
  'usuário autenticado não pode forjar conclusão do provedor'
);

select set_config('request.jwt.claim.role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;

select lives_ok(
  format(
    'select public.finish_invitation_email(%s, true, %L, null)',
    (select outbox_id from phase6_context),
    'brevo-message-id'
  ),
  'somente serviço privilegiado conclui entrega'
);

reset role;

select results_eq(
  $$
    select status, provider_message_id, attempts
    from private.email_outbox
    where id = (select outbox_id from phase6_context)
  $$,
  $$ values ('sent', 'brevo-message-id', 1) $$,
  'outbox preserva estado, identificador do provedor e tentativas'
);

insert into public.space_members (space_id, user_id, display_name_snapshot, role)
select i.space_id, '17000000-0000-4000-8000-000000000002', 'Participante Fase 6', 'viewer'
from public.invitations as i where i.id = (select invitation_id from phase6_context);

select set_config('request.jwt.claim.sub', '17000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claims', '{"sub":"17000000-0000-4000-8000-000000000001","role":"authenticated","email":"owner.phase6@fluxivo.test"}', true);
set local role authenticated;

select public.update_member_role(
  (select sm.id from public.space_members as sm where sm.user_id = '17000000-0000-4000-8000-000000000002'),
  'collaborator'
);
select public.transition_space_status(
  (select i.space_id from public.invitations as i where i.id = (select invitation_id from phase6_context)),
  'active'
);
insert into public.transactions (
  space_id, type, status, amount_cents, description, payment_method,
  contributor_member_id, created_by
)
select
  i.space_id, 'income', 'confirmed', 50000, 'Meta Fase 6', 'pix', sm.id,
  '17000000-0000-4000-8000-000000000001'
from public.invitations as i
join public.space_members as sm on sm.space_id = i.space_id and sm.user_id = '17000000-0000-4000-8000-000000000002'
where i.id = (select invitation_id from phase6_context);
select public.remove_member(
  (select sm.id from public.space_members as sm where sm.user_id = '17000000-0000-4000-8000-000000000002')
);

reset role;

select results_eq(
  $$
    select event_type, count(*)::bigint
    from private.email_outbox
    where event_type in ('member.role_changed', 'space.achieved', 'member.removed')
      and space_id = (
        select i.space_id
        from public.invitations as i
        where i.id = (select invitation_id from phase6_context)
      )
    group by event_type
    order by event_type
  $$,
  $$ values
    ('member.removed', 1::bigint),
    ('member.role_changed', 1::bigint),
    ('space.achieved', 2::bigint)
  $$,
  'papel, remoção e objetivo alcançado são persistidos antes do envio'
);

select ok(
  not exists (
    select 1 from private.email_outbox
    where payload::text ~* '(token|secret|password)'
      and event_type not like 'invitation.%'
  ),
  'payload transacional não contém tokens nem segredos'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'public.record_email_delivery(text,text,bigint,uuid,text,text)',
    'EXECUTE'
  ),
  'authenticated cannot register provider deliveries'
);

select set_config('request.jwt.claim.role', 'service_role', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;

select lives_ok(
  format(
    'select public.record_email_delivery(%L, %L, %s, null, %L, %L)',
    'brevo-tracking-message-id',
    'outbox',
    (select outbox_id from phase6_context),
    'guest.phase6@fluxivo.test',
    'invitation.created'
  ),
  'service records Brevo acceptance in private storage'
);

select public.record_email_delivery_event(
  'brevo-tracking-message-id', 'sent', '2026-07-17 10:00:00+00', null
);
select public.record_email_delivery_event(
  'brevo-tracking-message-id', 'delivered', '2026-07-17 10:02:00+00', null
);
select public.record_email_delivery_event(
  'brevo-tracking-message-id', 'deferred', '2026-07-17 10:01:00+00', 'late event'
);
select public.record_email_delivery_event(
  'brevo-tracking-message-id', 'delivered', '2026-07-17 10:02:00+00', null
);

reset role;

select results_eq(
  $$
    select status, delivered_at, last_event_at
    from private.email_deliveries
    where provider_message_id = 'brevo-tracking-message-id'
  $$,
  $$ values (
    'delivered',
    '2026-07-17 10:02:00+00'::timestamptz,
    '2026-07-17 10:02:00+00'::timestamptz
  ) $$,
  'older events do not downgrade delivered status'
);

select is(
  (
    select count(*)
    from private.email_delivery_events as events
    join private.email_deliveries as deliveries on deliveries.id = events.delivery_id
    where deliveries.provider_message_id = 'brevo-tracking-message-id'
  ),
  3::bigint,
  'duplicate webhook events are idempotent'
);

select * from finish();
rollback;
