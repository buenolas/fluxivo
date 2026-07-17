# Fluxivo

Aplicação web para grupos organizarem objetivos financeiros em comum. O documento [Plano Completo de Implementação](docs/PLANO_COMPLETO_DE_IMPLEMENTACAO_FLUXIVO.md) é a fonte de verdade do produto e da execução por fases.

## Estado atual

As Fases 0–6 estão implementadas: autenticação SSR, Espaços isolados por RLS, convites e papéis, orçamento, movimentações, comprovantes privados, dashboard, auditoria legível, notificações, preferências, PWA e e-mails transacionais via Supabase Edge Functions.

A Fase 7 está tecnicamente validada localmente. A liberação pública depende dos itens externos registrados em [Fase 7 — checklist de release](docs/FASE_7_HARDENING_LANCAMENTO.md): credenciais Brevo/domínio remetente, revisão jurídica de retenção/LGPD, teste do piloto e autorização da conta de hospedagem.

## Requisitos

- Node.js `24.16.0`;
- npm `11.13.0`;
- Docker Desktop e Supabase CLI para banco, RLS e Storage locais;
- Chromium do Playwright para os testes de navegador.

As versões são fixadas em `.nvmrc`, `.node-version`, `package.json` e `package-lock.json`.

## Configuração local

```bash
npm ci
cp .env.example .env.local
npm run dev
```

No PowerShell, copie o arquivo de ambiente com:

```powershell
Copy-Item .env.example .env.local
```

O Next.js usa `.env.local`. Para o Google OAuth da stack Supabase local, copie
`GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` também para um `.env` na raiz. Os
segredos das Edge Functions locais ficam em `supabase/functions/.env`; todos
esses arquivos são ignorados pelo Git.

A aplicação fica disponível em [http://localhost:3000](http://localhost:3000). Execute `npm run db:start` antes do servidor e configure a URL e a chave publicável exibidas pelo Supabase local.

## Variáveis de ambiente

O arquivo `.env.example` contém somente nomes e valores públicos de exemplo. Use `.env.local` para valores locais e nunca versione segredos.

| Variável | Exposição | Fase de uso |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | navegador | origem canônica e redirects |
| `NEXT_PUBLIC_SUPABASE_URL` | navegador | API do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | navegador | chave publicável/anon |
| `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED` | navegador | `true` somente com Google configurado |
| `SUPABASE_SECRET_KEY` | somente servidor | rotinas administrativas autorizadas |
| `GOOGLE_CLIENT_ID` | configuração OAuth | provedor Google no Supabase |
| `GOOGLE_CLIENT_SECRET` | somente servidor | provedor Google no Supabase |
| `EMAIL_DELIVERY_ENABLED` | servidor Next.js | habilita invocação das funções de entrega |
| `BREVO_API_KEY` | Edge Function | API transacional Brevo |
| `EMAIL_FROM` | Edge Function | remetente verificado (`fluxivo@bubassoftware.com.br`) |
| `EMAIL_FROM_NAME` | Edge Function | nome público do remetente (`Fluxivo`) |
| `APP_URL` | Edge Function | origem HTTPS usada nos links de e-mail |
| `SEND_EMAIL_HOOK_SECRET` | Edge Function | assinatura do Auth Send Email Hook |
| `BREVO_WEBHOOK_TOKEN` | Edge Function | autenticação Bearer do webhook de entrega |

Somente variáveis deliberadamente públicas usam o prefixo `NEXT_PUBLIC_`. Chaves secretas não podem chegar a Client Components, logs, bundles ou commits.

## Comandos

| Comando | Finalidade |
|---|---|
| `npm run dev` | servidor local de desenvolvimento |
| `npm run build` | build de produção |
| `npm run start` | servidor do build de produção |
| `npm run typecheck` | validação TypeScript estrita |
| `npm run lint` | ESLint sem warnings permitidos |
| `npm run test:unit` | testes Vitest |
| `npm run test:db` | testes pgTAP de schema, invariantes, RLS e Storage |
| `npm run db:lint` | lint dos schemas `public` e `private` |
| `npm run test:e2e` | suíte Playwright |
| `npm run test:a11y` | verificações WCAG A/AA com axe |
| `npm run icons:generate` | regenera derivados aprovados de favicon e PWA |

Na primeira execução dos testes de navegador, instale o Chromium com `npx playwright install chromium`.

## Produção

1. aplique as migrations ao projeto Supabase de produção e execute os advisors;
2. configure Site URL e Redirect URLs HTTPS, além do provedor Google;
3. publique as Edge Functions e defina `BREVO_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME`, `APP_URL`, `SEND_EMAIL_HOOK_SECRET` e `BREVO_WEBHOOK_TOKEN` com `supabase secrets set`;
4. ative o HTTPS Send Email Hook apontando para `send-auth-email` e configure o webhook transacional Brevo apontando para `brevo-webhook` com autenticação Bearer;
5. configure as variáveis públicas e privadas no provedor Next.js;
6. publique primeiro em preview/staging, rode os testes e promova o mesmo artefato;
7. faça o smoke test e revise logs/erros antes de aprovar o release.

Segredos nunca devem ser enviados ao navegador, gravados em logs ou versionados. O service worker não armazena respostas autenticadas, APIs, Supabase nem rascunhos financeiros.
