import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { Category } from "@/lib/categories";

export default function CategoryCard({
  category,
  productCount,
}: {
  category: Category;
  productCount: number;
}) {
  const Icon = category.icon;
  const productLabel = productCount === 1 ? "produto" : "produtos";

  return (
    <Link
      to="/departamento/$slug"
      params={{ slug: category.slug }}
      aria-label={`Ver ${productCount} ${productLabel} de ${category.title}`}
      className="focus-ring group grid min-h-32 grid-cols-[3rem_minmax(0,1fr)_2rem] items-center gap-4 border-t border-border py-6 sm:min-h-40 sm:grid-cols-[4rem_minmax(0,1fr)_2rem] sm:gap-6 sm:py-8"
    >
      <span className="motion-colors grid size-12 place-items-center text-primary sm:size-16">
        <Icon className="size-7 sm:size-8" strokeWidth={1.5} aria-hidden />
      </span>

      <span className="min-w-0">
        <span className="motion-colors block text-h3 font-semibold tracking-tight text-foreground group-hover:text-primary group-focus-visible:text-primary">
          {category.title}
        </span>
        <span className="mt-2 block text-body-sm font-medium text-foreground-muted">
          <span className="tabular-nums">{productCount}</span> {productLabel} no catálogo
        </span>
      </span>

      <ArrowRight
        className="motion-control size-5 text-foreground-subtle opacity-60 group-hover:translate-x-1 group-hover:text-primary group-hover:opacity-100 group-focus-visible:translate-x-1 group-focus-visible:text-primary group-focus-visible:opacity-100"
        aria-hidden
      />
    </Link>
  );
}
