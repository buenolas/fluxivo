create policy email_outbox_deny_all
on private.email_outbox
for all
to public
using (false)
with check (false);

comment on policy email_outbox_deny_all on private.email_outbox is
  'Outbox acessivel somente por funcoes privadas SECURITY DEFINER; nenhum papel de aplicacao tem acesso direto.';

