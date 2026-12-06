import { Link } from "@tanstack/react-router";
import { Heart, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/store/StarRating";
import { discountPercent, effectivePrice, formatPrice } from "@/lib/format";
import { productImage, type ProductRow } from "@/lib/store-types";
import { useCartMutations, useWishlistMutations } from "@/lib/store-hooks";
import { cn } from "@/lib/utils";

export function ProductCard({ product, className }: { product: ProductRow; className?: string }) {
  const { add } = useCartMutations();
  const { toggle } = useWishlistMutations();
  const off = discountPercent(product);
  const outOfStock = product.stock <= 0;

  return (
    <article className={cn("group surface-card hover-lift flex flex-col overflow-hidden", className)}>
      <div className="relative aspect-square overflow-hidden bg-surface">
        <Link to="/product/$slug" params={{ slug: product.slug }} aria-label={product.name}>
          <img
            src={productImage(product)}
            alt={product.name}
            loading="lazy"
            width={900}
            height={900}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </Link>
        <div className="absolute left-3 top-3 flex flex-col gap-2">
          {off ? <Badge className="bg-sale text-sale-foreground">-{off}%</Badge> : null}
          {outOfStock ? <Badge variant="secondary">Out of stock</Badge> : null}
        </div>
        <Button
          type="button"
          size="icon"
          variant="secondary"
          aria-label="Add to wishlist"
          onClick={() => toggle.mutate(product.id)}
          className="absolute right-3 top-3 h-9 w-9 rounded-full opacity-0 shadow-soft transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        >
          <Heart className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        {product.brand ? (
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {product.brand}
          </span>
        ) : null}
        <Link
          to="/product/$slug"
          params={{ slug: product.slug }}
          className="line-clamp-2 text-sm font-semibold leading-snug transition-colors hover:text-primary"
        >
          {product.name}
        </Link>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <StarRating value={Number(product.rating)} />
          <span>({product.review_count})</span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>
            <span className="text-base font-semibold">{formatPrice(effectivePrice(product))}</span>
            {off ? (
              <span className="ml-2 text-xs text-muted-foreground line-through">
                {formatPrice(product.price)}
              </span>
            ) : null}
          </div>
          <Button
            size="sm"
            className="rounded-full"
            disabled={outOfStock || add.isPending}
            onClick={() => add.mutate({ productId: product.id })}
          >
            <ShoppingBag className="mr-1.5 h-3.5 w-3.5" />
            Add
          </Button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="surface-card overflow-hidden">
      <div className="aspect-square animate-pulse bg-muted" />
      <div className="space-y-2 p-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
