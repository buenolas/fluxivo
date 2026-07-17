# Fluxivo — Plano Completo de Implementação

**Versão:** 1.2  
**Data:** 15 de julho de 2026  
**Status:** fonte de verdade aprovada para nova implementação  
**Produto:** organização financeira colaborativa por objetivos

---

## 1. Finalidade deste documento

Este documento é a fonte de verdade para reconstruir o Fluxivo do zero. Ele consolida as decisões de produto, regras de negócio, arquitetura, banco de dados, segurança, experiência, identidade visual, integrações, testes e etapas de entrega.

A implementação nova não deve assumir que o código atualmente existente no diretório está correto ou completo. O kit de marca localizado em `output/Fluxivo_Kit_de_Marca_2026` permanece como referência visual oficial. Qualquer código anterior deve ser arquivado ou removido somente com autorização explícita do proprietário.

O documento foi escrito para permitir que outra pessoa ou agente implemente o produto sem precisar decidir regras centrais durante o desenvolvimento.

---

## 2. Visão do produto

O Fluxivo é um aplicativo para grupos organizarem objetivos financeiros em comum. Cada grupo utiliza um **Espaço** para planejar o custo do objetivo, acompanhar contribuições, registrar gastos e manter todos informados sobre o andamento.

> **Todo mundo contribui. Todo mundo acompanha. O objetivo fica mais perto.**

O Fluxivo não administra a vida financeira pessoal dos participantes e não movimenta dinheiro. Pix, transferências, pagamentos e recebimentos continuam acontecendo fora da plataforma. O produto registra, organiza e torna o processo transparente.

### 2.1 Problema resolvido

Grupos que organizam viagens, festas, presentes coletivos, eventos, reformas ou projetos normalmente espalham informações entre conversas, planilhas e comprovantes. Isso dificulta responder:

- Quanto já foi arrecadado?
- Quanto já foi gasto?
- Quanto ainda falta?
- Quem contribuiu e quanto?
- Quais despesas estavam previstas?
- Quem alterou uma informação?

### 2.2 Proposta de valor

Centralizar em um Espaço compartilhado:

- meta financeira;
- orçamento detalhado;
- entradas e saídas;
- contribuições por participante;
- comprovantes;
- histórico auditável;
- indicadores simples e compreensíveis.

### 2.3 Exemplos de uso

- viagem em grupo;
- festa de formatura;
- presente coletivo;
- churrasco ou encontro;
- vaquinha para projeto;
- reforma de área comum;
- evento comunitário ou religioso;
- campeonato ou atividade de time.

---

## 3. Princípios do produto

1. **Um Espaço, um objetivo:** dados, membros e permissões são isolados por Espaço.
2. **Transparência:** alterações financeiras relevantes são auditadas.
3. **Clareza antes de complexidade:** poucos indicadores, linguagem direta e próximos passos visíveis.
4. **Registro, não pagamento:** o Fluxivo não recebe, guarda ou transfere dinheiro.
5. **Segurança por padrão:** acesso depende de autenticação, associação ativa e políticas de banco.
6. **Sem exclusão silenciosa:** registros financeiros são cancelados ou arquivados, nunca apagados pelo usuário.
7. **Mobile first:** todos os fluxos principais funcionam bem no celular.
8. **Acessibilidade:** estados nunca dependem apenas de cor; contraste e navegação por teclado são obrigatórios.

---

## 4. Escopo

### 4.1 MVP incluído

- cadastro com e-mail e senha;
- login com Google;
- confirmação e recuperação de e-mail;
- perfil básico do usuário;
- criação e edição de Espaços;
- convite nominal por e-mail;
- participantes e três papéis de acesso;
- meta principal;
- itens de orçamento;
- entradas e saídas;
- status financeiro;
- contribuições por participante ou contribuinte externo;
- comprovantes em imagem ou PDF;
- dashboard do Espaço;
- planejado versus realizado;
- histórico e auditoria;
- alertas dentro do produto;
- e-mails transacionais;
- finalização, arquivamento e reabertura;
- PWA responsiva e instalável;
- documentação de configuração e operação.

### 4.2 Fora do MVP

- integração bancária ou Open Finance;
- Pix ou carteira dentro do aplicativo;
- custódia de valores;
- cartão, salário ou orçamento financeiro pessoal;
- divisão automática avançada de contas;
- chat interno;
- múltiplas moedas dentro do mesmo Espaço;
- conversão cambial;
- relatórios contábeis ou fiscais;
- planos pagos e cobrança recorrente;
- marketplace, fornecedores ou descoberta pública de Espaços;
- aplicativo nativo para iOS ou Android;
- dashboard consolidado da vida financeira do usuário.

---

## 5. Usuários, papéis e permissões

### 5.1 Usuário

Uma conta global do Fluxivo. O usuário pode participar de vários Espaços com papéis diferentes. Informações mínimas:

- nome;
- e-mail autenticado;
- avatar opcional;
- preferências de notificação;
- data de criação e última atualização.

### 5.2 Associação ao Espaço

O papel pertence à associação entre usuário e Espaço, não ao usuário global.

| Capacidade | Responsável | Colaborador | Visualizador |
|---|:---:|:---:|:---:|
| Visualizar dashboard e dados | Sim | Sim | Sim |
| Registrar entrada ou saída | Sim | Sim | Não |
| Editar/cancelar lançamento próprio | Sim | Sim | Não |
| Editar/cancelar lançamento de outra pessoa | Sim | Não | Não |
| Gerenciar orçamento | Sim | Não | Não |
| Alterar meta e configurações | Sim | Não | Não |
| Convidar ou remover participantes | Sim | Não | Não |
| Alterar papéis | Sim | Não | Não |
| Finalizar, arquivar ou reabrir | Sim | Não | Não |
| Consultar auditoria | Sim | Sim | Sim |

### 5.3 Regras de responsabilidade

