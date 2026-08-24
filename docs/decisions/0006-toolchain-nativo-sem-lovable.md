# 0006 — Toolchain nativo sem wrapper Lovable

- Status: aceita
- Data: 21/08/2026

## Contexto

O build do projeto dependia de `@lovable.dev/vite-tanstack-config`, um wrapper
que agregava plugins oficiais do Vite, TanStack Start, React, Tailwind e Nitro a
plugins de desenvolvimento específicos da Lovable. Essa camada ocultava a
configuração efetiva e mantinha o build principal dependente de um pacote da
plataforma, mesmo com o repositório e o Worker Cloudflare já operáveis fora dela.

A remoção completa da Lovable não pode ser atômica: autenticação cloud e MCP
ainda possuem contratos próprios e serão tratados em fases posteriores. Remover
esses contratos junto do toolchain ampliaria o risco sem necessidade.

## Decisão

Substituir o wrapper por configuração explícita em `vite.config.ts`, usando os
plugins oficiais já presentes na árvore do projeto:

- `@tailwindcss/vite`;
- `vite-tsconfig-paths`;
- `@tanstack/react-start/plugin/vite`;
- `nitro/vite`, com preset `cloudflare-module`;
- `@vitejs/plugin-react`.

A configuração nativa preserva aliases, deduplicação React/TanStack, proteção de
imports client/server, entrada SSR customizada, transformação CSS por
Lightning CSS, build Cloudflare, build GitHub Pages, filtro de arquivos públicos
e o modo local de auditoria visual. Os plugins Lovable de tag, bridge, HMR gate,
assets proxy e diagnóstico de sandbox deixam de fazer parte do processo.

`lightningcss` passa a ser dependência direta porque o comportamento agora é
declarado pelo próprio projeto. Na Fase 1, `@lovable.dev/cloud-auth-js` e
`@lovable.dev/mcp-js` permaneceram temporariamente e não foram abrangidos por
esta decisão; sua remoção posterior está registrada na ADR 0007.
`@cloudflare/vite-plugin` também é removido: não possuía consumidor e
duplicava a cadeia Cloudflare já atendida pelo preset Nitro e pelo Wrangler.

## Evidência da Fase 0

- origem Git confirmada como GitHub, sem remoto Lovable;
- Supabase canônico mantido no project ref `porgyoqngtshxdxuwaft`;
- Worker Cloudflare, aplicação Lovable e domínio legado identificados como
  superfícies independentes;
- alterações preexistentes do usuário registradas e preservadas;
- cutover de domínio, deploy e remoção de auth/MCP congelados nesta fase.

## Evidência da Fase 1

- `npm prune` removeu do ambiente local o wrapper e seus plugins exclusivos;
- typecheck e lint passaram sem o wrapper instalado;
- build Cloudflare gerou `.output/server/wrangler.json`;
- build GitHub Pages gerou 149 páginas e o fallback `404.html`;
- smoke local retornou HTTP 200 para `/`, `/catalogo`,
  `/api/public/health` e `/.well-known/oauth-protected-resource`;
- o audit online final reportou 11 vulnerabilidades conhecidas (cinco altas,
  cinco moderadas, uma baixa e nenhuma crítica). Nenhuma correção major ou
  override incompatível foi aplicada nesta fase.

## Consequências positivas

- o build fica legível, versionado e controlado pelo projeto;
- a aplicação pode ser instalada e construída sem o wrapper Lovable;
- o boundary TanStack Start/Nitro/Cloudflare deixa de depender de comportamento
  implícito de terceiros;
- as integrações restantes podem ser removidas separadamente, com rollback e
  validação específicos.

## Consequências negativas e riscos

- recursos exclusivos do ambiente de edição Lovable deixam de existir no dev
  server local;
- a configuração explícita passa a ser responsabilidade de manutenção do time;
- no checkpoint da Fase 1, auth cloud, MCP e a rota de consentimento ainda
  mantinham dependência e nomenclatura Lovable; esse risco foi tratado pela ADR
  0007;
- o chunk principal acima de 500 kB e avisos do empacotador permanecem e não são
  causados por esta migração.

## Alternativas consideradas

- manter o wrapper até o fim da desacoplação: rejeitado porque prolongaria uma
  dependência desnecessária no caminho crítico de build;
- remover todas as integrações Lovable de uma vez: rejeitado por misturar
  toolchain, autenticação e MCP em uma única mudança de alto risco;
- introduzir outro meta-framework ou bundler: rejeitado porque a stack oficial
  atual já cobre o contrato necessário.

## Rollback

Reverter esta decisão restaura o wrapper e a versão anterior de
`vite.config.ts`, `package.json`, `package-lock.json` e `bunfig.toml`. O rollback
não exige alteração de banco, domínio ou ambiente remoto.

## Critério de revisão

O primeiro gatilho de revisão foi atendido pela ADR 0007. Revisar novamente
quando uma atualização oficial do TanStack Start/Nitro alterar os contratos dos
plugins configurados diretamente.
