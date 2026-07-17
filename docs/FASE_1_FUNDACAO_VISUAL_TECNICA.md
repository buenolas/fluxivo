# Fase 1 — Fundação visual e técnica

**Data de conclusão:** 15 de julho de 2026  
**Status:** concluída e validada  
**Fonte de verdade:** `docs/PLANO_COMPLETO_DE_IMPLEMENTACAO_FLUXIVO.md`

## Objetivo e limite

Esta fase entrega uma aplicação navegável com design system e pipeline de fundação verdes. Ela não implementa regras de domínio no banco, autenticação real ou persistência. Nenhum código, migration, policy ou função do legado foi reutilizado.

O gate de Fase 1 foi encerrado somente após typecheck, lint, testes unitários, build, E2E, acessibilidade e inspeção manual no Chromium passarem. O gate de banco/RLS começa na Fase 2 e não foi simulado ou marcado artificialmente como aprovado nesta fase.

## Escopo entregue

### Fundação técnica

- Next.js `16.2.10` com App Router, React `19.2.7` e TypeScript `6.0.3` em modo estrito;
- Node.js `24.16.0` e npm `11.13.0` fixados, dependências com versões exatas e lockfile;
- Tailwind CSS `4.3.2` com tokens semânticos do Fluxivo;
- layouts separados para páginas públicas, autenticação demonstrativa e produto;
- Server Components como padrão; Client Components limitados a interações que exigem estado ou APIs do navegador;
- estados globais e segmentados de loading, erro e não encontrado;
- CI no GitHub Actions com instalação reproduzível por `npm ci`.

### Identidade e componentes

- Inter e JetBrains Mono carregadas localmente a partir do kit oficial;
- paleta, tipografia, espaçamento, foco visível e redução de movimento alinhados ao plano;
- primitives acessíveis Radix/shadcn tematizadas para o Fluxivo;
- Phosphor como biblioteca funcional de ícones da interface;
- logotipos aprovados publicados em `public/brand/logos`;
- favicon, Apple Touch e ícones PWA derivados deterministicamente do símbolo oficial, com variantes comuns e `maskable` dentro da zona segura.

O gerador shadcn não tem configuração nativa para Phosphor. Portanto, qualquer componente adicionado futuramente pelo gerador deve ter seus ícones revisados e convertidos para Phosphor antes de passar pelo gate de código.

### Experiência navegável

Foram implementadas as rotas públicas `/`, `/privacidade` e `/termos`; as experiências demonstrativas `/login`, `/cadastro`, `/recuperar-senha` e `/convites/[token]`; e a estrutura de produto prevista no plano:

- `/espacos` e `/espacos/novo`;
- `/espacos/[id]`;
- `/espacos/[id]/orcamento`;
- `/espacos/[id]/movimentacoes`;
- `/espacos/[id]/participantes`;
- `/espacos/[id]/historico`;
- `/espacos/[id]/configuracoes`;
- `/perfil` e `/notificacoes`.

O shell usa sidebar persistente no desktop, navegação recolhível no tablet e barra inferior com sheet de rotas secundárias no mobile. A listagem de Espaços cobre estados demonstrativos de carregamento, vazio, erro recuperável, convite pendente, ativos e finalizados/arquivados.

Todos os dados e ações de produto da Fase 1 são identificados como protótipo. Os formulários de autenticação permanecem desabilitados para evitar a falsa impressão de integração real.

### PWA inicial

- manifesto em português com nome, cores, escopo e quatro ícones `192x192`/`512x512`, comuns e `maskable`;
- service worker registrado somente em produção;
- fallback offline explícito e aviso de nova versão;
- cache restrito ao shell offline, ativos estáticos de `_next/static` e ativos públicos da marca;
- nenhuma requisição `POST`, API, Auth, Supabase, resposta personalizada ou mutação financeira entra no cache;
- nenhum rascunho financeiro é persistido offline.

## Evidências dos gates

Resultados observados na validação final local:

| Gate | Comando ou verificação | Resultado |
|---|---|---|
| Dependências | `npm ls --all --json` | concluído sem dependências inválidas |
| Vulnerabilidades | `npm audit` | 0 vulnerabilidades conhecidas |
| TypeScript | `npm run typecheck` | passou, código de saída 0 |
| Lint | `npm run lint` | passou, código de saída 0 e zero warnings |
| Unidade | `npm run test:unit` | 4 arquivos e 13 testes passaram |
| Build | `npm run build` | build de produção passou |
| E2E | `npm run test:e2e -- tests/e2e/foundation.spec.ts` | 29 de 29 testes passaram |
| Acessibilidade | `npm run test:a11y` | 7 de 7 testes passaram, sem violações axe WCAG A/AA nas páginas auditadas |
| Chromium manual | inspeção da landing, produto e 404 contextual | passou sem `pageerror`, erro de hidratação ou rolagem horizontal indevida |

A inspeção manual confirmou, em particular:

- landing com resposta HTTP 200 e sem overflow;
- shell de produto com resposta HTTP 200, diálogo mobile nomeado de forma acessível e data demonstrativa consistente em `21/07/2026`;
- Espaço inexistente com resposta HTTP 404 e `h1` contextual;
- ausência de erros de console relevantes e de hidratação nos fluxos verificados.

A suíte E2E também valida rotas públicas e de produto, navegação por identificador do Espaço, navegação mobile, estados de Meus Espaços, 404, manifesto/ícones PWA e ausência de overflow em 360, 768, 1024 e 1440 px. A suíte de acessibilidade cobre páginas centrais, menu mobile aberto, skip link/foco visível e navegação por teclado.

## Pipeline da fase

O workflow `.github/workflows/ci.yml` executa, para a fundação:

```text
npm ci → audit crítico → typecheck → lint → unit → build → e2e → accessibility
```

O passo de auditoria executa `npm audit --audit-level=critical`, bloqueando vulnerabilidades críticas conhecidas. O pipeline completo definido no plano inclui `database/RLS` entre unidade e build. Esse passo será acrescentado na Fase 2, quando houver migrations e políticas reais a testar. Até lá, a CI registra explicitamente a ausência do gate em vez de produzir um falso resultado verde.

## Itens adiados explicitamente para a Fase 2

- baseline nova do banco, construída por migrations locais e sem reaproveitamento do legado;
- reset autorizado somente do schema de aplicação vazio do projeto Supabase, após a baseline local passar em seus testes;
- tabelas, constraints, funções privadas, grants mínimos e RLS em todas as superfícies expostas;
- testes SQL/pgTAP de isolamento entre Espaços, papéis, invariantes e auditoria;
- Supabase Auth por e-mail/senha e Google;
- clientes Supabase browser/server, atualização de cookies, callback OAuth/PKCE em `/auth/callback` e proteção das rotas;
- validação server-side de identidade e associação em toda leitura ou mutação;
- tipos de banco gerados a partir da baseline;
- substituição progressiva dos dados demonstrativos e formulários desabilitados por leituras e ações reais somente depois que Auth e RLS estiverem verdes.

Credenciais Supabase e Google não são necessárias nem usadas pela Fase 1. Elas devem existir apenas em arquivos locais ou nos provedores de ambiente quando a Fase 2 começar; nenhuma chave secreta pode ser versionada ou exposta ao navegador.

Brevo, e-mails reais, Storage, operações financeiras, dashboard de dados reais, observabilidade e deploy de produção permanecem nas fases determinadas pelo plano. Não há decisão de produto em aberto para iniciar a Fase 2.
