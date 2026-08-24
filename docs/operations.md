# Operações

## Ambientes e serviços

| Componente                 | Ambiente conhecido                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------- |
| Runtime canônico           | Cloudflare Worker `itasafety`                                                       |
| Origem operacional         | `https://itasafety.itasafety.workers.dev/`                                          |
| Domínio público canônico   | `https://itasafety.com.br/` — cutover DNS/TLS pendente                              |
| Preview imutável observado | `https://de9ed791-itasafety.itasafety.workers.dev/`                                 |
| Desenvolvimento            | `http://localhost:8080/`                                                            |
| Banco/Auth/Storage         | Supabase `porgyoqngtshxdxuwaft`; runtime publicado ainda requer validação funcional |
| Edge Function              | `enviar-notificacao-cotacao`                                                        |
| E-mail                     | EmailJS                                                                             |
| Builds alternativos        | Vercel e GitHub Pages; não são o runtime canônico                                   |

Domínios, contas e IDs devem ser confirmados no painel antes de uma operação
destrutiva ou deploy.

Estado observado em 24/08/2026:

- a origem estável do Worker respondeu `200` na aplicação e no health check;
- o preview imutável `de9ed791` respondeu `200` e enviou `X-Robots-Tag: noindex`;
- `itasafety.com.br` e `www.itasafety.com.br` resolveram para `187.45.195.65`,
  apresentaram certificado incompatível e retornaram HTTP 500 pelo Apache quando
  a validação TLS foi ignorada;
- o Wrangler local não está autenticado e não há `CLOUDFLARE_API_TOKEN` no
  processo, portanto versão ativa, rotas e variáveis remotas do Worker permanecem
  `não confirmadas` nesta consolidação.

Até o cutover, smoke remoto deve usar a origem `workers.dev`. Depois do cutover,
o domínio raiz passa a ser a superfície pública e `www` deve responder com
redirecionamento permanente para ele. Lovable, Vercel e GitHub Pages não devem
ser usados como fonte de verdade do runtime de produção.

## Variáveis de ambiente

### Públicas, embutidas no frontend

- `VITE_SUPABASE_URL`;
- `VITE_SUPABASE_PUBLISHABLE_KEY`;
- `VITE_SUPABASE_PROJECT_ID`;
- `VITE_SITE_URL`;
- opcional: `VITE_SENTRY_DSN`.

Publishable key é própria para cliente, mas continua sujeita a rotação e não deve
ser confundida com `service_role`.

### Conexão histórica Lovable → Supabase

Para um projeto que usa Supabase externo, existem dois vínculos distintos:

1. um owner/admin do workspace Lovable autoriza a organização Supabase;
2. um editor conecta o projeto Lovable ao projeto Supabase correto.

No ItaSafety, o vínculo deve apontar para o project ref canônico
`porgyoqngtshxdxuwaft`. A confirmação deve ser feita em **More → Cloud** no
editor do projeto e no painel Supabase; o simples estado `stack: supabase` não
identifica qual projeto está conectado.

Em 06/08/2026, o proprietário selecionou o projeto externo `ItaSafety`. O
Lovable reconheceu o catálogo esperado e gerou configuração para o ref
`porgyoqngtshxdxuwaft`. A seleção está confirmada; o runtime publicado e os
fluxos autenticados posteriores à troca ainda não estão validados. Ver
`decisions/0003-migracao-backend-supabase-canonico.md`.

Depois de conectar ou corrigir as variáveis, é obrigatório gerar e publicar um
novo build. Variáveis `VITE_*` são incorporadas no bundle durante o build e não
passam a existir retroativamente em uma publicação anterior.

Nunca usar nestes campos:

- senha PostgreSQL;
- `service_role`;
- token pessoal do Google;
- token de sessão do Supabase CLI.

O frontend usa somente a URL do projeto e a publishable key. Não colar valores
de credenciais em chat, documentação, issue ou commit.

### Servidor da aplicação

