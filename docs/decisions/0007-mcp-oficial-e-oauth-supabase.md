# 0007 — MCP oficial e OAuth Supabase

- Status: aceita localmente; promoção remota pendente
- Data: 21/08/2026

## Contexto

Após a remoção do wrapper de build, o runtime ainda dependia de
`@lovable.dev/mcp-js`, mantinha endpoints REST proprietários em `/.mcp/*` e
usava `/.lovable/oauth/consent`. A integração
`@lovable.dev/cloud-auth-js` não possuía consumidor no código, enquanto a
autenticação normal da aplicação já era atendida diretamente pelo Supabase.

A remoção não poderia transformar o catálogo em endpoint anônimo, substituir
OAuth por confiança no browser ou introduzir `service_role` no fluxo MCP.

## Decisão

- remover a integração cloud-auth órfã e sua dependência;
- substituir o runtime MCP proprietário por
  `@modelcontextprotocol/sdk@1.30.0`;
- manter `/mcp` como transporte Streamable HTTP stateless;
- preservar as quatro ferramentas somente leitura existentes;
- autenticar cada request com `supabase.auth.getClaims()` e exigir `sub`, issuer
  derivado da `SUPABASE_URL` do servidor e audience `authenticated`;
- publicar metadados em `/.well-known/oauth-protected-resource`;
- mover o consentimento para `/oauth/consent`, usando a API OAuth do Supabase;
- remover `/.mcp/list-tools`, `/.mcp/invoke-tool/$tool` e
  `/.lovable/oauth/consent`;
- remover manifestos e metadados versionados sob `.lovable/`, preservando a
  história relevante em ADRs e documentos de auditoria neutros à plataforma.

## Segurança

Token ausente, vazio, excessivamente longo ou com claims inválidos retorna
`401`. Configuração ausente ou indisponibilidade do verificador retorna `503`,
sem fallback anônimo. As respostas não são cacheadas e erros enviados ao cliente
não incluem token, stack trace ou detalhe interno. A publishable key valida o
JWT; `service_role` não participa desse fluxo.

O transporte habilita proteção de DNS rebinding e aceita apenas o host da
requisição. O endpoint anuncia o metadata OAuth no header
`WWW-Authenticate`, seguindo o contrato do SDK oficial.

## Evidência local

- typecheck, lint e build Cloudflare passaram;
- metadata OAuth respondeu `200`;
- `/mcp` respondeu `401` sem token e com token inválido;
- as três rotas proprietárias removidas responderam `404`;
- o SDK oficial listou as quatro ferramentas e executou `search_products` em
  teste de protocolo em memória;
- o bundle de servidor passou a conter o SDK oficial, sem o chunk proprietário.
- código, manifestos, scripts, assets e builds recém-gerados não contêm
  referência Lovable ativa.

O consentimento completo e a chamada HTTP com JWT real permanecem `não
confirmados`, pois exigem configuração e sessão do ambiente alvo. Nenhum deploy
ou alteração remota integra esta decisão.

## Consequências

O protocolo deixa de depender de APIs proprietárias e passa a seguir o SDK
oficial. Clientes que usavam os endpoints REST removidos precisam migrar para
MCP. A URL de consentimento configurada no Supabase precisa ser atualizada antes
da promoção; sem isso, o fluxo OAuth real pode falhar apesar do build local.

## Alternativas rejeitadas

- manter os endpoints proprietários como camada de compatibilidade: rejeitado
  por prolongar o acoplamento e ampliar a superfície de API;
- tornar `/mcp` público: rejeitado por enfraquecer a fronteira de autenticação;
- usar `service_role` para simplificar acesso: rejeitado por privilégio
  excessivo e risco de bypass de RLS.

## Rollback

Reverter esta ADR restaura os pacotes, handlers e rotas anteriores. O rollback
é apenas de aplicação; não exige migration. Se a URL de consentimento já tiver
sido alterada no Supabase durante uma promoção futura, ela também deve ser
restaurada de forma coordenada.

## Gate de promoção

Antes de deploy: confirmar variáveis do runtime, atualizar URLs OAuth no
Supabase, validar login/consentimento com usuário real, executar casos negativos
do MCP e preparar rollback da versão anterior. O deploy, DNS e alterações
remotas exigem autorização separada.