- Um Espaço pode ter vários Responsáveis.
- O criador é incluído automaticamente como primeiro Responsável.
- O último Responsável ativo não pode sair, ser removido nem rebaixado.
- Para sair, o último Responsável deve promover outra pessoa. Arquivar o Espaço não cria exceção para saída, remoção ou rebaixamento do último Responsável.
- Um membro removido perde acesso imediatamente, mas seu nome e participação histórica permanecem preservados.
- Convites concedem inicialmente os papéis Colaborador ou Visualizador. A promoção para Responsável acontece depois do aceite, por um Responsável existente.

---

## 6. Regras de negócio

### 6.1 Espaço

Campos funcionais:

- nome obrigatório, de 2 a 100 caracteres;
- descrição opcional, até 1.000 caracteres;
- ícone ou imagem opcional;
- meta total obrigatória e positiva;
- moeda ISO 4217;
- data prevista opcional;
- status;
- criador;
- datas de criação e atualização.

Regras:

- O MVP usa uma única moeda por Espaço.
- A moeda não pode ser alterada depois do primeiro lançamento financeiro.
- Dados de Espaços diferentes nunca podem ser associados entre si.
- Finalizados e arquivados ficam somente leitura.
- Reabertura retorna o Espaço a `Em andamento` e gera evento de auditoria.
- Durante `Planejamento`, somente movimentações com status `Previsto` podem ser criadas ou editadas. A passagem para `Em andamento` é manual e exclusiva de Responsável.

### 6.2 Ciclo de status do Espaço

| Estado | Entrada | Saída permitida |
|---|---|---|
| Planejamento | criação | Em andamento ou Arquivado |
| Em andamento | ação manual ou reabertura | Objetivo alcançado, Finalizado ou Arquivado |
| Objetivo alcançado | entradas confirmadas atingem a meta | Em andamento, Finalizado ou Arquivado |
| Finalizado | ação manual do Responsável | Em andamento por reabertura |
| Arquivado | ação manual do Responsável | Em andamento por reabertura |

Regras automáticas:

- `Objetivo alcançado` ocorre quando entradas confirmadas são maiores ou iguais à meta.
- Se uma correção ou cancelamento reduzir as entradas confirmadas abaixo da meta, o estado volta automaticamente para `Em andamento`.
- Atingir a meta não finaliza o Espaço automaticamente.

### 6.3 Meta e orçamento

- A meta representa o custo global previsto do objetivo.
- Cada Espaço possui uma meta principal.
- As antigas “submetas” são implementadas como **itens de orçamento**, evitando duplicar conceitos.
- Um item possui nome, valor planejado, data-alvo opcional e estado de arquivamento.
- Toda saída deve estar vinculada a um item de orçamento.
- A soma dos itens pode divergir da meta.
- A divergência não bloqueia o salvamento, mas gera alerta claro com a diferença.
- Itens usados por lançamentos não são excluídos: são arquivados.

### 6.4 Movimentações

Tipos:

- `Entrada`: dinheiro adicionado ao objetivo.
- `Saída`: gasto relacionado ao objetivo.

Status:

- `Previsto`: planejamento futuro sem compromisso confirmado;
- `Pendente`: aconteceu ou está em processamento, mas ainda não foi validado;
- `Confirmado`: valor oficial para indicadores;
- `Cancelado`: registro preservado que deixa de afetar totais.

Campos comuns:

- tipo;
- status;
- valor positivo em centavos;
- descrição;
- forma de pagamento;
- data prevista;
- data efetiva de confirmação;
- criador do registro;
- datas de criação e atualização;
- motivo de cancelamento quando aplicável.

Campos de entrada:

- participante contribuinte ou nome de contribuinte externo;
- os dois campos são mutuamente exclusivos.

Campos de saída:

- item de orçamento obrigatório;
- participante responsável pelo pagamento, quando aplicável.

Regras:

- Quem registrou e quem contribuiu são identidades diferentes.
- Um Responsável pode registrar contribuição feita por outra pessoa.
- Um Colaborador edita ou cancela somente lançamentos criados por ele.
- Um Responsável pode alterar qualquer lançamento do Espaço.
- Somente um Responsável pode confirmar lançamentos. Colaboradores criam lançamentos `Previstos` ou `Pendentes` e editam ou cancelam somente os próprios.
- Lançamentos confirmados podem ser editados, mas cada mudança guarda antes/depois na auditoria.
- Cancelar substitui exclusão.
- Confirmar preenche a data efetiva; a data prevista é preservada.
- Um lançamento jamais pode referenciar membro ou item de orçamento de outro Espaço.

### 6.5 Formas de pagamento

Valores iniciais controlados:

- Pix;
- transferência bancária;
- dinheiro;
- cartão;
- boleto;
- outro.

O campo é informativo e não dispara transação financeira.

### 6.6 Contribuições esperadas

- A cota esperada por participante é opcional e definida manualmente.
- Não existe divisão automática obrigatória no MVP.
- O sistema exibe esperado, confirmado e diferença.
- Um participante sem cota continua podendo contribuir.

### 6.7 Convites

- Convite nominal vinculado a um e-mail normalizado em minúsculas.
- Token individual, criptograficamente aleatório e armazenado somente como hash.
- Validade padrão de 7 dias.
- Estados: pendente, aceito, expirado e revogado.
- Um convite pode ser reenviado, revogado ou substituído.
- Somente a conta autenticada com o mesmo e-mail pode aceitar.
- O aceite cria ou reativa a associação ao Espaço.
- Aceites repetidos devem ser idempotentes.
- Link expirado ou revogado nunca concede acesso.

### 6.8 Comprovantes

- Opcionais por movimentação.
- Formatos permitidos: JPEG, PNG, WebP e PDF.
- Limite inicial: 10 MB por arquivo.
- Bucket privado.
- Caminho deve começar pelo identificador do Espaço.
- Somente membros ativos podem visualizar.
- Somente Responsável ou criador autorizado do lançamento pode anexar ou substituir.
- Arquivo e metadados precisam permanecer consistentes; falha em um lado deve desfazer ou limpar o outro.

### 6.9 Histórico e auditoria