- `SUPABASE_URL`;
- `SUPABASE_PUBLISHABLE_KEY`;
- `SUPABASE_SERVICE_ROLE_KEY`;
- `SITE_URL`;
- opcional: `SENTRY_DSN`.

### Edge Function

- `SUPABASE_URL`;
- `SUPABASE_ANON_KEY`;
- `SUPABASE_SERVICE_ROLE_KEY`;
- `SITE_URL`;
- `ADMIN_QUOTES_EMAIL`;
- `EMAILJS_SERVICE_ID` ou variante administrativa;
- `EMAILJS_PUBLIC_KEY` ou variante administrativa;
- `EMAILJS_PRIVATE_KEY` ou variante administrativa;
- IDs de template de nova cotação, resposta e devolução.
- `VITE_EMAILJS_TEMPLATE_ID_CONTATO`, ID público do template institucional de contato.

Valores sensíveis ficam em gerenciadores de segredo, nunca no repositório.
Identificadores e chaves explicitamente públicas do SDK client-side continuam
configuração de ambiente, mas não devem ser confundidos com credenciais privadas.

### Template de contato

O formulário de `/contato` não pode reutilizar templates de cotação. O template
administrativo deve ser criado no painel do EmailJS a partir de
`docs/email-templates/contato.html`, com os seguintes metadados:

- destinatário: `contato@itasafety.com.br`;
- Reply-To: `{{reply_to}}`;
- assunto: `[Site ItaSafety] {{subject}} — {{contact_name}}`;
- parâmetros: `subject`, `contact_name`, `contact_email`, `contact_phone`,
  `message` e `reply_to`.

Esse único template atende às quatro categorias do formulário (`Dúvidas`,
`Sugestões`, `Contato` e `Elogios`). Não devem ser criados templates separados
por categoria. As variáveis controladas pelo usuário devem permanecer com
chaves duplas; chaves triplas desativam o escaping do EmailJS e são proibidas
nesse fluxo.

Depois de criado, seu ID deve ser configurado como
`VITE_EMAILJS_TEMPLATE_ID_CONTATO` no ambiente de build. O ID é público por ser
entregue ao browser; chaves privadas continuam proibidas em variáveis `VITE_*`.
Sem essa variável, o formulário falha fechado, preserva os dados digitados e
orienta o usuário a enviar a mensagem diretamente por e-mail. Após configurar,
validar um envio de cada assunto sem usar dados pessoais reais e confirmar que
nenhum e-mail contém linguagem, CTA ou campos de cotação.

## Desenvolvimento

```bash
npm ci
npm run dev
```

O arquivo local esperado é `.env.local`, ignorado pelo Git.

O toolchain reproduzível usa Node.js 22 e npm `11.18.0`. O `package.json`
declara essa versão e o workflow instala explicitamente o mesmo npm antes de
executar `npm ci`. A declaração `packageManager` documenta o contrato, mas não
substitui a instalação explícita porque o Corepack não intercepta o binário npm
por padrão.

O único lockfile canônico é `package-lock.json`. Não manter `bun.lock`,
`pnpm-lock.yaml` ou `yarn.lock` em paralelo: provedores que autodetectam o
gerenciador podem escolher outro instalador e validar uma árvore diferente da
usada pelo Quality. A instalação reproduzível, local e remota, é `npm ci` com
npm `11.18.0`.

## Gates locais

```bash
npm run build
npx tsc --noEmit
npm run lint
npm audit
```

Estado observado em 28/07/2026:

- build: passa;
- typecheck: falha;
- lint: falha;
- audit offline: sem achados no cache, não equivalente a consulta online atual.

Estado local após saneamento de 29/07/2026:

- `npm run typecheck`: passa;
- `npm run lint`: passa sem erros ou avisos;
- `npm run build`: passa e confirma as variáveis Supabase no bundle;
- as duas Server Functions de autenticação usam `validator()`, sem o aviso
  depreciado de `inputValidator()`;
