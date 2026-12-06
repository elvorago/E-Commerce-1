import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SiteLayout } from "@/components/store/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAddresses, useCart, useCartMutations } from "@/lib/store-hooks";
import { effectivePrice, formatPrice } from "@/lib/format";
import { buildTotals } from "@/lib/store-types";

export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Lumière" },
      { name: "description", content: "Confirm your delivery details and place your Lumière order." },
      { property: "og:title", content: "Checkout — Lumière" },
      { property: "og:description", content: "Confirm your delivery details and place your order." },
    ],
  }),
  component: Checkout,
});

const addressSchema = z.object({
  full_name: z.string().trim().min(2, "Enter the recipient's name").max(100),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(20),
  line1: z.string().trim().min(4, "Enter the street address").max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, "Enter the city").max(80),
  state: z.string().trim().min(2, "Enter the state").max(80),
  postal_code: z.string().trim().min(4, "Enter the postal code").max(12),
  country: z.string().trim().min(2).max(60),
});

function Checkout() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { data: lines } = useCart();
  const { clear } = useCartMutations();
  const { data: savedAddresses } = useAddresses();

  const [payment, setPayment] = useState("cod");
  const [notes, setNotes] = useState("");
  const [form, setForm] = useState({
    full_name: profile?.full_name ?? "",
    phone: profile?.phone ?? "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postal_code: "",
    country: "India",
  });

  const items = lines ?? [];
  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (sum, l) => sum + (l.products ? effectivePrice(l.products) * l.quantity : 0),
      0,
    );
    return buildTotals(subtotal);
  }, [items]);

  const placeOrder = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in.");
      if (items.length === 0) throw new Error("Your cart is empty.");
      const parsed = addressSchema.safeParse(form);
      if (!parsed.success) throw new Error(parsed.error.issues[0]!.message);
      const shipping = parsed.data;

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          user_id: user.id,
          customer_name: shipping.full_name,
          customer_email: user.email ?? profile?.email ?? "",
          customer_phone: shipping.phone,
          shipping_address: shipping,
          billing_address: shipping,
          subtotal: totals.subtotal,
          shipping_fee: totals.shipping_fee,
          tax: totals.tax,
          total: totals.total,
          payment_method: payment,
          notes: notes.trim() || null,
        })
        .select("id,order_number")
        .single();
      if (orderError) throw orderError;

      const rows = items
        .filter((l) => l.products)
        .map((l) => ({
          order_id: order.id,
          product_id: l.product_id,
          product_name: l.products!.name,
          product_slug: l.products!.slug,
          sku: l.products!.sku,
          image_url: l.products!.product_images?.[0]?.url ?? null,
          unit_price: effectivePrice(l.products!),
          quantity: l.quantity,
          line_total: effectivePrice(l.products!) * l.quantity,
        }));
      const { error: itemsError } = await supabase.from("order_items").insert(rows);
      if (itemsError) throw itemsError;

      const { error: payError } = await supabase.from("payments").insert({
        order_id: order.id,
        provider: payment,
        amount: totals.total,
        status: "unpaid",
      });
      if (payError) throw payError;

      await clear.mutateAsync();
      return order;
    },
    onSuccess: (order) => {
      toast.success(`Order ${order.order_number} placed`);
      void navigate({ to: "/account/orders" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function useSaved(id: string) {
    const found = (savedAddresses ?? []).find((a) => a.id === id);
    if (!found) return;
    setForm({
      full_name: found.full_name,
      phone: found.phone,
      line1: found.line1,
      line2: found.line2 ?? "",
      city: found.city,
      state: found.state,
      postal_code: found.postal_code,
      country: found.country,
    });
  }

  if (items.length === 0) {
    return (
      <SiteLayout>
        <div className="container-page py-24 text-center">
          <h1 className="text-2xl font-semibold">Nothing to check out</h1>
          <p className="mt-2 text-sm text-muted-foreground">Add a few items to your cart first.</p>
          <Button asChild className="mt-6 rounded-full px-7">
            <Link to="/shop">Browse products</Link>
          </Button>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <h1 className="text-3xl font-semibold sm:text-4xl">Checkout</h1>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {(savedAddresses ?? []).length > 0 ? (
              <section className="surface-card p-6">
                <h2 className="text-lg font-semibold">Saved addresses</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {(savedAddresses ?? []).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => useSaved(a.id)}
                      className="rounded-xl border border-border p-4 text-left text-sm transition-colors hover:border-primary"
                    >
                      <span className="font-medium">{a.label ?? a.full_name}</span>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {a.line1}, {a.city} {a.postal_code}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="surface-card p-6">
              <h2 className="text-lg font-semibold">Delivery address</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field id="full_name" label="Full name" value={form.full_name} onChange={(v) => setForm({ ...form, full_name: v })} />
                <Field id="phone" label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
                <div className="sm:col-span-2">
                  <Field id="line1" label="Address line 1" value={form.line1} onChange={(v) => setForm({ ...form, line1: v })} />
                </div>
                <div className="sm:col-span-2">
                  <Field id="line2" label="Address line 2 (optional)" value={form.line2} onChange={(v) => setForm({ ...form, line2: v })} />
                </div>
                <Field id="city" label="City" value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
                <Field id="state" label="State" value={form.state} onChange={(v) => setForm({ ...form, state: v })} />
                <Field id="postal_code" label="Postal code" value={form.postal_code} onChange={(v) => setForm({ ...form, postal_code: v })} />
                <Field id="country" label="Country" value={form.country} onChange={(v) => setForm({ ...form, country: v })} />
              </div>
            </section>

            <section className="surface-card p-6">
              <h2 className="text-lg font-semibold">Payment method</h2>
              <RadioGroup value={payment} onValueChange={setPayment} className="mt-4 space-y-3">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-4 text-sm">
                  <RadioGroupItem value="cod" id="pay-cod" />
                  <span>
                    <span className="font-medium">Cash on delivery</span>
                    <span className="block text-xs text-muted-foreground">Pay when your parcel arrives.</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-4 text-sm">
                  <RadioGroupItem value="bank_transfer" id="pay-bank" />
                  <span>
                    <span className="font-medium">Bank transfer</span>
                    <span className="block text-xs text-muted-foreground">
                      We'll email transfer details after you place the order.
                    </span>
                  </span>
                </label>
              </RadioGroup>

              <div className="mt-5">
                <Label htmlFor="notes">Order notes (optional)</Label>
                <Input
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={300}
                  className="mt-1.5"
                  placeholder="Delivery instructions, gift note…"
                />
              </div>
            </section>
          </div>

          <aside className="surface-card h-fit p-6">
            <h2 className="text-lg font-semibold">Your order</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {items.map((l) =>
                l.products ? (
                  <li key={l.id} className="flex justify-between gap-3">
                    <span className="text-muted-foreground">
                      {l.products.name} × {l.quantity}
                    </span>
                    <span>{formatPrice(effectivePrice(l.products) * l.quantity)}</span>
                  </li>
                ) : null,
              )}
            </ul>
            <Separator className="my-4" />
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{formatPrice(totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Shipping</dt>
                <dd>{totals.shipping_fee === 0 ? "Free" : formatPrice(totals.shipping_fee)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Tax</dt>
                <dd>{formatPrice(totals.tax)}</dd>
              </div>
              <Separator />
              <div className="flex justify-between text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatPrice(totals.total)}</dd>
              </div>
            </dl>
            <Button
              size="lg"
              className="mt-6 w-full rounded-full"
              disabled={placeOrder.isPending}
              onClick={() => placeOrder.mutate()}
            >
              {placeOrder.isPending ? "Placing order…" : "Place order"}
            </Button>
          </aside>
        </div>
      </div>
    </SiteLayout>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1.5" />
    </div>
  );
}
