import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { ProductCard, ProductCardSkeleton } from "@/components/store/ProductCard";
import { listProducts } from "@/lib/catalog.functions";
import { formatPrice } from "@/lib/format";
import type { ProductRow } from "@/lib/store-types";
import { useState } from "react";

export interface BrowserSearch {
  q?: string | undefined;
  sort?: "newest" | "price-asc" | "price-desc" | "rating" | "popular" | undefined;
  page?: number | undefined;
  brand?: string | undefined;
  max?: number | undefined;
  category?: string | undefined;
}

const PER_PAGE = 12;

export function ProductBrowser({
  search,
  basePath,
  categorySlug,
  onlyDeals,
}: {
  search: BrowserSearch;
  basePath: "/shop" | "/deals";
  categorySlug?: string;
  onlyDeals?: boolean;
}) {
  const navigate = useNavigate();
  const [maxPrice, setMaxPrice] = useState<number>(search.max ?? 200000);
  const page = search.page ?? 1;
  const sort = search.sort ?? "newest";

  const query = useQuery({
    queryKey: ["products", { ...search, categorySlug, onlyDeals, sort, page }],
    queryFn: () =>
      listProducts({
        data: {
          categorySlug,
          q: search.q,
          brand: search.brand,
          maxPrice: search.max,
          sort,
          page,
          perPage: PER_PAGE,
          onlyDeals,
        },
      }),
  });

  function setSearch(next: Partial<BrowserSearch>) {
    navigate({
      to: basePath,
      search: (prev: BrowserSearch) => ({ ...prev, ...next }),
    });
  }

  const total = query.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const items = (query.data?.items ?? []) as ProductRow[];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <SlidersHorizontal className="h-4 w-4" />
          {query.isLoading ? "Loading…" : `${total} product${total === 1 ? "" : "s"}`}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex min-w-52 items-center gap-3">
            <span className="whitespace-nowrap text-xs text-muted-foreground">
              Under {formatPrice(maxPrice)}
            </span>
            <Slider
              value={[maxPrice]}
              min={1000}
              max={200000}
              step={1000}
              onValueChange={(v) => setMaxPrice(v[0] ?? 200000)}
              onValueCommit={(v) => setSearch({ max: v[0], page: 1 })}
              className="w-36"
              aria-label="Maximum price"
            />
          </div>

          <Select
            value={sort}
            onValueChange={(value) => setSearch({ sort: value as BrowserSearch["sort"], page: 1 })}
          >
            <SelectTrigger className="w-44 bg-background">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="popular">Most popular</SelectItem>
              <SelectItem value="rating">Top rated</SelectItem>
              <SelectItem value="price-asc">Price: low to high</SelectItem>
              <SelectItem value="price-desc">Price: high to low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {query.isError ? (
        <div className="surface-card p-10 text-center">
          <p className="font-medium">We couldn't load products.</p>
          <Button className="mt-4 rounded-full" onClick={() => query.refetch()}>
            Try again
          </Button>
        </div>
      ) : query.isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <h2 className="text-lg font-semibold">No products match those filters</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Try widening your price range or clearing the search term.
          </p>
          <Button
            variant="outline"
            className="mt-5 rounded-full"
            onClick={() => {
              setMaxPrice(200000);
              navigate({ to: basePath, search: {} });
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {pages > 1 ? (
            <div className="mt-10 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                disabled={page <= 1}
                onClick={() => setSearch({ page: page - 1 })}
              >
                Previous
              </Button>
              <span className="px-3 text-sm text-muted-foreground">
                Page {page} of {pages}
              </span>
              <Button
                variant="outline"
                className="rounded-full"
                disabled={page >= pages}
                onClick={() => setSearch({ page: page + 1 })}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