- hooks, contextos e variantes foram separados sem desabilitar
  `react-refresh/only-export-components`;
- workflow `.github/workflows/quality.yml`: publicado com `npm ci`, typecheck e
  lint;
- o primeiro run remoto, `30539013879`, falhou em `npm ci` porque o npm `10.9.8`
  do Node 22 considerou ausente `lru-cache@11.5.2` no lockfile; typecheck e lint
  foram pulados;
- a correção local fixa npm `11.18.0`, versão que aceitou o lockfile e passou
  `npm ci`, typecheck e lint em container Linux Node 22;
- a correção foi publicada no commit
  `aec0304cdaf31e7a54492856600e32ec3dd4493b` e o run remoto
  `30544422644` concluiu com sucesso em Setup Node, Pin npm, `npm ci`,
  typecheck e lint;
- o replay SQL foi executado em banco efêmero e parou na migration
  `20260708000000_create_partners.sql`; detalhes estão na seção de migrations;
- `npm run check`: gate local agregado para typecheck, lint e build.

Triagem AUD-12 em 29/07/2026:

- relatório detalhado em `security/dependency-audit-2026-07-29.md`;
- após consentimento específico, `npm audit --json` online reportou nove
  registros: cinco altos, três moderados, um baixo e nenhum crítico;
- com `--omit=dev`, restaram três moderados e um baixo;
- os cinco registros altos são exclusivos da cadeia de lint do ESLint;
- `npm audit --offline` retornou zero e foi descartado como evidência atual;
- os caminhos residuais estão em MCP, build/dev server e ESLint;
- não foi usado `npm audit fix --force`, override semver ou atualização major;
- antes de release/deploy, repetir a consulta online e revisar a decisão
  `decisions/0002-temporary-dependency-risk.md`.

Revalidação e consolidação em 13/08/2026:

- componentes e assets não importados das composições descartadas da Landing
  foram removidos; os JPGs ativos da seção Motivos foram preservados;
- `motion` e `@vercel/speed-insights` foram removidos porque não possuíam
  consumidor; o motion ativo permanece em CSS e no `<model-viewer>`;
- o audit anterior à correção focal retornou 14 registros no total e 12 com
  `--omit=dev`, sem críticos;
- `npm update fast-uri` alterou somente a resolução transitiva no lockfile de
  `3.1.4` para `3.1.5`, sem modificar `package.json`;
- o audit posterior retornou 13 registros no total: cinco altos, sete moderados,
  um baixo e nenhum crítico;
- os advisories residuais pertencem a outras cadeias e não foram mascarados com
  `npm audit fix --force` ou override incompatível.

Avisos residuais do build:

- chunk principal do cliente acima de 500 kB minificado;
- diretivas `"use client"` ignoradas pelo empacotador em dependências;
- imports não utilizados e opção `platform` originados no toolchain;
- sobrescritas esperadas de `main` e `assets` na configuração Cloudflare gerada.

Esses avisos não foram ocultados e devem ser triados em etapas próprias.

Uma entrega não deve ocultar essas falhas. Até os gates serem saneados, registre
se o erro é novo ou preexistente.

## Build

### Desacoplamento Lovable — Fases 0 e 1 (21/08/2026)

A Fase 0 registrou o baseline sem executar cutover: GitHub é a origem Git,
Supabase `porgyoqngtshxdxuwaft` permanece canônico, Cloudflare Worker e Lovable
são runtimes distintos, e `itasafety.com.br` continua apontando para o legado.
Deploy, DNS, autenticação cloud e MCP permaneceram congelados.

Na Fase 1, o wrapper `@lovable.dev/vite-tanstack-config` e seus plugins
exclusivos foram removidos do manifesto, lockfile e instalação. O build agora é
declarado diretamente em `vite.config.ts` com plugins oficiais. Naquele
checkpoint ainda permaneciam as integrações cloud-auth/MCP e a rota de
consentimento proprietária, tratadas nas fases seguintes.
`@cloudflare/vite-plugin`, sem consumidor no código e redundante com o
preset Nitro ativo, também foi removido.