Eventos mínimos:

- criação e alteração de Espaço;
- alteração de meta, moeda, data ou status;
- criação, edição e cancelamento de movimentação;
- criação e alteração de item de orçamento;
- convite criado, revogado, reenviado ou aceito;
- membro adicionado, removido ou com papel alterado;
- comprovante adicionado ou removido;
- finalização, arquivamento e reabertura.

Cada evento contém:

- Espaço;
- autor autenticado;
- entidade e identificador;
- ação;
- data e hora UTC;
- valores anteriores e novos em JSON, quando relevantes;
- metadados seguros, sem tokens ou segredos.

A auditoria é append-only. Usuários comuns não podem inserir, editar ou excluir eventos diretamente.

---

## 7. Cálculos oficiais

Todos os valores monetários são inteiros em centavos. Formatação ocorre somente na apresentação.

```text
Total recebido = soma das Entradas com status Confirmado
Total gasto = soma das Saídas com status Confirmado
Saldo atual = Total recebido - Total gasto
Falta arrecadar = máximo(Meta total - Total recebido, 0)
Progresso = Total recebido / Meta total × 100
Realizado do item = Saídas confirmadas vinculadas ao item
Diferença do item = Planejado do item - Realizado do item
Contribuição da pessoa = Entradas confirmadas atribuídas à pessoa
Diferença da cota = Cota esperada - Contribuição confirmada
```

Regras de apresentação:

- Progresso visual é limitado a 100%, mas o valor excedente é mostrado separadamente.
- Previsto e Pendente aparecem em projeções, nunca misturados aos totais oficiais.
- Cancelado não entra em total oficial nem projeção ativa.
- Gráficos devem informar período, moeda e se usam valores confirmados ou projetados.
- Datas são armazenadas em UTC quando possuem horário e apresentadas no fuso do usuário.

---

## 8. Arquitetura de informação e telas

### 8.1 Rotas públicas

- `/`: apresentação pública curta; usuários já autenticados são redirecionados para `/espacos`;
- `/login`: login por e-mail/senha e Google;
- `/cadastro`: criação de conta;
- `/recuperar-senha`;
- `/auth/callback`: conclusão de OAuth/PKCE;
- `/convites/[token]`: visualização e aceite protegido do convite;
- páginas de erro, privacidade e termos.

### 8.2 Área autenticada

- `/espacos`: Meus Espaços;
- `/espacos/novo`: criação;
- `/espacos/[id]`: dashboard;
- `/espacos/[id]/orcamento`;
- `/espacos/[id]/movimentacoes`;
- `/espacos/[id]/participantes`;
- `/espacos/[id]/historico`;
- `/espacos/[id]/configuracoes`;
- `/perfil`;
- `/notificacoes`.

### 8.3 Meus Espaços

Cada card mostra:

- nome e ícone;
- status;
- recebido versus meta;
- progresso;
- saldo atual;
- quantidade de participantes;
- alertas relevantes;
- data-alvo, quando existir.

Estados obrigatórios:

- carregamento;
- nenhum Espaço;
- erro recuperável;
- convite pendente;
- lista com espaços ativos;
- seção separada para finalizados/arquivados.

### 8.4 Dashboard do Espaço

Indicadores principais:

- meta total;
- total recebido;
- total gasto;
- saldo atual;
- falta arrecadar;
- percentual concluído.

Visualizações:

1. planejado versus realizado por item;
2. entradas e saídas ao longo do tempo;
3. contribuição por participante;
4. evolução da arrecadação;
5. despesas por item de orçamento.

O dashboard deve priorizar informações acionáveis. Alertas incluem:

- orçamento detalhado diferente da meta;
- item acima do planejado;
- convite expirando;
- lançamento pendente antigo;
- meta próxima do prazo;
- objetivo alcançado.

### 8.5 Responsividade

- Desktop: sidebar persistente e conteúdo em grid.
- Tablet: sidebar recolhível.
- Mobile: cabeçalho compacto, barra inferior para Visão, Orçamento e Movimentações e item Menu que abre um sheet com as rotas secundárias.
- Tabelas viram listas de cards no mobile.
- Ações principais ficam acessíveis sem rolagem horizontal.

---

## 9. Identidade visual e design system

O brandbook em `output/Fluxivo_Brandbook_2026.pdf` é a referência visual oficial.

### 9.1 Cores

| Token | Valor | Uso |
|---|---|---|
| Azul Profundo | `#061B49` | navegação, confiança e fundos institucionais |
| Azul Fluxo | `#126BFF` | ação primária, links e foco |
| Ciano Crescimento | `#16B7E8` | fluxo, dados e realces pontuais |
| Off White | `#F5F9FF` | fundo e respiro |
| Grafite | `#081225` | texto e dados |
| Slate | `#64748B` | texto secundário |
| Sucesso | `#18C78A` | confirmação e positivo |
| Alerta | `#F5B84B` | atenção e pendência |
| Erro | `#EF5B64` | falha, cancelamento e risco |

Ciano não deve ser cor dominante. Estados combinam cor, texto e ícone.

### 9.2 Tipografia

- Inter: títulos, navegação, formulários e texto.
- JetBrains Mono: valores, datas, IDs, percentuais e tabelas numéricas.
- Fontes devem ser carregadas localmente a partir do kit para evitar dependência externa e mudança de layout.

### 9.3 Composição

- grid de 12 colunas no desktop;
- unidade base de 8 px;
- 24–32 px entre blocos;
- 64–96 px entre grandes seções;
- bordas arredondadas de 12–20 px;
- sombras apenas para elevação funcional;
- uma ação visual dominante por tela;
- curvas e barras devem representar fluxo ou progresso, não decoração.

### 9.4 Voz

- clara;
- direta sem ser brusca;
- confiável;
- inteligente sem ser fria;
- acessível sem informalidade excessiva.

Mensagens de erro explicam o problema e o próximo passo.

---

## 10. Arquitetura técnica

### 10.1 Stack definida

