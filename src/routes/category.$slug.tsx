import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { SiteLayout } from "@/components/store/SiteLayout";
import { ProductBrowser } from "@/components/store/ProductBrowser";
import { listCategories } from "@/lib/catalog.functions";
import { Badge } from "@/components/ui/badge";

const searchSchema = z.object({
  q: z.string().optional(),
  sort: z.enum(["newest", "price-asc", "price-desc", "rating", "popular"]).optional(),
  page: z.number().int().min(1).optional(),
  brand: z.string().optional(),
  max: z.number().optional(),
});

export const Route = createFileRoute("/category/$slug")({
  validateSearch: searchSchema,
  loader: async ({ params }) => {
    const categories = await listCategories();
    const category = categories.find((c) => c.slug === params.slug);
    if (!category) throw notFound();
    const children = categories.filter((c) => c.parent_id === category.id);
    const parent = category.parent_id ? categories.find((c) => c.id === category.parent_id) : null;
    return { category, children, parent };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.category.name ?? "Category";
    const description =
      loaderData?.category.description ?? `Shop ${name} at Lumière with fast delivery and easy returns.`;
    return {
      meta: [
        { title: `${name} — Lumière` },
        { name: "description", content: description },
        { property: "og:title", content: `${name} — Lumière` },
        { property: "og:description", content: description },
      ],
    };
  },
  component: CategoryPage,
  errorComponent: () => (
    <SiteLayout>
      <div className="container-page py-24 text-center">
        <h1 className="text-2xl font-semibold">This category couldn't be loaded</h1>
        <Link to="/shop" className="mt-4 inline-block text-primary underline">
          Browse all products
        </Link>
      </div>
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <SiteLayout>
      <div className="container-page py-24 text-center">
        <h1 className="text-2xl font-semibold">Category not found</h1>
        <Link to="/shop" className="mt-4 inline-block text-primary underline">
          Browse all products
        </Link>
      </div>
    </SiteLayout>
  ),
});

function CategoryPage() {
  const { category, children, parent } = Route.useLoaderData();
  const search = Route.useSearch();

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <nav className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          {parent ? (
            <>
              <Link
                to="/category/$slug"
                params={{ slug: parent.slug }}
                className="hover:text-foreground"
              >
                {parent.name}
              </Link>
              <span>/</span>
            </>
          ) : null}
          <span className="text-foreground">{category.name}</span>
        </nav>

        <header className="mb-8">
          <h1 className="text-3xl font-semibold sm:text-4xl">{category.name}</h1>
          {category.description ? (
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">{category.description}</p>
          ) : null}
          {children.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {children.map((child) => (
                <Link key={child.id} to="/category/$slug" params={{ slug: child.slug }}>
                  <Badge variant="secondary" className="rounded-full px-4 py-1.5 hover:bg-accent">
                    {child.name}
                  </Badge>
                </Link>
              ))}
            </div>
          ) : null}
        </header>

        <ProductBrowser search={search} basePath="/shop" categorySlug={category.slug} />
      </div>
    </SiteLayout>
  );
}
