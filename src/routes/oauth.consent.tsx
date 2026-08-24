import { createFileRoute, redirect } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import Eyebrow from "@/components/ui/Eyebrow";
import { supabase } from "@/integrations/supabase/client";
import { IS_VISUAL_MODE } from "@/lib/visual-mode";

type AuthOAuthClient = {
  getAuthorizationDetails: (id: string) => Promise<{
    data: {
      client?: { name?: string; client_name?: string; redirect_uri?: string } | null;
      scopes?: string[] | null;
      requested_scopes?: string[] | null;
      redirect_url?: string | null;
      redirect_to?: string | null;
    } | null;
    error: { message: string } | null;
  }>;
  approveAuthorization: (id: string) => Promise<{
    data: { redirect_url?: string | null; redirect_to?: string | null } | null;
    error: { message: string } | null;
  }>;
  denyAuthorization: (id: string) => Promise<{
    data: { redirect_url?: string | null; redirect_to?: string | null } | null;
    error: { message: string } | null;
  }>;
};

function authOAuth(): AuthOAuthClient {
  return (supabase.auth as unknown as { oauth: AuthOAuthClient }).oauth;
}

export const Route = createFileRoute("/oauth/consent")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    authorization_id: typeof search.authorization_id === "string" ? search.authorization_id : "",
  }),
  beforeLoad: async ({ search, location }) => {
    if (IS_VISUAL_MODE) throw redirect({ to: "/" });

    if (!search.authorization_id) {
      throw new Error("Solicitação de autorização inválida: identificador ausente.");
    }

    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      const next = location.pathname + location.searchStr;
      throw redirect({ to: "/auth", search: { next } as never });
    }
  },
  loader: async ({ location }) => {
    const authorizationId = new URLSearchParams(location.search).get("authorization_id");
    if (!authorizationId) throw new Error("Identificador de autorização ausente.");

    const { data, error } = await authOAuth().getAuthorizationDetails(authorizationId);
    if (error) throw new Error(error.message);

    const immediateRedirect = data?.redirect_url ?? data?.redirect_to;
    if (immediateRedirect && !data?.client) window.location.assign(immediateRedirect);
    return data;
  },
  component: ConsentPage,
  errorComponent: ({ error }) => <ConsentError error={error} />,
});

function ConsentError({ error }: { error: unknown }) {
  return (
    <main className="flex min-h-dvh items-center bg-background px-4 py-16">
      <section className="mx-auto w-full max-w-xl" aria-labelledby="consent-error-title">
        <Eyebrow>Autorização interrompida</Eyebrow>
        <h1
          id="consent-error-title"
          className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-foreground"
        >
          Não foi possível abrir esta solicitação
        </h1>
        <p className="mt-4 text-body-sm text-foreground-muted" role="alert">
          {error instanceof Error ? error.message : "A solicitação não pôde ser processada."}
        </p>
        <Button className="mt-8" onClick={() => window.location.assign("/catalogo")}>
          Voltar ao catálogo
        </Button>
      </section>
    </main>
  );
}

function ConsentPage() {
  const details = Route.useLoaderData();
  const { authorization_id: authorizationId } = Route.useSearch();
  const [busyAction, setBusyAction] = useState<"approve" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const clientName =
    details?.client?.name ?? details?.client?.client_name ?? "um aplicativo externo";
  const scopes = details?.scopes ?? details?.requested_scopes ?? [];

  async function decide(approve: boolean) {
    setBusyAction(approve ? "approve" : "deny");
    setError(null);

    const oauth = authOAuth();
    const result = approve
      ? await oauth.approveAuthorization(authorizationId)
      : await oauth.denyAuthorization(authorizationId);

    if (result.error) {
      setBusyAction(null);
      setError(result.error.message);
      return;
    }

    const target = result.data?.redirect_url ?? result.data?.redirect_to;
    if (!target) {
      setBusyAction(null);
      setError("O servidor de autorização não informou o endereço de retorno.");
      return;
    }

    window.location.assign(target);
  }

  return (
    <main className="flex min-h-dvh items-center bg-background px-4 py-16">
      <section className="mx-auto w-full max-w-xl" aria-labelledby="consent-title">
        <div className="flex items-center gap-4">
          <ShieldCheck className="size-6 text-primary" aria-hidden />
          <Eyebrow>Permissão de acesso</Eyebrow>
        </div>

        <h1
          id="consent-title"
          className="mt-8 text-3xl font-semibold leading-tight tracking-tight text-foreground md:text-4xl"
        >
          Conectar {clientName} à ItaSafety
        </h1>
        <p className="mt-4 max-w-lg text-body-sm text-foreground-muted">
          Revise a solicitação antes de permitir que este aplicativo consulte as ferramentas do
          catálogo em seu nome.
        </p>

        {details?.client?.redirect_uri && (
          <div className="mt-8 bg-surface-sunken px-4 py-4">
            <p className="text-caption font-semibold text-foreground">Endereço de retorno</p>
            <p className="mt-2 break-all font-mono text-caption text-foreground-muted">
              {details.client.redirect_uri}
            </p>
          </div>
        )}

        {scopes.length > 0 && (
          <div className="mt-8">
            <h2 className="text-body-sm font-semibold text-foreground">Permissões solicitadas</h2>
            <ul className="mt-4 space-y-2 text-body-sm text-foreground-muted">
              {scopes.map((scope) => (
                <li key={scope} className="flex items-start gap-2">
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" aria-hidden />
                  <span>{scope}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="mt-8 text-caption text-foreground-muted">
          Esta autorização não altera as permissões da sua conta nem as políticas de acesso da
          ItaSafety.
        </p>

        {error && (
          <p className="mt-4 text-body-sm font-medium text-danger" role="alert" aria-live="polite">
            {error}
          </p>
        )}

        <div className="mt-8 flex flex-col gap-4 sm:flex-row">
          <Button
            type="button"
            size="lg"
            isLoading={busyAction === "approve"}
            disabled={busyAction !== null}
            onClick={() => decide(true)}
          >
            Autorizar acesso
          </Button>
          <Button
            type="button"
            size="lg"
            variant="outline"
            isLoading={busyAction === "deny"}
            disabled={busyAction !== null}
            onClick={() => decide(false)}
          >
            Recusar
          </Button>
        </div>
      </section>
    </main>
  );
}