- Next.js com App Router, TypeScript estrito e React;
- versão estável e corrigida de segurança no início da implementação;
- Node.js compatível com a versão escolhida, nunca abaixo do mínimo oficial;
- Tailwind CSS com tokens próprios da marca;
- componentes acessíveis baseados em Radix/shadcn, tematizados para o Fluxivo;
- Supabase Auth, PostgreSQL, Storage e Edge Functions;
- Vercel para aplicação web;
- Brevo API para e-mails transacionais e de autenticação;
- Vitest para unidades;
- Playwright para ponta a ponta;
- pgTAP ou testes SQL para RLS e invariantes do banco.

### 10.2 Estratégia Next.js

- Server Components são o padrão para leitura autenticada.
- Client Components ficam restritos a formulários interativos, gráficos e APIs do navegador.
- Server Actions tratam mutações internas do produto.
- Route Handlers tratam OAuth callback, webhooks e endpoints que precisem de HTTP explícito.
- `proxy.ts` atualiza cookies de autenticação; nunca é a única camada de autorização.
- Toda mutação revalida usuário e associação no servidor.
- SDKs que dependem de segredo são inicializados de forma lazy dentro de funções server-side.
- Dados personalizados não entram em cache compartilhado.
- `loading.tsx`, `error.tsx` e `not-found.tsx` são definidos por segmento relevante.

### 10.3 Estratégia Supabase

- Cliente browser com URL e chave publicável.
- Cliente server criado por requisição com cookies SSR.
- Identidade protegida com `getClaims()` ou `getUser()` conforme o caso; nunca confiar em `getSession()` para autorização server-side.
- Chave secreta/service role nunca é enviada ao browser.
- RLS ativado em toda tabela exposta.
- Funções privilegiadas ficam no schema `private`, com `search_path` fixo e permissões revogadas por padrão.
- Views expostas usam `security_invoker = true`.
- Tipos TypeScript são gerados a partir do banco e versionados.
- Migrations são a fonte de verdade; alterações manuais no dashboard precisam virar migration antes de produção.
- Advisors de segurança e desempenho são executados após mudanças DDL.

### 10.4 Fluxo de dados

```mermaid
flowchart LR
    U["Usuário"] --> W["Next.js PWA"]
    W --> A["Supabase Auth"]
    W --> S["Server Components e Actions"]
    S --> P["PostgreSQL + RLS"]
    S --> T["Storage privado"]
    S --> E["Edge Function / Brevo API"]
    P --> H["Auditoria append-only"]
```

### 10.5 Estrutura recomendada do repositório

```text
src/
├── app/
│   ├── (public)/
│   ├── (auth)/
│   ├── (product)/spaces/
│   ├── api/
│   ├── error.tsx
│   └── layout.tsx
├── components/
│   ├── ui/
│   ├── charts/
│   ├── forms/
│   └── domain/
├── features/
│   ├── auth/
│   ├── spaces/
│   ├── budget/
│   ├── transactions/
│   ├── members/
│   └── notifications/
├── lib/
│   ├── supabase/
│   ├── validation/
│   ├── money/
│   └── email/
└── types/
supabase/
├── migrations/
├── functions/
├── tests/
└── seed.sql
public/
└── brand/
```

---

## 11. Modelo de dados