Validação local executada após `npm prune`:

- `npm run typecheck`: passou;
- `npm run lint`: passou;
- `npm run build`: passou e gerou o Worker Cloudflare;
- `npm run build:github-pages`: passou, com 149 páginas prerenderizadas;
- smoke SSR: HTTP 200 em `/`, `/catalogo`, `/api/public/health` e no metadata
  endpoint do MCP;
- `npm audit --json` online: 11 registros — cinco altos, cinco moderados, um
  baixo e nenhum crítico. Os registros restantes exigem triagem separada; esta
  fase não aplicou `audit fix --force`, major ou override incompatível.

Nenhum artefato foi implantado. A decisão arquitetural está em
`decisions/0006-toolchain-nativo-sem-lovable.md`.

### Desacoplamento Lovable — Fases 2 e 3 (21/08/2026)

A Fase 2 removeu `@lovable.dev/cloud-auth-js` e sua integração órfã; autenticação
da aplicação continua atendida diretamente pelo cliente e middleware Supabase já
existentes. A Fase 3 substituiu `@lovable.dev/mcp-js` pelo SDK oficial
`@modelcontextprotocol/sdk`, manteve o endpoint `/mcp` protegido por JWT Supabase
e moveu o consentimento para `/oauth/consent`.

As rotas proprietárias `/.mcp/list-tools`, `/.mcp/invoke-tool/$tool` e
`/.lovable/oauth/consent` foram removidas. Em smoke local, elas responderam
`404`; `/catalogo` respondeu `200`; o endpoint MCP recusou token ausente e
inválido com `401`. Descoberta e invocação em memória confirmaram as quatro
ferramentas de leitura do catálogo.

Antes de publicar esta fase:

1. configurar no Supabase a URL de consentimento canônica `/oauth/consent` e as
   redirect URLs do domínio alvo;
2. confirmar `SUPABASE_URL` e publishable key no runtime alvo sem imprimir os
   valores;
3. definir a URL pública canônica por ambiente;
4. testar consentimento e `/mcp` com uma sessão real, incluindo negativas;
5. executar smoke pós-deploy e manter a versão anterior disponível para rollback.

Nenhuma configuração remota, deploy, DNS, commit ou push foi executado. A decisão
está em `decisions/0007-mcp-oficial-e-oauth-supabase.md`.

### Desacoplamento Lovable — Fase 4 local (21/08/2026)

Foram removidos os artefatos versionados `.lovable/project.json`,
`.lovable/mcp/manifest.json` e o plano interno da plataforma. A varredura do
código, manifestos, scripts, assets e artefatos recém-gerados não encontrou
referência Lovable ativa. ADRs e relatórios históricos continuam mencionando a
plataforma porque são evidência do estado anterior, não dependências de runtime.

`npm run build`:

1. executa Vite/TanStack Start;
2. gera cliente e Worker em `.output`;
3. filtra arquivos de `public`;
4. roda `verify-build-env.mjs`.

O verificador deve falhar se as variáveis públicas obrigatórias estiverem ausentes
ou se o bundle contiver um project ref Supabase diferente de
`porgyoqngtshxdxuwaft`.

O diretório inspecionado é determinado pelo ambiente de build e não por uma
busca genérica em artefatos possivelmente antigos:

- Vercel (`VERCEL=1`): `.vercel/output/static`;
- GitHub Pages (`GITHUB_PAGES=true` ou lifecycle `build:github-pages`):
  `dist/github-pages/client`;
- build padrão/Cloudflare: `.output/public`.

Diagnóstico somente leitura de 07/08/2026:

- Cloudflare detectou `bun.lock`, escolheu `bun install --frozen-lockfile` e
  parou antes do build porque o lockfile divergia do manifesto;
