# Configuração de e-mail do Fluxivo

O Fluxivo usa Brevo para convites, eventos transacionais e mensagens do Supabase Auth. Nenhuma chave deve ser versionada.

## Aplicação Next.js

Defina no ambiente do servidor:

```text
EMAIL_DELIVERY_ENABLED=true
NEXT_PUBLIC_APP_URL=https://<dominio-do-fluxivo>
```

Quando `EMAIL_DELIVERY_ENABLED` não for `true`, o convite continua sendo persistido e a interface oferece o link individual, mas nenhuma chamada ao provedor é feita.

## Edge Functions e Auth

Para convites locais, copie `supabase/functions/.env.example` para o arquivo
ignorado `supabase/functions/.env`, preencha as credenciais reais e execute
`npm run email:functions`. O comando valida `BREVO_API_KEY`, `EMAIL_FROM`,
`APP_URL` e o segredo do hook sem imprimir valores.
Em outro terminal, inicie o Next.js com
`EMAIL_DELIVERY_ENABLED=true` em `.env.local`.

Mensagens do Auth, convites e mensagens transacionais passam pelas Edge Functions
e pela API Brevo. O Mailpit não participa desse fluxo.

Configure como secrets do projeto Supabase:

```text
BREVO_API_KEY
EMAIL_FROM
EMAIL_FROM_NAME
APP_URL
SEND_EMAIL_HOOK_SECRET
BREVO_WEBHOOK_TOKEN
```

`APP_URL` é a origem pública da aplicação. Os links de autenticação apontam
para `/auth/confirm`, onde o servidor valida o hash com o Supabase, grava a
sessão em cookies e aplica somente redirecionamentos internos permitidos.
Endereços internos como `kong`, `host.docker.internal` ou nomes de containers
nunca devem aparecer nos links enviados.

Depois, publique as funções `send-invitation-email`, `send-transactional-email`, `send-auth-email` e `brevo-webhook`. O Send Email Hook do Auth deve apontar para `send-auth-email`; o webhook Brevo deve usar Bearer token e apontar para `brevo-webhook`.

## Validação operacional

1. Criar convite para uma caixa de teste.
2. Confirmar `delivered: true` na função e `provider_message_id` no outbox.
3. Confirmar recebimento e links de convite, recuperação e confirmação de conta.
4. Confirmar evento de entrega no webhook Brevo.
5. Simular falha e confirmar que o convite permanece reenviável.

Sem esses cinco sinais, e-mail não deve ser marcado como concluído no checklist de release.