### 11.1 Entidades

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    PROFILES ||--o{ SPACE_MEMBERS : participates
    SPACES ||--o{ SPACE_MEMBERS : contains
    SPACES ||--o{ INVITATIONS : issues
    SPACES ||--o{ BUDGET_ITEMS : plans
    SPACES ||--o{ TRANSACTIONS : records
    BUDGET_ITEMS ||--o{ TRANSACTIONS : categorizes_expense
    SPACE_MEMBERS ||--o{ TRANSACTIONS : contributes_or_pays
    TRANSACTIONS ||--o{ ATTACHMENTS : proves
    SPACES ||--o{ AUDIT_EVENTS : audits
    PROFILES ||--o{ NOTIFICATIONS : receives
```

### 11.2 Enums

- `space_status`: `planning`, `active`, `achieved`, `finalized`, `archived`;
- `member_role`: `owner`, `collaborator`, `viewer`;
- `transaction_type`: `income`, `expense`;
- `transaction_status`: `planned`, `pending`, `confirmed`, `cancelled`;
- `invitation_status`: derivado de `accepted_at`, `revoked_at` e `expires_at`, sem coluna de status redundante;
- `notification_type`: convite, lançamento, orçamento, prazo, status e sistema.

### 11.3 Tabelas

#### `profiles`

- `id uuid PK` → `auth.users.id`;
- `full_name text`;
- `avatar_path text nullable`;
- `timezone text default 'America/Sao_Paulo'`;
- `locale text default 'pt-BR'`;
- `created_at`, `updated_at`.

#### `spaces`

- `id uuid PK`;
- `name text`;
- `description text nullable`;
- `icon text nullable`;
- `image_path text nullable`;
- `target_amount_cents bigint`;
- `currency char(3)`;
- `target_date date nullable`;
- `status space_status`;
- `created_by uuid FK profiles`;
- `created_at`, `updated_at`;
- `archived_at`, `finalized_at nullable`.

#### `space_members`

- `id uuid PK`;
- `space_id uuid FK`;
- `user_id uuid FK`;
- `role member_role`;
- `expected_contribution_cents bigint nullable`;
- `joined_at`;
- `removed_at nullable`;
- unicidade por `space_id + user_id`.

#### `invitations`

- `id uuid PK`;
- `space_id uuid FK`;
- `email citext`, sempre normalizado em minúsculas antes da persistência;
- `role member_role`, sem `owner` no convite inicial;
- `token_hash text unique`;
- `expires_at`;
- `accepted_at`, `revoked_at nullable`;
- `invited_by uuid FK`;
- `created_at`, `last_sent_at`;
- índice por e-mail e convites pendentes.

#### `budget_items`

- `id uuid PK`;
- `space_id uuid FK`;
- `name text`;
- `planned_amount_cents bigint`;
- `target_date date nullable`;
- `sort_order integer`;
- `created_by uuid FK`;
- `created_at`, `updated_at`;
- `archived_at nullable`;
- unicidade composta `id + space_id` para integridade cruzada.

#### `transactions`

- `id uuid PK`;
- `space_id uuid FK`;
- `type transaction_type`;
- `status transaction_status`;
- `amount_cents bigint`;
- `description text`;
- `payment_method text`;
- `planned_date date nullable`;
- `confirmed_date date nullable`;
- `budget_item_id uuid nullable`;
- `contributor_member_id uuid nullable`;
- `external_contributor_name text nullable`;
- `paid_by_member_id uuid nullable`;
- `created_by uuid FK`;
- `cancelled_at`, `cancellation_reason nullable`;
- `created_at`, `updated_at`;
- FKs compostas garantem que item e membros pertencem ao mesmo Espaço.

#### `attachments`

- `id uuid PK`;
- `space_id uuid FK`;
- `transaction_id uuid FK`;
- `storage_path text unique`;
- `file_name`, `content_type`, `size_bytes`;
- `uploaded_by uuid FK`;
- `created_at`;
- `removed_at nullable`.

#### `audit_events`

- `id bigint identity PK`;
- `space_id uuid FK`;
- `actor_id uuid nullable`;
- `entity_type`, `entity_id`;
- `action`;
- `before_data jsonb nullable`;
- `after_data jsonb nullable`;
- `created_at`;
- índices por `space_id + created_at desc` e `actor_id`.

#### `notifications`

- `id uuid PK`;
- `user_id uuid FK`;
- `space_id uuid nullable`;
- `type`, `title`, `body`;
- `action_url nullable`;
- `read_at nullable`;
- `created_at`;
- expiração opcional para alertas temporários.

#### `notification_preferences`

- `user_id uuid PK/FK`;
- opções por e-mail para convites, movimentações, prazos e resumo;
- convites, mudanças de papel, remoção e objetivo alcançado são transacionais e permanecem habilitados;
- movimentações ficam desabilitadas por padrão e prazos ficam habilitados por padrão;
- resumo fica desabilitado por padrão; quando habilitado, é semanal, às segundas-feiras às 08:00 no fuso do usuário;
- `created_at`, `updated_at`.

### 11.4 Invariantes no banco

- valores monetários, itens de orçamento e cotas informadas são maiores que zero; o MVP não possui rascunhos e ausência de cota usa `null`;
- saída exige item de orçamento;
- entrada não aceita item de orçamento como despesa;
- contribuinte membro e contribuinte externo são mutuamente exclusivos;
- `confirmed` exige `confirmed_date`;
- `cancelled` exige `cancelled_at` e motivo;
- IDs associados precisam pertencer ao mesmo Espaço;
- moeda tem três caracteres e fica imutável após existir movimentação;
- último Responsável ativo não pode ser removido;
- audit events não aceitam UPDATE ou DELETE;
- status alcançado é recalculado ao alterar entrada confirmada ou meta.

---

## 12. Segurança e RLS

### 12.1 Matriz de acesso

| Recurso | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| Perfil | próprio completo; de membros ativos relacionados, somente `id`, `full_name` e `avatar_path` | trigger de Auth | próprio | não pelo app |
| Espaço | membro ativo | usuário autenticado via operação atômica | Responsável | nunca |
| Associação | membro do Espaço | convite aceito ou Responsável | Responsável | nunca; usar `removed_at` |
| Orçamento | membro ativo | Responsável | Responsável | nunca; arquivar |
| Movimentação | membro ativo | Responsável/Colaborador | Responsável ou criador autorizado | nunca; cancelar |
| Convite | Responsável e destinatário via fluxo seguro | Responsável | Responsável/aceite validado | nunca; revogar |
| Comprovante | membro ativo | editor autorizado | editor autorizado | remoção lógica/autorizada |
| Auditoria | membro ativo | trigger privado | nunca | nunca |
| Notificação | destinatário | serviço confiável | destinatário marca leitura | limpeza controlada |

### 12.2 Requisitos obrigatórios

- RLS habilitado antes de expor cada tabela.
- Policies usam associação ativa ao Espaço e identidade verificada.
- Autorização não usa `user_metadata` editável.
- `UPDATE` possui `USING` e `WITH CHECK`.
- Operações atômicas sensíveis usam função privada ou transação server-side.
- Funções `SECURITY DEFINER` ficam fora do schema exposto, têm `search_path` fixo, validam `auth.uid()` e revogam `EXECUTE` de `PUBLIC`.
- Chave secreta fica somente no servidor/Edge Function.
- Upload valida MIME, extensão, tamanho e caminho.
- Advisors devem terminar sem alertas críticos ou altos não justificados.
- Testes RLS precisam simular usuário anônimo, membro de outro Espaço e cada papel.

### 12.3 Privacidade e LGPD

- Coletar somente dados necessários.
- Informar finalidade de e-mail, nome e comprovantes.
- Não registrar tokens, senhas, chaves ou conteúdo sensível em logs.
- Permitir exportação e solicitação de exclusão da conta.
- Ao excluir conta, preservar auditoria financeira com identificação minimizada quando necessário.
- Comprovantes são retidos durante o uso do Espaço e por 24 meses após finalização ou arquivamento; reabertura reinicia a contagem.
- Vínculos pessoais no histórico financeiro e na auditoria são retidos por 5 anos após finalização ou arquivamento e depois anonimizados de forma irreversível.
- A política de retenção passa por revisão jurídica na Fase 7 antes do lançamento público.
- Disponibilizar termos e política de privacidade.

---

## 13. Contratos de aplicação

### 13.1 Operações server-side principais

- `createSpace(input)` — cria Espaço e primeiro Responsável atomicamente;
- `updateSpace(input)` — valida papel, moeda e estado;
- `transitionSpaceStatus(input)` — aplica máquina de estados;
- `createBudgetItem(input)` e `archiveBudgetItem(id)`;
- `createTransaction(input)`;
- `updateTransaction(input)`;
- `cancelTransaction(id, reason)`;
- `confirmTransaction(id, confirmedDate)`;
- `createInvitation(input)`;
- `resendInvitation(id)`;
- `revokeInvitation(id)`;
- `acceptInvitation(token)` — valida hash, e-mail, prazo e idempotência;
- `updateMemberRole(input)`;
- `removeMember(input)`;
- `uploadReceipt(input)` e `removeReceipt(id)`;
- `markNotificationRead(id)`.

Todos os inputs são validados por schema compartilhado. Erros retornam códigos estáveis e mensagens em português.

### 13.2 Códigos de erro de domínio

- `UNAUTHENTICATED`;
- `FORBIDDEN`;
- `SPACE_READ_ONLY`;
- `LAST_OWNER`;
- `INVITATION_EXPIRED`;
- `INVITATION_REVOKED`;
- `INVITATION_EMAIL_MISMATCH`;
- `CROSS_SPACE_REFERENCE`;
- `BUDGET_ITEM_REQUIRED`;
- `CURRENCY_LOCKED`;
- `INVALID_STATUS_TRANSITION`;
- `ATTACHMENT_INVALID`;
- `CONFLICT`;
- `VALIDATION_ERROR`.

---

## 14. Autenticação e credenciais

### 14.1 Fluxos

- cadastro por e-mail/senha com confirmação;
- login por e-mail/senha;
- Google OAuth com PKCE;
- recuperação e redefinição de senha;
- logout em todos os dispositivos quando necessário;
- callback com lista explícita de URLs permitidas;
- redirecionamento pós-login para convite pendente ou Meus Espaços.

### 14.2 Variáveis de ambiente

```text
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
BREVO_API_KEY=
EMAIL_DELIVERY_ENABLED=false
EMAIL_FROM=
EMAIL_FROM_NAME=Fluxivo
SEND_EMAIL_HOOK_SECRET=
BREVO_WEBHOOK_TOKEN=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

Regras:

- somente variáveis `NEXT_PUBLIC_*` podem chegar ao navegador;
- nunca versionar `.env.local`;
- manter `.env.example` sem valores reais;
- ambientes local, preview e produção usam projetos/segredos separados quando possível;
- rotação de segredo exige invalidação e nova publicação.

### 14.3 Configurações externas necessárias

Supabase:

- projeto na região adequada;
- Auth por e-mail habilitado;
- Google provider configurado;
- Site URL e Redirect URLs locais/preview/produção;
- templates de e-mail com identidade Fluxivo;
- bucket privado de comprovantes;
- migrations e testes aplicados.

Google Cloud:

- tela de consentimento OAuth;
- Client ID e Client Secret;
- URI de callback do Supabase autorizada;
- domínio de produção verificado quando aplicável.

Brevo:

- domínio de envio verificado;
- SPF/DKIM configurados;
- remetente `Fluxivo <...>`;
- API key por ambiente;
- tratamento de falha e reenvio.

Vercel:

- projeto conectado ao repositório;
- variáveis por ambiente;
- domínio e HTTPS;
- proteção de preview quando necessário.

---

## 15. Notificações e e-mails

### 15.1 Dentro do aplicativo

- convite aceito;
- novo participante;
- movimentação criada ou confirmada;
- orçamento ultrapassado;
- meta atingida ou regressão da meta;
- prazo próximo;
- alteração relevante de configuração.

### 15.2 E-mails transacionais do MVP

- convite;
- reenvio de convite;
- confirmação de conta e recuperação de senha pelo Auth;
- objetivo alcançado;
- remoção ou mudança de papel;
- resumo semanal opcional, desabilitado por padrão e enviado às segundas-feiras às 08:00 no fuso do usuário quando habilitado.

Convite e evento devem ser persistidos antes do envio. Falha de e-mail não desfaz o registro; o Responsável recebe estado de falha e ação de reenviar.

Na Fase 3, convite e outbox são implementados e validados com transporte de teste. A integração real com a API Brevo e seus templates acontece somente na Fase 6.

---

## 16. PWA

- manifest com nome, short name, cores e ícones da marca;
- ícones 192×192 e 512×512, incluindo maskable;
- service worker mínimo para shell e ativos estáticos;
- nenhuma mutação financeira funciona offline no MVP;
- quando offline, o produto mostra estado explícito, bloqueia mutações e não persiste localmente formulários financeiros não enviados;
- atualização do service worker deve informar quando nova versão estiver disponível;
- testes de instalação em Chrome Android e navegadores desktop compatíveis.

---

## 17. Estratégia de testes

### 17.1 Unidade

- todos os cálculos financeiros;
- arredondamento e formatação de moeda;
- máquina de status;
- validação de inputs;
- permissões de domínio;
- expiração de convite;
- regras de anexos.

### 17.2 Banco e RLS

- anônimo não acessa dados;
- membro de um Espaço não acessa outro;
- Visualizador não escreve;
- Colaborador cria e edita somente lançamento próprio;
- Responsável gerencia todos;
- último Responsável não é removido;
- referência cruzada entre Espaços falha;
- auditoria não pode ser adulterada;
- arquivo privado não pode ser acessado por ex-membro;
- status alcançado progride e regride corretamente.

### 17.3 Integração

- criação atômica de Espaço e primeiro Responsável;
- movimentação atualiza dashboard;
- cancelamento remove valor dos totais sem apagar histórico;
- item acima do orçamento gera alerta;
- convite aceito cria associação correta;
- upload cria arquivo e metadados consistentes;
- falha no e-mail permite reenvio.

### 17.4 Ponta a ponta

1. criar conta e confirmar e-mail;
2. criar Espaço;
3. adicionar orçamento;
4. convidar participante;
5. aceitar convite em outra conta;
6. registrar contribuição;
7. registrar e confirmar saída;
8. visualizar cálculos e gráficos;
9. editar lançamento confirmado e conferir auditoria;
10. atingir meta, regredir, finalizar e reabrir.

### 17.5 Qualidade visual e acessibilidade

- responsividade em 360, 768, 1024 e 1440 px;
- navegação por teclado;
- foco visível;
- labels e mensagens de erro associadas;
- contraste WCAG AA;
- leitores de tela nos fluxos essenciais;
- estados de gráfico também disponíveis em texto/tabela;
- teste visual dos componentes centrais contra o brandbook.

### 17.6 Pipeline obrigatório

```text
typecheck → lint → unit → database/RLS → build → e2e → accessibility
```

Nenhuma release é aprovada com erro, vulnerabilidade crítica conhecida ou advisor de segurança crítico sem justificativa formal.

---

## 18. Observabilidade e operação

- logs estruturados com request ID e entidade, sem dados sensíveis;
- monitorar falhas de Auth, banco, Storage e Edge Functions;
- registrar erro de envio de e-mail e quantidade de tentativas;
- acompanhar latência de dashboard e queries mais frequentes;
- alertar sobre aumento de 401/403/500;
- executar advisors periodicamente;
- backup e recuperação conforme o plano do Supabase;
- checklist de incidente com rotação de segredos;
- analytics somente após definir consentimento e política de privacidade.

Indicadores técnicos iniciais:

- taxa de erro de ações abaixo de 1%;
- p95 das páginas autenticadas abaixo de 2,5 s em conexão adequada;
- nenhum vazamento entre Espaços em testes RLS;
- entrega de e-mail monitorada;
- Core Web Vitals dentro de faixas recomendadas.

---

## 19. Fases de implementação

### Fase 0 — Preparação

- criar nova branch/repositório limpo;
- selecionar modelo correto no Codex;
- instalar e autenticar plugins necessários;
- conferir Node e package manager;
- copiar somente os ativos aprovados da marca;
- registrar credenciais disponíveis sem incluí-las no Git;
- aprovar este documento como fonte de verdade.

**Saída:** ambiente reproduzível e decisões congeladas.

### Fase 1 — Fundação visual e técnica

- scaffold Next.js/TypeScript/Tailwind;
- tokens, fontes e ativos;
- layouts público e autenticado;
- componentes básicos acessíveis;
- PWA inicial;
- CI com typecheck, lint, teste e build.

**Saída:** aplicação navegável com design system e pipeline verde.

### Fase 2 — Banco e autenticação

- projeto Supabase;
- migrations iniciais;
- RLS e funções privadas;
- Auth e-mail/senha e Google;
- callback SSR e proteção de rotas;
- tipos gerados;
- testes de políticas.

**Saída:** usuário autenticado acessa somente seus dados permitidos.

### Fase 3 — Espaços, membros e convites

- Meus Espaços;
- criação e configuração;
- máquina de status;
- papéis;
- convite, aceite, revogação e reenvio;
- promoção e remoção;
- auditoria dessas ações.

**Saída:** grupo pode ser formado com segurança.

### Fase 4 — Orçamento e movimentações

- itens de orçamento;
- entradas e saídas;
- status, datas, contribuinte e pagador;
- cotas esperadas;
- edição/cancelamento auditados;
- comprovantes privados.

**Saída:** ciclo financeiro do objetivo funciona ponta a ponta.

### Fase 5 — Dashboard e transparência

- indicadores oficiais e projeções;
- gráficos;
- contribuições por pessoa;
- planejado versus realizado;
- histórico legível;
- alertas internos.

**Saída:** participantes entendem a situação do Espaço rapidamente.

### Fase 6 — E-mails, PWA e acabamento

- Brevo API, Auth Send Email Hook e templates;
- preferências;
- instalação PWA;
- estados vazios, loading e erros;
- responsividade e acessibilidade;
- textos finais.

**Saída:** produto pronto para piloto fechado.

### Fase 7 — Hardening e lançamento

- suíte E2E completa;
- auditoria de RLS e Storage;
- advisors e dependências;
- revisão LGPD;
- observabilidade;
- deploy de staging;
- teste com usuários;
- correções e produção.

**Saída:** MVP público com checklist de release aprovado.

---

## 20. Critérios de aceite do MVP

O MVP está concluído somente quando:

- um usuário cria e confirma uma conta;
- login por e-mail e Google funcionam;
- usuário cria vários Espaços isolados;
- convite só é aceito pelo e-mail correto;
- papéis impedem ações não autorizadas tanto na interface quanto no banco;
- Responsável não consegue deixar o Espaço sem outro Responsável;
- entradas e saídas respeitam status e datas;
- somente Confirmados afetam totais oficiais;
- orçamento divergente da meta gera alerta sem bloquear;
- saída exige item de orçamento;
- contribuição externa é suportada;
- cálculos batem com testes automatizados;
- comprovantes são privados;
- edição/cancelamento aparece na auditoria;
- objetivo alcançado progride e regride automaticamente;
- finalizados/arquivados são somente leitura e podem ser reabertos com auditoria;
- app funciona no mobile e pode ser instalado;
- nenhuma política RLS crítica falha;
- typecheck, lint, testes e build passam;
- configuração local e produção estão documentadas.

---

## 21. Definition of Done por entrega

Uma funcionalidade só está pronta quando:

- regra de negócio implementada no servidor/banco;
- permissão refletida em RLS;
- UI possui loading, vazio, sucesso e erro;
- texto segue a voz da marca;
- validação client-side e server-side existe;
- teste de unidade e integração proporcional ao risco foi adicionado;
- acessibilidade foi verificada;
- auditoria foi considerada;
- documentação e `.env.example` foram atualizados;
- pipeline está verde;
- não há segredo ou chave no repositório.

---

## 22. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| Vazamento entre Espaços | RLS, FKs compostas e testes com dois usuários/dois Espaços |
| Cálculo divergente entre telas | Funções de domínio únicas e testes de contrato |
| Função privilegiada exposta | schema privado, grants mínimos e advisor de segurança |
| Alteração sem histórico | triggers/serviço central de auditoria e testes |
| Convite interceptado | token forte com hash, validade curta e validação de e-mail |
| Comprovante público | bucket privado e policy baseada em associação ativa |
| Sessão SSR inconsistente | cliente por requisição, proxy oficial e `getClaims()` |
| E-mail não entregue | persistência do convite, status de envio e reenvio manual |
| Dependência vulnerável | lockfile, audit revisado e versões corrigidas |
| Escopo voltar a ser financeiro pessoal | backlog e revisão explícita contra a seção “Fora do MVP” |

---

## 23. Checklist para iniciar a nova execução no Codex

Antes de pedir implementação:

1. confirmar o modelo desejado no seletor;
2. confirmar o modo de trabalho e o diretório correto;
3. iniciar uma tarefa nova apontando este documento;
4. informar que a implementação anterior não deve ser reutilizada automaticamente;
5. instalar/autenticar Supabase e, quando necessário, Vercel;
6. disponibilizar Google OAuth e Brevo quando as fases correspondentes começarem;
7. instruir o agente a executar uma fase por vez;
8. exigir validação e resumo ao fim de cada fase;
9. não autorizar deploy de produção antes da Fase 7;
10. não versionar credenciais.

Prompt recomendado para a nova tarefa:

> Implemente o Fluxivo do zero seguindo integralmente `docs/PLANO_COMPLETO_DE_IMPLEMENTACAO_FLUXIVO.md`. Trate o documento como fonte de verdade. Não reutilize a implementação antiga sem antes apresentar uma auditoria e obter autorização. Execute por fases, valide cada fase com testes e não avance com erros, falhas de RLS ou decisões de produto em aberto.

---

## 24. Referências técnicas oficiais

- [Next.js — documentação do App Router](https://nextjs.org/docs/app)
- [Next.js — proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
- [Supabase — autenticação SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
- [Supabase — Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase — segurança dos dados](https://supabase.com/docs/guides/database/secure-data)
- [Supabase — Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Supabase — Database Advisors](https://supabase.com/docs/guides/database/database-advisors)
- Brandbook Fluxivo 2026 e kit de marca disponíveis no diretório `output`.

---

## 25. Decisões registradas

- Produto focado em objetivos financeiros compartilhados, não finanças pessoais.
- Meta representa o custo do objetivo.
- Orçamento detalhado pode divergir da meta com alerta.
- Somente Confirmados afetam indicadores oficiais.
- Três papéis: Responsável, Colaborador e Visualizador.
- Colaborador altera somente lançamentos próprios.
- Cotas são opcionais e manuais.
- Itens de orçamento substituem submetas/categorias duplicadas.
- Objetivo alcançado é automático e reversível.
- Finalização e arquivamento são manuais e reversíveis por reabertura auditada.
- Vários Responsáveis são permitidos.
- Uma moeda por Espaço, imutável após movimentação.
- Contribuintes externos são permitidos e identificáveis.
- Sem exclusão definitiva de dados financeiros.
- E-mail/senha e Google no MVP.
- Convite nominal por e-mail e link individual.
- Web responsiva/PWA como primeira plataforma.
- E-mails transacionais no MVP.
- Comprovantes privados em imagem ou PDF.
- Datas prevista e efetiva são preservadas separadamente.
- O legado remoto auditado não será reutilizado. O projeto Supabase vazio `fluxivo` terá somente seu schema de aplicação resetado na Fase 2, antes da aplicação de uma nova baseline construída e testada do zero.
- O último Responsável nunca pode sair, ser removido ou rebaixado; arquivamento não é exceção.
- Somente Responsáveis confirmam lançamentos. Colaboradores trabalham com lançamentos próprios `Previstos` ou `Pendentes`.
- Em `Planejamento`, movimentações permanecem `Previstas`; ativação do Espaço é manual.
- Convites usam e-mail `citext` normalizado e status derivado das datas.
- O MVP não possui rascunhos nem valores monetários iguais a zero; campos opcionais ausentes usam `null`.
- Perfis relacionados expõem somente identificador, nome e avatar.
- `/` é uma landing pública com redirecionamento de autenticados para `/espacos`.
- A navegação mobile usa barra inferior para ações principais e sheet para rotas secundárias.
- Alertas usam os limites: convite expira em até 48 horas, pendência com 7 dias ou mais e prazo do objetivo em até 7 dias.
- A Fase 3 persiste convites e outbox com transporte de teste; Brevo real entra na Fase 6.
- Comprovantes, avatares e imagens de Espaço usam buckets privados separados, caminhos escopados e policies próprias. Avatar é alterado pelo titular; imagem do Espaço, por Responsável; leitura exige vínculo ativo quando aplicável.
- Nenhuma mutação ou rascunho financeiro é persistido offline.
- Analytics permanece fora do MVP.
- Exportação de dados é gerada sob demanda em formato estruturado. Exclusão de conta é uma solicitação revisada que revoga sessões e minimiza a identidade sem apagar o histórico financeiro auditável.
- Comprovantes têm retenção de 24 meses após encerramento; vínculos pessoais no histórico, 5 anos antes de anonimização irreversível, com revisão jurídica obrigatória na Fase 7.
- Favicon, Apple Touch e ícones PWA são derivados deterministicamente dos símbolos oficiais, sem IA nem redesenho: símbolo colorido sobre Off White nos usos comuns e símbolo branco sobre Azul Profundo em `maskable`, sempre dentro da zona segura.
- A biblioteca funcional de ícones da interface é Phosphor. O favicon continua sendo o símbolo proprietário do Fluxivo, não um pictograma genérico.

### 25.1 Registro de aprovação da reconstrução

Em 15 de julho de 2026, o proprietário aprovou a auditoria do legado, autorizou o reset futuro do schema de aplicação vazio no Supabase e aprovou integralmente as decisões complementares acima. Nenhum código, migration, policy ou função da implementação anterior está autorizado para reaproveitamento. Os ativos do kit de marca continuam sendo a única reutilização previamente aprovada. Na mesma data, autorizou os derivados técnicos de ícones descritos acima e solicitou Phosphor para a iconografia funcional.