- Vercel concluiu as etapas Vite/Nitro e gerou `.vercel/output/static`, mas o
  verificador antigo procurou `.output/public` ou `dist/client`; com cache de
  build restaurado, o erro em `dist/client` não comprova o conteúdo do artefato
  Vercel recém-gerado;
- a reconciliação local remove `bun.lock` e torna o caminho do verificador
  específico por ambiente, sem upgrade de dependências;
- após a implementação, `npm ci`, typecheck e lint passaram; o build padrão
  confirmou `.output/public` e a simulação com `VERCEL=1` confirmou
  `.vercel/output/static`, ambos com valores públicos fictícios;
- os testes negativos sem variáveis e com project ref fictício incorreto foram
  bloqueados com código `1`;
- duas ocorrências depreciadas de `inputValidator()` reapareceram no commit
  automático do Lovable e foram novamente reconciliadas para `validator()`, sem
  alterar schemas ou handlers;
- `.vercel` foi incluído nos ignores do ESLint, junto aos demais outputs de
  build; isso exclui somente código gerado e mantém todos os avisos do fonte
  visíveis;
- a revalidação local em Node `24.16.0` passou em typecheck, lint e nos builds
  Cloudflare/Vercel, sem o aviso depreciado; a repetição em Node 22 não pôde ser
  executada porque o Docker daemon não estava ativo e não havia outro runtime
  Node instalado, portanto o Quality remoto do novo SHA continuará sendo o gate
  autoritativo para Node 22;
- nenhum provedor foi alterado, nenhum build foi publicado e o health HTTP 503
  do Vercel permanece uma pendência remota separada.

Correção local de 29/07/2026:

- as substituições manuais de `VITE_SUPABASE_URL` e
  `VITE_SUPABASE_PUBLISHABLE_KEY` foram removidas de `vite.config.ts`; a injeção
  volta a ser responsabilidade do Vite e de
  `@lovable.dev/vite-tanstack-config`;
- `scripts/verify-build-env.mjs` agora encerra com código `1` quando essas
  variáveis não foram incorporadas;
- `npm run build` passou localmente e o verificador confirmou
  `VITE_SUPABASE_*` no bundle local;
- a conexão foi selecionada em 06/08/2026, mas a publicação no Lovable continua
  pendente; o bundle remoto existente não comprova a incorporação do ref canônico
  até que um novo build seja publicado e inspecionado.

Reconciliação local de 06/08/2026, após o vínculo externo:

- o commit automático interno do Lovable incorporou a configuração pública em
  `src/integrations/supabase/client.ts`, removeu a resolução fail-closed por
  ambiente e alterou dependências sem sincronizar o lockfile;
- o commit interno não foi sincronizado ao GitHub. A reconciliação parte de
  `origin/main` e preserva a branch local de UI/UX em worktree separada;
- o cliente e o servidor continuam lazy, orientados por ambiente e fail-closed;
- a injeção manual duplicada foi removida de `vite.config.ts`;
- `package.json` voltou às versões presentes em `package-lock.json`, sem upgrade
  colateral;
- os tipos confirmados pelo catálogo canônico foram preservados;
- `verify-build-env.mjs` agora exige o ref canônico e rejeita qualquer outro ref
  Supabase encontrado no bundle;
- `npm ci`, typecheck e lint passaram;
- o build sem variáveis falhou como esperado, um ref incorreto foi rejeitado e o
  build com valores públicos fictícios no ref canônico passou;
- nenhum segredo real, publish, migration ou teste autenticado foi usado ou
  executado;
- a reconciliação foi commitada como `4982ca704f4f0ccddad33ca050266480240eb992`
  e enviada para `origin/reconcile/lovable-supabase-20260806`;
- o push isolado não disparou workflows: `quality.yml` executa em push apenas na
  `main`, além de `pull_request` e `workflow_dispatch`;
