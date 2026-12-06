const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatPrice(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? Number(value) : (value ?? 0);
  return currency.format(Number.isFinite(num) ? num : 0);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return `${formatDate(d)}, ${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
}

export function effectivePrice(product: { price: number | string; discount_price?: number | string | null }) {
  const price = Number(product.price);
  const discount = product.discount_price == null ? null : Number(product.discount_price);
  return discount != null && discount > 0 && discount < price ? discount : price;
}

export function discountPercent(product: {
  price: number | string;
  discount_price?: number | string | null;
}): number | null {
  const price = Number(product.price);
  const discount = product.discount_price == null ? null : Number(product.discount_price);
  if (discount == null || discount <= 0 || discount >= price) return null;
  return Math.round(((price - discount) / price) * 100);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
