export type ProductStatus = "active" | "draft" | "archived";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

export const ORDER_FLOW: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

export type PaymentStatus = "unpaid" | "paid" | "refunded" | "failed";

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  parent_id: string | null;
  sort_order: number;
}

export interface CategoryTree extends CategoryRow {
  children: CategoryRow[];
}

export interface ProductImageRow {
  id: string;
  url: string;
  alt: string | null;
  sort_order: number;
}

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  specs: Record<string, string> | null;
  price: number;
  discount_price: number | null;
  stock: number;
  sku: string;
  brand: string | null;
  category_id: string | null;
  status: ProductStatus;
  is_featured: boolean;
  rating: number;
  review_count: number;
  sold_count: number;
  created_at: string;
  product_images?: ProductImageRow[];
  categories?: { id: string; name: string; slug: string; parent_id: string | null } | null;
}

export interface AddressInput {
  full_name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export const SHIPPING_FEE = 79;
export const FREE_SHIPPING_THRESHOLD = 4999;
export const TAX_RATE = 0.05;

export function buildTotals(subtotal: number) {
  const shipping_fee = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : SHIPPING_FEE;
  const tax = Math.round(subtotal * TAX_RATE);
  return { subtotal, shipping_fee, tax, total: subtotal + shipping_fee + tax };
}

export function productImage(product: Pick<ProductRow, "product_images">): string {
  const imgs = product.product_images ?? [];
  const sorted = [...imgs].sort((a, b) => a.sort_order - b.sort_order);
  return sorted[0]?.url ?? "/images/hero.jpg";
}
