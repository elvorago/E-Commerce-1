import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SiteLayout } from "@/components/store/SiteLayout";
import { ProductBrowser } from "@/components/store/ProductBrowser";

const searchSchema = z.object({
  q: z.string().optional(),
  sort: z.enum(["newest", "price-asc", "price-desc", "rating", "popular"]).optional(),
  page: z.number().int().min(1).optional(),
  brand: z.string().optional(),
  max: z.number().optional(),
});

export const Route = createFileRoute("/deals")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Deals & offers — Lumière" },
      {
        name: "description",
        content:
          "Every discounted product at Lumière in one place. Season-end pricing on electronics, fashion, home and beauty.",
      },
      { property: "og:title", content: "Deals & offers — Lumière" },
      { property: "og:description", content: "Every discounted Lumière product in one place." },
    ],
  }),
  component: Deals,
});

function Deals() {
  const search = Route.useSearch();
  return (
    <SiteLayout>
      <div className="container-page py-10">
        <header className="gradient-hero mb-8 rounded-3xl border border-border p-8 sm:p-12">
          <h1 className="text-3xl font-semibold sm:text-4xl">Deals & offers</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Everything currently discounted. Prices shown are final — no codes needed.
          </p>
        </header>
        <ProductBrowser search={search} basePath="/deals" onlyDeals />
      </div>
    </SiteLayout>
  );
}
