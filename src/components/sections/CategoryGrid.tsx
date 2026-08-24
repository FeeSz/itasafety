import CategoryCard from "@/components/catalog/CategoryCard";
import { CATEGORIES } from "@/lib/categories";
import { LOCAL_CATALOG_PRODUCTS } from "@/lib/products";

const productCountByCategory = LOCAL_CATALOG_PRODUCTS.reduce<Map<string, number>>(
  (counts, product) => {
    counts.set(product.categorySlug, (counts.get(product.categorySlug) ?? 0) + 1);
    return counts;
  },
  new Map(),
);

export default function CategoryGrid({ limit }: { limit?: number }) {
  const categories = typeof limit === "number" ? CATEGORIES.slice(0, limit) : CATEGORIES;

  return (
    <ul className="grid grid-cols-1 gap-x-12 md:grid-cols-2" role="list">
      {categories.map((category) => (
        <li key={category.slug}>
          <CategoryCard
            category={category}
            productCount={productCountByCategory.get(category.slug) ?? 0}
          />
        </li>
      ))}
    </ul>
  );
}