- o pull request [#1](https://github.com/FeeSz/itasafety/pull/1) foi aberto da
  branch de reconciliação para `main`, sem merge ou publicação;
- o workflow Quality `31118936956`, acionado pelo evento `pull_request` para o
  commit `bca061996dc27dcdb1514d769f0cdafa06a42069`, concluiu o job
  `static-analysis` com sucesso;
- o commit documental `1fc1a6c323f0a578e87116a7e7b6b861bb1918d4`
  atualizou o PR e acionou o run `31119315666`; durante a indisponibilidade do
  GitHub Actions de 06/08/2026, o job foi cancelado sem executar etapas e o run
  terminou como falha de infraestrutura, não como falha observada do código;
- o incidente foi resolvido pelo GitHub em 07/08/2026, e o run `31185659802`
  concluiu `static-analysis` com sucesso no commit documental
  `e3893458e996554b2617c4449895685e109dea11`;
- o PR continua sem merge. O check autoritativo é sempre o Quality do HEAD atual;
  cada novo commit invalida a suficiência de runs anteriores até obter seu
  próprio resultado verde;
- `npm ci` reportou 15 vulnerabilidades (1 baixa, 10 moderadas e 4 altas), que
  permanecem fora deste bloco de reconciliação e não foram mascaradas com
  `npm audit fix --force`.

### Gate atual do ambiente Lovable

Em 29/07/2026, o proprietário colocou a aplicação em standby operacional porque
a conexão do projeto Lovable ao Supabase depende de tokens/créditos do Lovable,
com reset previsto para 01/08/2026.

Após a seleção do vínculo em 06/08/2026:

- não realizar merge até a documentação do PR estar atualizada e o Quality do
  SHA final estar verde;
- não publicar o build antes do merge e da validação das configurações do
  destino;
- não prosseguir com os testes autenticados 1c e 1d;
- não executar as consultas seguintes da auditoria;
- preservar as correções locais e a documentação já produzida.

Smoke check público de 07/08/2026:

- Lovable: home HTTP 200 e `/api/public/health` HTTP 200 com `{"status":"ok"}`;
- Vercel: home HTTP 200 e `/api/public/health` HTTP 503;
- localhost: um processo já em execução respondeu HTTP 200 na porta 8080; o SHA
  servido não foi identificado neste smoke check;
- a inspeção dos assets públicos de Lovable e Vercel não encontrou o ref
  canônico como literal. Esse resultado não identifica outro ref nem valida a
  configuração do browser; o bundle corrigido continua classificado como
  `não implantado` e `não validado`.

O standby não impede typecheck, lint, build local, documentação, testes unitários
sem rede ou preparação de CI que não consulte nem altere serviços remotos.

## Deploy da aplicação

```bash
npm run deploy
```

Esse comando faz um novo build e publica usando:

```text
.output/server/wrangler.json
```

Antes:

- confirmar conta Cloudflare e Worker de destino;
- revisar `git diff` e documentação;
- executar gates;
- confirmar secrets;
- registrar versão anterior.

Depois:

- consultar deployment ativo;
- abrir `/api/public/health`;
- testar home, autenticação e uma rota protegida;
- registrar timestamp, versão e resultado.

Enquanto não houver domínio canônico definitivo, repetir esses testes em Lovable
e Vercel e identificar explicitamente qual URL foi validada.

## Supabase

### Ver vínculo

O project ref deve ser `porgyoqngtshxdxuwaft`. Arquivos sob `supabase/.temp`
são metadados locais ignorados pelo Git; não são prova suficiente do destino.
Confirme também a saída da própria CLI antes de aplicar.

### Migrations

Regras:

1. consultar estado remoto;
2. criar arquivo novo em `supabase/migrations/`;
3. nunca reescrever uma migration aplicada;
4. revisar locks, backfill e compatibilidade;
5. aplicar;
6. listar histórico remoto;
7. consultar objetos alterados;
8. regenerar tipos;
9. executar testes por papel;
10. documentar evidências e rollback.

Replay efêmero de 30/07/2026:

- Supabase CLI `2.109.1`;
- PostgreSQL Supabase `17.6.1.143`;
- 18 migrations copiadas com hashes idênticos ao repositório;
- as 11 primeiras migrations foram registradas;
- `20260708000000_create_partners.sql` falhou no terceiro statement com
  `SQLSTATE 42883: operator does not exist: app_role = text`;
- a policy compara `user_roles.role`, do tipo `app_role`, com
  `'admin'::text`;
- migrations posteriores não foram executadas;
- nenhuma migration aplicada foi editada e nenhuma migration nova foi criada;
- o ajuste depende primeiro da reconciliação do catálogo e histórico de
  produção.

### Tipos

Gerar apenas o schema público:

```bash
npx supabase gen types typescript --linked --schema public
```

Compare antes de substituir. Divergência inesperada exige investigação.

### Edge Function

Deploy da Edge Function e migration são etapas distintas. Após implantar:

- confirmar status e versão;
- conferir `verify_jwt`;
- executar smoke test autenticado;
- testar falha parcial e concorrência;
- não inferir igualdade de fonte somente pelo número da versão.

## Rotação de credencial do banco

Quando uma senha de banco for exposta:

1. interromper seu uso;
2. identificar todos os consumidores;
3. gerar nova senha forte no painel Supabase;
4. atualizar secret managers e ferramentas autorizadas;
5. invalidar a senha anterior;
6. testar conexões;
7. registrar somente data, responsáveis e resultado;
8. nunca registrar a senha nova.

A rotação pode causar indisponibilidade se consumidores não forem inventariados.
Por isso, exige coordenação do proprietário do projeto.

Evidência de 30/07/2026:

- o código versionado, Edge Functions, scripts, workflows e ambiente atual não
  possuem `DATABASE_URL`, `PGPASSWORD`, `POSTGRES_URL`, connection string
  PostgreSQL ou outro consumidor direto da senha;
- o endpoint direto do banco possui somente endereço IPv6 e a rede de teste não
  conseguiu alcançar a porta 5432;
- o Session Pooler respondeu como disponível na porta 5432;
- o proprietário executou `psql` em container descartável, informou a nova senha
  apenas no prompt interativo e executou um `SELECT` somente leitura;
- a conexão retornou database `postgres`, usuário efetivo `postgres` e timestamp
  `2026-07-30 15:09:37.559028+00`;
- nenhuma senha foi registrada em comando, screenshot, documentação ou arquivo;
- a home e o health check do Lovable retornaram HTTP 200;
- a home do Vercel retornou HTTP 200 e o health check continuou em HTTP 503
  `degraded`, estado independente da senha PostgreSQL e ainda pendente de
  reconciliação.

## Backups e rollback

Antes de migration de risco:

- confirmar backup/PITR disponível;
- preferir mudanças aditivas;
- separar remoções destrutivas;
- documentar rollback lógico;
- estimar lock de tabela;
- evitar DDL extensa no pico.

Rollback de código não reverte automaticamente schema.

## Observabilidade

Disponível:

- logs do Worker;
- logs da Edge Function;
- logs e painéis Supabase;
- `/api/public/health`;
- tela `/admin/status`.

Pendente:

- integração real com Sentry;
- alertas de volume EmailJS;
- alertas de erro por action;
- métricas de claim abandonado;
- correlação de cotação sem expor dados pessoais.

## Arquivos temporários e perfis

- não copie perfil de Chrome/Playwright ou sessão CLI para tentar contornar login;
- se uma cópia temporária for indispensável, informe antes origem, destino,
  conteúdo, motivo, retenção e descarte;
- não apague material do usuário sem autorização;
- prefira diretórios efêmeros controlados e registre o que foi criado;
- perfis Supabase CLI ou browser podem conter tokens e devem ser tratados como
  segredos.

## Registro de incidente

Documente:

- data e timezone;
- serviço afetado;
- detecção;
- impacto;
- linha do tempo;
- contenção;
- causa;
- correção;
- validação;
- ações preventivas;
- evidências sem segredos ou dados pessoais.
