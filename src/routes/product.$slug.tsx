import { useState } from "react";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { SiteLayout } from "@/components/store/SiteLayout";
import { ProductCard } from "@/components/store/ProductCard";
import { StarRating } from "@/components/store/StarRating";
import { getProductDetail } from "@/lib/catalog.functions";
import { discountPercent, effectivePrice, formatDate, formatPrice } from "@/lib/format";
import type { ProductRow } from "@/lib/store-types";
import { useCartMutations, useWishlistMutations } from "@/lib/store-hooks";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/product/$slug")({
  loader: async ({ params }) => {
    const detail = await getProductDetail({ data: { slug: params.slug } });
    if (!detail) throw notFound();
    return detail;
  },
  head: ({ loaderData }) => {
    const p = loaderData?.product;
    if (!p) return { meta: [{ title: "Product — Lumière" }] };
    const description = (p.description ?? `Buy ${p.name} at Lumière.`).slice(0, 155);
    return {
      meta: [
        { title: `${p.name} — Lumière` },
        { name: "description", content: description },
        { property: "og:title", content: `${p.name} — Lumière` },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
      ],
    };
  },
  component: ProductPage,
  notFoundComponent: () => (
    <SiteLayout>
      <div className="container-page py-24 text-center">
        <h1 className="text-2xl font-semibold">Product not found</h1>
        <Link to="/shop" className="mt-4 inline-block text-primary underline">
          Browse all products
        </Link>
      </div>
    </SiteLayout>
  ),
  errorComponent: () => (
    <SiteLayout>
      <div className="container-page py-24 text-center">
        <h1 className="text-2xl font-semibold">We couldn't load this product</h1>
        <Link to="/shop" className="mt-4 inline-block text-primary underline">
          Browse all products
        </Link>
      </div>
    </SiteLayout>
  ),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(4, "Tell us a little more").max(1000),
});

