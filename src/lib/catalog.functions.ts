import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const PRODUCT_SELECT =
  "id,name,slug,description,specs,price,discount_price,stock,sku,brand,category_id,status,is_featured,rating,review_count,sold_count,created_at,product_images(id,url,alt,sort_order),categories(id,name,slug,parent_id)";

const listInput = z.object({
  categorySlug: z.string().optional(),
  q: z.string().optional(),
  brand: z.string().optional(),
  minPrice: z.number().optional(),
  maxPrice: z.number().optional(),
  sort: z.enum(["newest", "price-asc", "price-desc", "rating", "popular"]).default("newest"),
  page: z.number().int().min(1).default(1),
  perPage: z.number().int().min(1).max(48).default(12),
  onlyDeals: z.boolean().optional(),
});

export const listCategories = createServerFn({ method: "GET" }).handler(async () => {
  const { createPublicClient } = await import("./supabase-public.server");
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id,name,slug,description,image_url,parent_id,sort_order")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const listProducts = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => listInput.parse(input))
  .handler(async ({ data: input }) => {
    const { createPublicClient } = await import("./supabase-public.server");
    const supabase = createPublicClient();

    let categoryIds: string[] | null = null;
    if (input.categorySlug) {
      const { data: cats } = await supabase.from("categories").select("id,slug,parent_id");
      const match = (cats ?? []).find((c) => c.slug === input.categorySlug);
      if (!match) return { items: [], total: 0, page: input.page, perPage: input.perPage };
      const children = (cats ?? []).filter((c) => c.parent_id === match.id).map((c) => c.id);
      categoryIds = [match.id, ...children];
    }

    let query = supabase
      .from("products")
      .select(PRODUCT_SELECT, { count: "exact" })
      .eq("status", "active");

    if (categoryIds) query = query.in("category_id", categoryIds);
    if (input.q) query = query.or(`name.ilike.%${input.q}%,brand.ilike.%${input.q}%`);
    if (input.brand) query = query.eq("brand", input.brand);
    if (input.minPrice != null) query = query.gte("price", input.minPrice);
    if (input.maxPrice != null) query = query.lte("price", input.maxPrice);
    if (input.onlyDeals) query = query.not("discount_price", "is", null);

    switch (input.sort) {
      case "price-asc":
        query = query.order("price", { ascending: true });
        break;
      case "price-desc":
        query = query.order("price", { ascending: false });
        break;
      case "rating":
        query = query.order("rating", { ascending: false });
        break;
      case "popular":
        query = query.order("sold_count", { ascending: false });
        break;
      default:
        query = query.order("created_at", { ascending: false });
    }

    const from = (input.page - 1) * input.perPage;
    const { data, error, count } = await query.range(from, from + input.perPage - 1);
    if (error) throw new Error(error.message);

    return {
      items: data ?? [],
      total: count ?? 0,
      page: input.page,
      perPage: input.perPage,
    };
  });

export const getStorefront = createServerFn({ method: "GET" }).handler(async () => {
  const { createPublicClient } = await import("./supabase-public.server");
  const supabase = createPublicClient();

  const [categories, featured, newest, best, deals] = await Promise.all([
    supabase
      .from("categories")
      .select("id,name,slug,description,image_url,parent_id,sort_order")
      .order("sort_order"),
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("status", "active")
      .eq("is_featured", true)
      .limit(8),
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("status", "active")
      .order("sold_count", { ascending: false })
      .limit(8),
    supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("status", "active")
      .not("discount_price", "is", null)
      .order("rating", { ascending: false })
      .limit(8),
  ]);

  return {
    categories: categories.data ?? [],
    featured: featured.data ?? [],
    newest: newest.data ?? [],
    bestSellers: best.data ?? [],
    deals: deals.data ?? [],
  };
});

export const getProductDetail = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ slug: z.string().min(1) }).parse(input))
  .handler(async ({ data: input }) => {
    const { createPublicClient } = await import("./supabase-public.server");
    const supabase = createPublicClient();

    const { data: product, error } = await supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("slug", input.slug)
      .eq("status", "active")
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!product) return null;

    const [reviews, related] = await Promise.all([
      supabase
        .from("reviews")
        .select("id,rating,title,body,author_name,created_at,user_id")
        .eq("product_id", product.id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("status", "active")
        .eq("category_id", product.category_id ?? "")
        .neq("id", product.id)
        .limit(4),
    ]);

    return {
      product,
      reviews: reviews.data ?? [],
      related: related.data ?? [],
    };
  });

export const subscribeNewsletter = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: z.string().trim().email().max(255) }).parse(input))
  .handler(async ({ data: input }) => {
    const { createPublicClient } = await import("./supabase-public.server");
    const supabase = createPublicClient();
    const { error } = await supabase
      .from("newsletter_subscribers")
      .insert({ email: input.email.toLowerCase() });
    if (error && !error.message.includes("duplicate")) throw new Error("Could not subscribe right now.");
    return { ok: true };
  });
