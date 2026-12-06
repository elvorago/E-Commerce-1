import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout } from "@/components/store/SiteLayout";
import { ProductCard } from "@/components/store/ProductCard";
import { useWishlist } from "@/lib/store-hooks";
import type { ProductRow } from "@/lib/store-types";

export const Route = createFileRoute("/_authenticated/account/wishlist")({
  head: () => ({
    meta: [
      { title: "Your wishlist — Lumière" },
      { name: "description", content: "Everything you've saved for later at Lumière." },
      { property: "og:title", content: "Your wishlist — Lumière" },
      { property: "og:description", content: "Everything you've saved for later." },
    ],
  }),
  component: WishlistPage,
});

function WishlistPage() {
  const { data, isLoading } = useWishlist();
  const products = (data ?? [])
    .map((row) => row.products as unknown as ProductRow | null)
    .filter((p): p is ProductRow => Boolean(p));

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <h1 className="text-3xl font-semibold sm:text-4xl">Wishlist</h1>

        {isLoading ? (
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="surface-card mt-8 p-16 text-center">
            <Heart className="mx-auto h-10 w-10 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-semibold">Nothing saved yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Tap the heart on any product to keep it here.
            </p>
            <Button asChild className="mt-6 rounded-full px-7">
              <Link to="/shop">Browse products</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
