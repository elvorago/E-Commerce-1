import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SiteLayout } from "@/components/store/SiteLayout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Lumière — how we choose what we sell" },
      {
        name: "description",
        content:
          "Lumière is a small, opinionated store. Learn how we pick products, price them honestly and support customers after the sale.",
      },
      { property: "og:title", content: "About Lumière" },
      { property: "og:description", content: "How we choose, price and support everything we sell." },
    ],
  }),
  component: About,
});

const VALUES = [
  {
    title: "Fewer, better things",
    body: "We stock a small catalogue on purpose. Every product earns its place after real use, not a spec sheet.",
  },
  {
    title: "Honest pricing",
    body: "No inflated MRPs to make discounts look dramatic. The price you see is the price we think it's worth.",
  },
  {
    title: "Support that ends the problem",
    body: "Returns in 14 days, refunds processed the week we receive the item, and humans answering messages.",
  },
];

function About() {
  return (
    <SiteLayout>
      <section className="gradient-hero">
        <div className="container-page py-20">
          <h1 className="max-w-2xl text-balance-tight text-4xl font-semibold sm:text-5xl">
            A small store with strong opinions.
          </h1>
          <p className="mt-5 max-w-xl text-muted-foreground">
            Lumière started because shopping online had become an exercise in filtering noise. We wanted a
            shop where every listing had already been argued over.
          </p>
        </div>
      </section>

      <div className="container-page grid gap-6 py-16 md:grid-cols-3">
        {VALUES.map((v) => (
          <div key={v.title} className="surface-card p-7">
            <h2 className="text-lg font-semibold">{v.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{v.body}</p>
          </div>
        ))}
      </div>

      <div className="container-page pb-20">
        <div className="surface-card flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-semibold">See what made the cut</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Four departments, twenty-four products, zero filler.
            </p>
          </div>
          <Button asChild size="lg" className="rounded-full px-7">
            <Link to="/shop">Browse the catalogue</Link>
          </Button>
        </div>
      </div>
    </SiteLayout>
  );
}
