import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight } from "lucide-react";
import CategoryGrid from "@/components/sections/CategoryGrid";
import Container from "@/components/ui/Container";
import Eyebrow from "@/components/ui/Eyebrow";
import { CATEGORIES } from "@/lib/categories";
import { LOCAL_CATALOG_PRODUCTS } from "@/lib/products";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/categorias")({
  head: () =>
    pageMeta({
      title: "Categorias de EPI — ItaSafety",
      description:
        "Consulte o índice de categorias atualmente publicado pela ItaSafety e acesse os produtos relacionados a cada área de proteção.",
      path: "/categorias",
    }),
  component: CategoriesPage,
});

function CategoriesPage() {
  return (
    <div className="bg-background">
      <section className="border-b border-border bg-surface" aria-labelledby="categories-title">
        <Container className="py-12 sm:py-16 lg:py-24">
          <nav aria-label="Navegação estrutural">
            <ol className="flex items-center gap-2 text-label font-medium text-foreground-muted">
              <li>
                <Link
                  to="/catalogo"
                  className="focus-ring motion-colors rounded-sm hover:text-primary"
                >
                  Catálogo
                </Link>
              </li>
              <li aria-hidden>
                <ChevronRight className="size-4" />
              </li>
              <li aria-current="page" className="font-semibold text-foreground">
                Categorias
              </li>
            </ol>
          </nav>

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
            <div className="max-w-3xl">
              <Eyebrow>Catálogo ItaSafety</Eyebrow>
              <h1 id="categories-title" className="mt-4 text-h1 font-semibold text-foreground">
                Encontre por categoria.
              </h1>
              <p className="mt-4 max-w-2xl text-body-lg text-foreground-muted">
                Acesse as linhas de proteção do catálogo e avance direto para os produtos de cada
                categoria.
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-8 border-t border-border pt-8 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <dt className="text-caption font-medium uppercase tracking-widest text-foreground-muted">
                  Categorias
                </dt>
                <dd className="mt-2 text-h3 font-semibold tabular-nums text-foreground">
                  {CATEGORIES.length}
                </dd>
              </div>
              <div>
                <dt className="text-caption font-medium uppercase tracking-widest text-foreground-muted">
                  Produtos
                </dt>
                <dd className="mt-2 text-h3 font-semibold tabular-nums text-foreground">
                  {LOCAL_CATALOG_PRODUCTS.length}
                </dd>
              </div>
            </dl>
          </div>
        </Container>
      </section>

      <section className="section-functional" aria-labelledby="categories-index-title">
        <Container>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <h2
              id="categories-index-title"
              className="text-h3 font-semibold tracking-tight text-foreground"
            >
              Escolha uma categoria
            </h2>
            <p className="max-w-md text-body-sm text-foreground-muted sm:text-right">
              Cada acesso leva à seleção completa publicada naquela linha.
            </p>
          </div>
          <div className="mt-8">
            <CategoryGrid />
          </div>
        </Container>
      </section>

      <section className="border-t border-border bg-surface" aria-label="Ajuda para escolher">
        <Container className="flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-body font-medium text-foreground">
            Não encontrou a categoria certa para sua necessidade?
          </p>
          <Link
            to="/contato"
            className="focus-ring motion-colors group inline-flex min-h-11 items-center gap-2 self-start rounded-sm text-label font-semibold text-primary hover:text-primary-hover sm:self-auto"
          >
            Falar com a equipe
            <ArrowRight
              className="motion-transform size-4 group-hover:translate-x-1 group-focus-visible:translate-x-1"
              aria-hidden
            />
          </Link>
        </Container>
      </section>
    </div>
  );
}
