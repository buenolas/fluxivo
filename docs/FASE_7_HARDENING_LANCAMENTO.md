# Fase 7 — Hardening e lançamento

Este checklist registra o estado verificável do release. O plano completo continua sendo a fonte de verdade.

## Gates técnicos concluídos

- build otimizado do Next.js aprovado;
- TypeScript estrito e ESLint sem warnings;
- 126 testes unitários aprovados;
- 143 testes SQL/pgTAP aprovados, incluindo matriz RLS e Storage privado;
- lint dos schemas `public` e `private` sem warnings;
- jornadas E2E das Fases 3–6 aprovadas;
- responsividade validada em 360, 768, 1024 e 1440 px;
- 7 audits axe WCAG A/AA aprovados;
- migrations aplicadas ao Supabase remoto e Edge Functions de e-mail publicadas;
- advisor remoto de segurança sem apontamentos críticos.

## Controles de operação

- convites e eventos transacionais entram no outbox antes da tentativa de envio;
- tokens de convite não são persistidos no payload transacional;
- falha do provedor mantém estado recuperável e permite nova tentativa;
- e-mails reais ficam desabilitados com aviso explícito quando os segredos Brevo não existem;
- service worker limita o cache a recursos públicos seguros;
- comprovantes permanecem em bucket privado e passam pelas políticas RLS.

## Pendências externas que bloqueiam o release público

- [ ] configurar `BREVO_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME`, `APP_URL`, `SEND_EMAIL_HOOK_SECRET` e `BREVO_WEBHOOK_TOKEN` nos secrets do Supabase;
- [ ] ativar o Auth Send Email Hook e o webhook transacional Brevo com autenticação;
- [ ] confirmar envio real e recebimento dos templates de convite, papel, remoção e objetivo alcançado;
- [ ] obter revisão jurídica da retenção de comprovantes e anonimização prevista no plano;
- [ ] executar o piloto fechado com usuários e registrar aceite/correções;
- [ ] publicar staging na conta de hospedagem, configurar variáveis/redirects e executar smoke test remoto;
- [ ] aprovar a promoção do artefato validado para produção;
- [ ] habilitar monitoramento externo ou registrar formalmente a operação inicial apenas com logs do provedor.

Nenhum item pendente deve ser marcado como concluído por inferência. O MVP público só pode ser declarado lançado após evidência de todos eles.