function ProductPage() {
  const { product, reviews, related } = Route.useLoaderData();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile } = useAuth();
  const { add } = useCartMutations();
  const { toggle } = useWishlistMutations();

  const images = [...(product.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const off = discountPercent(product);
  const outOfStock = product.stock <= 0;
  const specs = (product.specs ?? {}) as Record<string, string>;

  const submitReview = useMutation({
    mutationFn: async () => {
      const parsed = reviewSchema.safeParse({ rating, title: title || undefined, body });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid review");
      if (!user) throw new Error("Please sign in to write a review.");
      const { error } = await supabase.from("reviews").upsert(
        {
          product_id: product.id,
          user_id: user.id,
          rating: parsed.data.rating,
          title: parsed.data.title ?? null,
          body: parsed.data.body,
          author_name: profile?.full_name ?? user.email ?? "Customer",
        },
        { onConflict: "product_id,user_id" },
      );
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Thanks for your review!");
      setBody("");
      setTitle("");
      queryClient.invalidateQueries();
      void navigate({ to: "/product/$slug", params: { slug: product.slug } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function buyNow() {
    add.mutate(
      { productId: product.id, quantity },
      { onSuccess: () => void navigate({ to: "/checkout" }) },
    );
  }

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-foreground">
            Shop
          </Link>
          {product.categories ? (
            <>
              <span>/</span>
              <Link
                to="/category/$slug"
                params={{ slug: product.categories.slug }}
                className="hover:text-foreground"
              >
                {product.categories.name}
              </Link>
            </>
          ) : null}
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2">
          {/* Gallery */}
          <div>
            <div className="group relative aspect-square overflow-hidden rounded-3xl border border-border bg-surface">
              <img
                src={images[activeImage]?.url ?? "/images/hero.jpg"}
                alt={images[activeImage]?.alt ?? product.name}
                width={900}
                height={900}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-150"
              />
              {off ? (
                <Badge className="absolute left-4 top-4 bg-sale text-sale-foreground">-{off}% off</Badge>
              ) : null}
            </div>
            {images.length > 1 ? (
              <div className="mt-4 flex gap-3">
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    aria-label={`View image ${i + 1}`}
                    className={`h-20 w-20 overflow-hidden rounded-xl border transition-colors ${
                      i === activeImage ? "border-primary" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.alt ?? product.name}
                      loading="lazy"
                      width={160}
                      height={160}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
            <p className="mt-3 text-xs text-muted-foreground">Hover the image to zoom in.</p>
          </div>

          {/* Buy box */}
          <div>
            {product.brand ? (
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {product.brand}
              </span>
            ) : null}
            <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{product.name}</h1>

            <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <StarRating value={Number(product.rating)} size={16} />
              <span>
                {Number(product.rating).toFixed(1)} · {product.review_count} reviews
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-semibold">{formatPrice(effectivePrice(product))}</span>
              {off ? (
                <>
                  <span className="text-lg text-muted-foreground line-through">
                    {formatPrice(product.price)}
                  </span>
                  <Badge className="bg-sale text-sale-foreground">Save {off}%</Badge>
                </>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Inclusive of all taxes</p>

            <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{product.description}</p>

            <div className="mt-6 flex items-center gap-2 text-sm">
              <span
                className={`inline-flex h-2 w-2 rounded-full ${
                  outOfStock ? "bg-destructive" : product.stock < 10 ? "bg-warning" : "bg-success"
                }`}
              />
              {outOfStock
                ? "Out of stock"
                : product.stock < 10
                  ? `Only ${product.stock} left in stock`
                  : "In stock, ready to ship"}
              <span className="text-muted-foreground">· SKU {product.sku}</span>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-border">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-10 text-center text-sm font-medium">{quantity}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <Button
                size="lg"
                className="rounded-full px-7"
                disabled={outOfStock || add.isPending}
                onClick={() => add.mutate({ productId: product.id, quantity })}
              >
                <ShoppingBag className="mr-2 h-4 w-4" />
                Add to cart
              </Button>
              <Button
                size="lg"
                variant="secondary"
                className="rounded-full px-7"
                disabled={outOfStock || add.isPending}
                onClick={buyNow}
              >
                Buy now
              </Button>
              <Button
                size="icon"
                variant="outline"
                className="h-11 w-11 rounded-full"
                aria-label="Add to wishlist"
                onClick={() => toggle.mutate(product.id)}
              >
                <Heart className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-8 grid gap-3 rounded-2xl border border-border bg-surface p-5 text-sm sm:grid-cols-2">
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-primary" /> Free delivery over ₹4,999
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" /> 14-day easy returns
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="description" className="mt-16">
          <TabsList>
            <TabsTrigger value="description">Description</TabsTrigger>
            <TabsTrigger value="specs">Specifications</TabsTrigger>
            <TabsTrigger value="reviews">Reviews ({product.review_count})</TabsTrigger>
          </TabsList>

          <TabsContent value="description" className="surface-card mt-6 p-6">
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          </TabsContent>

          <TabsContent value="specs" className="surface-card mt-6 p-6">
            {Object.keys(specs).length === 0 ? (
              <p className="text-sm text-muted-foreground">No specifications listed for this product.</p>
            ) : (
              <dl className="grid max-w-2xl gap-3 sm:grid-cols-2">
                {Object.entries(specs).map(([key, value]) => (
                  <div key={key} className="rounded-xl bg-surface p-3">
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">{key}</dt>
                    <dd className="mt-1 text-sm font-medium">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </TabsContent>

          <TabsContent value="reviews" className="surface-card mt-6 p-6">
            <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
              <div>
                {reviews.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No reviews yet — be the first to share your thoughts.
                  </p>
                ) : (
                  <ul className="space-y-6">
                    {reviews.map((r) => (
                      <li key={r.id} className="border-b border-border pb-6 last:border-0">
                        <div className="flex items-center gap-2">
                          <StarRating value={r.rating} />
                          <span className="text-sm font-semibold">{r.author_name ?? "Customer"}</span>
                          <span className="text-xs text-muted-foreground">{formatDate(r.created_at)}</span>
                        </div>
                        {r.title ? <p className="mt-2 text-sm font-medium">{r.title}</p> : null}
                        <p className="mt-1 text-sm text-muted-foreground">{r.body}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-surface p-5">
                <h3 className="text-base font-semibold">Write a review</h3>
                {!user ? (
                  <p className="mt-3 text-sm text-muted-foreground">
                    <Link to="/auth" className="text-primary underline">
                      Sign in
                    </Link>{" "}
                    to review this product.
                  </p>
                ) : (
                  <form
                    className="mt-4 space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitReview.mutate();
                    }}
                  >
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRating(n)}
                          aria-label={`Rate ${n} stars`}
                          className="p-0.5"
                        >
                          <StarRating value={n <= rating ? 5 : 0} size={18} className="w-0 overflow-visible" />
                        </button>
                      ))}
                      <span className="ml-2 text-sm text-muted-foreground">{rating} / 5</span>
                    </div>
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Headline (optional)"
                      maxLength={120}
                      className="bg-background"
                    />
                    <Textarea
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder="What did you think?"
                      maxLength={1000}
                      rows={4}
                      className="bg-background"
                      required
                    />
                    <Button type="submit" className="w-full rounded-full" disabled={submitReview.isPending}>
                      {submitReview.isPending ? "Posting…" : "Post review"}
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {related.length > 0 ? (
          <section className="mt-16">
            <Separator className="mb-10" />
            <h2 className="mb-6 text-2xl font-semibold">You may also like</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {(related as ProductRow[]).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </SiteLayout>
  );
}
