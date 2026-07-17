# Auditoria da identidade visual — Fase 0

**Data:** 15 de julho de 2026  
**Fonte visual:** `output/Fluxivo_Brandbook_2026.pdf`  
**Kit auditado:** `output/Fluxivo_Kit_de_Marca_2026`

## Escopo autorizado

O brandbook é a referência visual oficial. O plano de implementação continua sendo a fonte de verdade para produto, regras, arquitetura e texto. A implementação pode reutilizar somente os ativos originais do kit; nenhum código, migration, policy ou função legada está incluído nessa autorização.

O posicionamento textual B2B presente nas páginas 1, 3, 4 e 21 do brandbook está obsoleto e não deve aparecer no produto. O Fluxivo definido pelo plano trata de objetivos financeiros compartilhados, não de gestão financeira empresarial.

## Inventário aprovado para runtime

- cinco logos PNG originais, copiados sem alteração para `public/brand/logos`;
- Inter 400, 500, 600 e 700, copiada para `src/assets/fonts`;
- JetBrains Mono 400 e 500, copiada para `src/assets/fonts`;
- licenças das duas famílias, preservadas em `licenses/fonts`.

O PDF, o PPTX, o ZIP e o arquivo editorial `LEIA-ME.md` permanecem somente em `output` e não serão publicados pela aplicação. A imagem-mestra não foi copiada para runtime porque seu uso ainda não é necessário para fechar a preparação.

## Regras verificadas

- assinatura principal com largura mínima de 140 CSS px; abaixo disso, usar o símbolo;
- símbolo isolado com largura mínima de 24 CSS px;
- nenhuma distorção, recoloração, rotação, sombra, contorno ou efeito;
- assinatura principal sobre branco/Off White e negativa sobre Azul Profundo/Azul Fluxo;
- fontes carregadas localmente, sem CDN;
- estados comunicados por ícone, rótulo e mensagem, nunca apenas por cor;
- Ciano Crescimento é destaque pontual, não cor dominante;
- branco sobre Erro não atende contraste para texto normal e não será usado.

## Lacuna encontrada e resolução aprovada

O kit não fornece favicon simplificado, ícone Apple Touch nem ícones PWA 192×192 e 512×512 nas variantes `any` e `maskable`. O símbolo disponível mede 397×403 px, não é quadrado e não possui a área de segurança exigida para `maskable`. Reduzi-lo ou recortá-lo automaticamente contrariaria o brandbook.

A Fase 1 exige uma PWA inicial com esses ativos. A lacuna foi apresentada antes do avanço e, em 15 de julho de 2026, o proprietário autorizou a criação dos derivados por composição gráfica determinística, sem IA nem redesenho da marca.

Foram gerados e validados:

- favicon 16 px e ícone de aplicação 32 px, transparentes;
- Apple Touch 180 px e PWA 192/512 px com símbolo colorido sobre Off White;
- PWA `maskable` 192/512 px com símbolo branco sobre Azul Profundo e conteúdo limitado a 60% da prancheta.

O script reproduzível está em `scripts/generate-brand-icons.ps1`. Dimensões e hashes SHA-256 são verificados a cada execução. A inspeção visual confirmou proporção, contraste e zona segura. O bloqueio está encerrado.
