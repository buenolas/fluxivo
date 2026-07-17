# Fase 0 — Preparação

**Data:** 15 de julho de 2026  
**Branch de trabalho:** `codex/fluxivo-do-zero`  
**Fonte de verdade:** `docs/PLANO_COMPLETO_DE_IMPLEMENTACAO_FLUXIVO.md` versão 1.2

## Autorização e legado

O proprietário aprovou a auditoria, proibiu o reaproveitamento do schema legado e autorizou o reset futuro do schema de aplicação vazio no projeto Supabase `fluxivo`. O reset será executado somente na Fase 2, imediatamente antes da aplicação e validação da nova baseline.

Os únicos artefatos previamente autorizados para reutilização são os ativos oficiais em `output/Fluxivo_Kit_de_Marca_2026` e o brandbook em `output/Fluxivo_Brandbook_2026.pdf`. A auditoria detalhada está em `docs/AUDITORIA_IDENTIDADE_VISUAL_FASE_0.md`.

## Ambiente fixado

| Ferramenta | Versão/estado |
|---|---|
| Git | 2.55.0.windows.2 |
| Node.js | 24.16.0 |
| npm | 11.13.0 |
| Supabase CLI | será instalada como dependência de desenvolvimento versionada antes da Fase 2 |
| Docker CLI | 29.2.0; daemon ainda precisa ser validado fora do sandbox antes dos testes locais de banco |

O projeto usa npm, um único `package-lock.json`, dependências com versões exatas e TypeScript estrito. Versões de framework e bibliotecas serão registradas no `package.json` e conferidas contra as fontes oficiais antes da instalação.

## Credenciais

Nenhuma credencial prevista pelo plano estava presente em variáveis de ambiente locais durante a preparação. Os conectores Supabase e Vercel estão autenticados por OAuth no Codex, sem material secreto no workspace.

O arquivo `.env.example` contém somente nomes e valores locais não secretos. Arquivos `.env*` reais são ignorados pelo Git.

## Gates da fase

- [x] plano aprovado e decisões complementares registradas;
- [x] implementação local antiga auditada — nenhum código encontrado;
- [x] implementação Supabase antiga auditada — schema parcial, vazio e não autorizado para reaproveitamento;
- [x] autorização explícita para reset futuro recebida;
- [x] repositório Git local limpo criado;
- [x] Node e package manager fixados;
- [x] política de segredos e template de ambiente criados;
- [x] logos originais copiados para `public/brand` sem expor os pacotes editoriais completos;
- [x] fontes locais e licenças preservadas no código-fonte;
- [x] derivados para favicon, Apple Touch e PWA aprovados, gerados e validados.

A preparação está concluída. Os derivados seguem a decisão registrada na versão 1.2 do plano e podem ser reproduzidos por `scripts/generate-brand-icons.ps1`. A Fase 1 está liberada.
