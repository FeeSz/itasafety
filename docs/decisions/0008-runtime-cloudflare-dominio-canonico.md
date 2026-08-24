# ADR 0008 — Runtime Cloudflare e domínio canônico

- Status: aceita; cutover remoto pendente
- Data: 24/08/2026

## Contexto

O projeto possuía referências concorrentes a Lovable, Vercel, GitHub Pages,
`workers.dev` e ao domínio raiz. Runtime, origem operacional e domínio público
precisam ser tratados como decisões distintas: um build saudável em um provedor
não comprova DNS, TLS, variáveis, OAuth ou fluxos autenticados no domínio final.

Na verificação somente leitura de 24/08/2026:

- `wrangler.jsonc` e o artefato Nitro gerado identificaram o Worker `itasafety`;
- `SITE_URL` e `VITE_SITE_URL` já apontavam para `https://itasafety.com.br`;
- `https://itasafety.itasafety.workers.dev/` e `/api/public/health` responderam
  HTTP 200;
- o preview `de9ed791-itasafety.itasafety.workers.dev` respondeu HTTP 200 e
  declarou `X-Robots-Tag: noindex`;
- o domínio raiz e `www` ainda resolveram para `187.45.195.65`, com certificado
  incompatível e HTTP 500 no Apache legado quando a validação TLS foi ignorada;
- o Wrangler local não estava autenticado, impedindo confirmar versão ativa,
  rotas, secrets e rollback remoto.

## Decisão

1. O Cloudflare Worker `itasafety` é o runtime canônico da aplicação.
2. `https://itasafety.itasafety.workers.dev` é a origem operacional de validação
   enquanto o domínio público não tiver sido migrado.
3. `https://itasafety.com.br` é o domínio público canônico alvo. Produção deve
   usar essa origem para `SITE_URL`, `VITE_SITE_URL`, canonical, Open Graph,
   sitemap, callbacks OAuth e metadata do MCP.
4. Após o cutover, `https://www.itasafety.com.br` deve redirecionar de forma
   permanente para o domínio raiz.
5. Lovable, Vercel e GitHub Pages não são runtimes canônicos de produção.
6. Nenhuma rota customizada, configuração DNS ou certificado será alterado antes
   de cumprir o gate de cutover.

## Gate de cutover

1. Consolidar e versionar o working tree com os quality gates locais verdes.
2. Confirmar conta, zona, versão ativa, variáveis, secrets e rollback no
   Cloudflare sem expor valores sensíveis.
3. Publicar e validar um preview imutável do commit candidato.
4. Configurar domínio customizado e confirmar emissão do certificado.
5. Reconciliar no Supabase as URLs de site, redirects e consentimento OAuth.
6. Testar login, consentimento e MCP com JWT real, além dos casos negativos.
7. Executar o cutover DNS controlado, validar apex e `www` e preservar uma rota
   de retorno ao servidor anterior durante a janela de observação.

## Consequências

O código passa a produzir URLs canônicas estáveis para o domínio final, mas o
domínio permanece indisponível até a execução do gate remoto. Nenhum deploy,
alteração DNS, configuração Supabase ou migração de banco faz parte desta ADR.
O rollback do cutover deve restaurar o apontamento anterior e a versão anterior
do Worker; o cutover não deve coincidir com migration de banco.
