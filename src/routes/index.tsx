import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Headphones, RotateCcw, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SiteLayout } from "@/components/store/SiteLayout";
import { ProductCard } from "@/components/store/ProductCard";
import { StarRating } from "@/components/store/StarRating";
import { getStorefront } from "@/lib/catalog.functions";
import type { ProductRow } from "@/lib/store-types";

export const Route = createFileRoute("/")({
  loader: () => getStorefront(),
  head: () => ({
    meta: [
      { title: "Lumière — Premium everyday essentials online" },
      {
        name: "description",
        content:
          "Discover curated electronics, fashion, home and beauty essentials at Lumière. Free shipping over ₹4,999, easy returns and Cash on Delivery.",
      },
      { property: "og:title", content: "Lumière — Premium everyday essentials online" },
      {
        property: "og:description",
        content: "Curated electronics, fashion, home and beauty essentials with fast delivery.",
      },
    ],
  }),
  component: Home,
  errorComponent: () => (
    <SiteLayout>
      <div className="container-page py-24 text-center">
        <h1 className="text-2xl font-semibold">We couldn't load the store</h1>
        <p className="mt-2 text-muted-foreground">Please refresh the page to try again.</p>
      </div>
    </SiteLayout>
  ),
});

const TRUST = [
  { icon: Truck, title: "Free shipping", body: "On every order above ₹4,999" },
  { icon: RotateCcw, title: "14-day returns", body: "No-questions-asked exchanges" },
  { icon: BadgeCheck, title: "Authentic only", body: "Sourced direct from brands" },
  { icon: Headphones, title: "Real support", body: "Humans, 7 days a week" },
];

const TESTIMONIALS = [
  {
    name: "Ananya R.",
    text: "The packaging alone made me a repeat customer. Delivery was two days ahead of schedule.",
    rating: 5,
  },
  {
    name: "Vikram S.",
    text: "Genuinely curated — I've stopped scrolling through endless listings elsewhere.",
    rating: 5,
  },
  {
    name: "Meera D.",
    text: "Returned one item and the refund landed the same week. Painless.",
    rating: 4,
  },
];

function Section({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="container-page py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
          {subtitle ? <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Grid({ products }: { products: ProductRow[] }) {
  if (products.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing here just yet — check back soon.</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
      {products.slice(0, 4).map((p) => (
        <ProductCard key={p.id} product={p as ProductRow} />
      ))}
    </div>
  );
}

function Home() {
  const data = Route.useLoaderData();
  const parents = data.categories.filter((c) => !c.parent_id);

  return (
    <SiteLayout>
      {/* Hero */}
      <section className="gradient-hero">
        <div className="container-page grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs">
              New season · Autumn edit
            </Badge>
            <h1 className="mt-5 text-balance-tight text-4xl font-semibold leading-[1.05] sm:text-5xl lg:text-6xl">
              Things worth keeping, for every day.
            </h1>
            <p className="mt-5 max-w-md text-base text-muted-foreground">
              A tightly edited store of electronics, fashion, home and beauty — chosen for quality you can
              feel, priced without the theatre.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link to="/shop">
                  Shop now
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-7">
                <Link to="/deals">View deals</Link>
              </Button>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-3xl shadow-lift">
            <img
              src="/images/hero.jpg"
              alt="A calm arrangement of premium lifestyle products in soft daylight"
              width={1600}
              height={1008}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <div className="border-y border-border bg-surface">
        <div className="container-page grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {TRUST.map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <span className="rounded-full bg-background p-2.5 shadow-soft">
                <item.icon className="h-4 w-4 text-primary" />
              </span>
              <div>
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Categories */}
      <Section title="Shop by category" subtitle="Four departments, carefully stocked.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {parents.map((c) => (
            <Link
              key={c.id}
              to="/category/$slug"
              params={{ slug: c.slug }}
              className="group surface-card hover-lift overflow-hidden"
            >
              <div className="aspect-[4/3] overflow-hidden bg-surface">
                <img
                  src={c.image_url ?? "/images/hero.jpg"}
                  alt={c.name}
                  loading="lazy"
                  width={800}
                  height={600}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <h3 className="text-base font-semibold">{c.name}</h3>
                <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{c.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section
        title="Trending now"
        subtitle="Featured picks our team keeps recommending."
        action={
          <Button asChild variant="ghost" className="rounded-full">
            <Link to="/shop">
              See all <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        }
      >
        <Grid products={data.featured as ProductRow[]} />
      </Section>

      <Section title="Best sellers" subtitle="Most-loved across every category.">
        <Grid products={data.bestSellers as ProductRow[]} />
      </Section>

      {/* Offer banner */}
      <section className="container-page py-6">
        <div className="gradient-hero flex flex-col items-start justify-between gap-6 rounded-3xl border border-border p-8 shadow-soft sm:flex-row sm:items-center sm:p-12">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Special offers, up to 40% off</h2>
            <p className="mt-2 max-w-lg text-sm text-muted-foreground">
              Season-end pricing across selected electronics, fashion and home. While stock lasts.
            </p>
          </div>
          <Button asChild size="lg" className="rounded-full px-7">
            <Link to="/deals">Shop the sale</Link>
          </Button>
        </div>
      </section>

      <Section title="New arrivals" subtitle="Fresh in this week.">
        <Grid products={data.newest as ProductRow[]} />
      </Section>

      {/* Testimonials */}
      <Section title="What customers say" subtitle="Reviews from verified Lumière shoppers.">
        <div className="grid gap-4 md:grid-cols-3 lg:gap-6">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="surface-card p-6">
              <StarRating value={t.rating} size={16} />
              <blockquote className="mt-4 text-sm leading-relaxed text-muted-foreground">
                “{t.text}”
              </blockquote>
              <figcaption className="mt-4 text-sm font-semibold">{t.name}</figcaption>
            </figure>
          ))}
        </div>
      </Section>
    </SiteLayout>
  );
}
