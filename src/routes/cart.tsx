import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SiteLayout } from "@/components/store/SiteLayout";
import { useCart, useCartMutations } from "@/lib/store-hooks";
import { useAuth } from "@/lib/auth";
import { effectivePrice, formatPrice } from "@/lib/format";
import { buildTotals, productImage } from "@/lib/store-types";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your cart — Lumière" },
      { name: "description", content: "Review the items in your Lumière shopping cart before checkout." },
      { property: "og:title", content: "Your cart — Lumière" },
      { property: "og:description", content: "Review your Lumière cart before checkout." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { user, loading } = useAuth();
  const { data: lines, isLoading } = useCart();
  const { updateQty, remove } = useCartMutations();

  const items = lines ?? [];
  const subtotal = items.reduce(
    (sum, line) => sum + (line.products ? effectivePrice(line.products) * line.quantity : 0),
    0,
  );
  const totals = buildTotals(subtotal);

  if (!loading && !user) {
    return (
      <SiteLayout>
        <div className="container-page py-24 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
          <h1 className="mt-4 text-2xl font-semibold">Sign in to see your cart</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your cart is saved to your account so it follows you across devices.
          </p>
          <Button asChild className="mt-6 rounded-full px-7">
            <Link to="/auth">Sign in or create an account</Link>
          </Button>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <h1 className="text-3xl font-semibold sm:text-4xl">Shopping cart</h1>

        {isLoading ? (
          <div className="mt-8 space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="surface-card mt-8 p-16 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-semibold">Your cart is empty</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Browse the catalogue and add something you'll actually use.
            </p>
            <Button asChild className="mt-6 rounded-full px-7">
              <Link to="/shop">Start shopping</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
            <ul className="space-y-4">
              {items.map((line) => {
                const product = line.products;
                if (!product) return null;
                return (
                  <li key={line.id} className="surface-card flex gap-4 p-4">
                    <Link
                      to="/product/$slug"
                      params={{ slug: product.slug }}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface"
                    >
                      <img
                        src={productImage(product)}
                        alt={product.name}
                        loading="lazy"
                        width={200}
                        height={200}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex justify-between gap-4">
                        <Link
                          to="/product/$slug"
                          params={{ slug: product.slug }}
                          className="text-sm font-semibold hover:text-primary"
                        >
                          {product.name}
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Remove item"
                          onClick={() => remove.mutate(line.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">SKU {product.sku}</p>
                      <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                        <div className="flex items-center rounded-full border border-border">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full"
                            aria-label="Decrease quantity"
                            onClick={() => updateQty.mutate({ id: line.id, quantity: line.quantity - 1 })}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </Button>
                          <span className="w-8 text-center text-sm">{line.quantity}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full"
                            aria-label="Increase quantity"
                            disabled={line.quantity >= product.stock}
                            onClick={() => updateQty.mutate({ id: line.id, quantity: line.quantity + 1 })}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <span className="text-sm font-semibold">
                          {formatPrice(effectivePrice(product) * line.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="surface-card h-fit p-6">
              <h2 className="text-lg font-semibold">Order summary</h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd>{formatPrice(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Shipping</dt>
                  <dd>{totals.shipping_fee === 0 ? "Free" : formatPrice(totals.shipping_fee)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Tax (5%)</dt>
                  <dd>{formatPrice(totals.tax)}</dd>
                </div>
                <Separator />
                <div className="flex justify-between text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{formatPrice(totals.total)}</dd>
                </div>
              </dl>
              <Button asChild className="mt-6 w-full rounded-full" size="lg">
                <Link to="/checkout">Proceed to checkout</Link>
              </Button>
              <Button asChild variant="ghost" className="mt-2 w-full rounded-full">
                <Link to="/shop">Continue shopping</Link>
              </Button>
            </aside>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
