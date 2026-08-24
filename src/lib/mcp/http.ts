import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js";
import type { OAuthProtectedResourceMetadata } from "@modelcontextprotocol/sdk/shared/auth.js";
import { createClient } from "@supabase/supabase-js";
import { createItaSafetyMcpServer } from "./index";

const MCP_RESOURCE_PATH = "/mcp";
const MCP_METADATA_PATH = "/.well-known/oauth-protected-resource";
const AUTHENTICATED_AUDIENCE = "authenticated";

type SupabaseRuntimeConfig = {
  url: string;
  publishableKey: string;
};

function readSupabaseRuntimeConfig(): SupabaseRuntimeConfig | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) return null;
  return { url: url.replace(/\/+$/, ""), publishableKey };
}

function resourceMetadataUrl(request: Request) {
  return new URL(MCP_METADATA_PATH, request.url).toString();
}

function jsonResponse(body: unknown, status: number, headers?: HeadersInit) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "cache-control": "no-store",
      "content-type": "application/json; charset=utf-8",
      ...headers,
    },
  });
}

function unauthorized(request: Request, message = "Bearer token ausente ou inválido.") {
  return jsonResponse({ error: "unauthorized", message }, 401, {
    "www-authenticate": `Bearer resource_metadata="${resourceMetadataUrl(request)}"`,
  });
}

function hasAuthenticatedAudience(audience: unknown) {
  if (typeof audience === "string") return audience === AUTHENTICATED_AUDIENCE;
  return Array.isArray(audience) && audience.includes(AUTHENTICATED_AUDIENCE);
}

function readScopes(scope: unknown) {
  if (typeof scope !== "string") return [];
  return scope.split(/\s+/).filter(Boolean);
}

async function authenticateMcpRequest(request: Request): Promise<AuthInfo | Response> {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return unauthorized(request);

  const token = authorization.slice("Bearer ".length).trim();
  if (!token || token.length > 8_192) return unauthorized(request);

  const config = readSupabaseRuntimeConfig();
  if (!config) {
    console.error("[MCP] Supabase server configuration is missing.");
    return jsonResponse(
      {
        error: "service_unavailable",
        message: "A autenticação do catálogo está temporariamente indisponível.",
      },
      503,
    );
  }

  const supabase = createClient(config.url, config.publishableKey, {
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  let claimsResult: Awaited<ReturnType<typeof supabase.auth.getClaims>>;
  try {
    claimsResult = await supabase.auth.getClaims(token);
  } catch {
    console.error("[MCP] Supabase token verification is unavailable.");
    return jsonResponse(
      {
        error: "service_unavailable",
        message: "A autenticação do catálogo está temporariamente indisponível.",
      },
      503,
    );
  }

  const { data, error } = claimsResult;
  const claims = data?.claims;
  const expectedIssuer = `${config.url}/auth/v1`;

  if (
    error ||
    !claims ||
    typeof claims.sub !== "string" ||
    claims.sub.length === 0 ||
    claims.iss !== expectedIssuer ||
    !hasAuthenticatedAudience(claims.aud)
  ) {
    return unauthorized(request);
  }

  const clientId =
    typeof claims.client_id === "string" && claims.client_id.length > 0
      ? claims.client_id
      : claims.sub;

  return {
    token,
    clientId,
    scopes: readScopes(claims.scope),
    expiresAt: typeof claims.exp === "number" ? claims.exp : undefined,
    extra: {
      issuer: claims.iss,
      subject: claims.sub,
    },
  };
}

export async function handleMcpRequest(request: Request) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        allow: "GET, POST, DELETE, OPTIONS",
      },
    });
  }

  const authInfo = await authenticateMcpRequest(request);
  if (authInfo instanceof Response) return authInfo;

  const requestUrl = new URL(request.url);
  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
    enableDnsRebindingProtection: true,
    allowedHosts: [requestUrl.host],
  });
  const server = createItaSafetyMcpServer();

  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request, { authInfo });
    const headers = new Headers(response.headers);
    headers.set("cache-control", "no-store");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch (error) {
    console.error(
      "[MCP] Request failed.",
      error instanceof Error ? error.message : "Unknown error",
    );
    return jsonResponse(
      {
        jsonrpc: "2.0",
        error: { code: -32603, message: "Não foi possível processar a solicitação MCP." },
        id: null,
      },
      500,
    );
  }
}

export function handleMcpProtectedResourceMetadata(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return jsonResponse({ error: "method_not_allowed", message: "Método não permitido." }, 405, {
      allow: "GET, HEAD",
    });
  }

  const config = readSupabaseRuntimeConfig();
  if (!config) {
    return jsonResponse(
      {
        error: "service_unavailable",
        message: "Os metadados de autenticação estão temporariamente indisponíveis.",
      },
      503,
    );
  }

  const metadata: OAuthProtectedResourceMetadata = {
    resource: new URL(MCP_RESOURCE_PATH, request.url).toString(),
    authorization_servers: [`${config.url}/auth/v1`],
    bearer_methods_supported: ["header"],
    scopes_supported: [],
    resource_name: "Catálogo ItaSafety",
  };

  if (request.method === "HEAD") {
    return new Response(null, {
      status: 200,
      headers: {
        "cache-control": "public, max-age=300",
        "content-type": "application/json; charset=utf-8",
      },
    });
  }

  return jsonResponse(metadata, 200, { "cache-control": "public, max-age=300" });
}
