import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SiteLayout } from "@/components/store/SiteLayout";
import { ProductBrowser } from "@/components/store/ProductBrowser";

const searchSchema = z.object({
  q: z.string().optional(),
  sort: z.enum(["newest", "price-asc", "price-desc", "rating", "popular"]).optional(),
  page: z.number().int().min(1).optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  max: z.number().optional(),
});

export const Route = createFileRoute("/shop")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Shop all products — Lumière" },
      {
        name: "description",
        content:
          "Browse the full Lumière catalogue: electronics, fashion, home & kitchen and beauty. Filter by category, brand, price and rating.",
      },
      { property: "og:title", content: "Shop all products — Lumière" },
      { property: "og:description", content: "Filter and sort the full Lumière catalogue." },
    ],
  }),
  component: Shop,
});

function Shop() {
  const search = Route.useSearch();
  return (
    <SiteLayout>
      <div className="container-page py-10">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold sm:text-4xl">Shop everything</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {search.q ? `Results for “${search.q}”` : "The complete Lumière catalogue."}
          </p>
        </header>
        <ProductBrowser search={search} basePath="/shop" />
      </div>
    </SiteLayout>
  );
}
