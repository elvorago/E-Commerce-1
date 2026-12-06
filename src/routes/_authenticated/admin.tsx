import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IndianRupee, Package, ShoppingCart, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SiteLayout } from "@/components/store/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/store-types";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin dashboard — Lumière" },
      { name: "description", content: "Manage Lumière products, stock levels and customer orders." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Admin dashboard — Lumière" },
      { property: "og:description", content: "Manage products, stock and orders." },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <SiteLayout>
        <div className="container-page py-24">
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        </div>
      </SiteLayout>
    );
  }

  if (!isAdmin) {
    return (
      <SiteLayout>
        <div className="container-page py-24 text-center">
          <h1 className="text-2xl font-semibold">Admins only</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This area is restricted to store administrators.
          </p>
          <Button asChild className="mt-6 rounded-full px-7">
            <Link to="/">Back to the store</Link>
          </Button>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <h1 className="text-3xl font-semibold sm:text-4xl">Admin dashboard</h1>
        <Stats />
        <Tabs defaultValue="orders" className="mt-10">
          <TabsList>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="products">Products</TabsTrigger>
          </TabsList>
          <TabsContent value="orders" className="mt-6">
            <OrdersTable />
          </TabsContent>
          <TabsContent value="products" className="mt-6">
            <ProductsTable />
          </TabsContent>
        </Tabs>
      </div>
    </SiteLayout>
  );
}

function Stats() {
  const { data } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const [orders, products, customers] = await Promise.all([
        supabase.from("orders").select("total,status"),
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
      ]);
      const rows = orders.data ?? [];
      const revenue = rows
        .filter((o) => o.status !== "cancelled")
        .reduce((sum, o) => sum + Number(o.total), 0);
      return {
        revenue,
        orders: rows.length,
        products: products.count ?? 0,
        customers: customers.count ?? 0,
      };
    },
  });

  const cards = [
    { label: "Revenue", value: formatPrice(data?.revenue ?? 0), icon: <IndianRupee className="h-5 w-5" /> },
    { label: "Orders", value: String(data?.orders ?? 0), icon: <ShoppingCart className="h-5 w-5" /> },
    { label: "Products", value: String(data?.products ?? 0), icon: <Package className="h-5 w-5" /> },
    { label: "Customers", value: String(data?.customers ?? 0), icon: <Users className="h-5 w-5" /> },
  ];

  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="surface-card p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-primary">
            {c.icon}
          </span>
          <p className="mt-4 text-2xl font-semibold">{c.value}</p>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{c.label}</p>
        </div>
      ))}
    </div>
  );
}

function OrdersTable() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id,order_number,customer_name,customer_email,total,status,payment_status,created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const { error } = await supabase.from("orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Order updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;

  return (
    <div className="surface-card overflow-x-auto p-2">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="p-3">Order</th>
            <th className="p-3">Customer</th>
            <th className="p-3">Placed</th>
            <th className="p-3">Total</th>
            <th className="p-3">Payment</th>
            <th className="p-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((o) => (
            <tr key={o.id} className="border-t border-border">
              <td className="p-3 font-medium">{o.order_number}</td>
              <td className="p-3">
                <span className="block">{o.customer_name}</span>
                <span className="text-xs text-muted-foreground">{o.customer_email}</span>
              </td>
              <td className="p-3 text-muted-foreground">{formatDate(o.created_at)}</td>
              <td className="p-3">{formatPrice(Number(o.total))}</td>
              <td className="p-3">
                <Badge variant="secondary" className="capitalize">
                  {o.payment_status}
                </Badge>
              </td>
              <td className="p-3">
                <Select
                  value={o.status}
                  onValueChange={(value) =>
                    setStatus.mutate({ id: o.id, status: value as OrderStatus })
                  }
                >
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {(data ?? []).length === 0 ? (
        <p className="p-8 text-center text-sm text-muted-foreground">No orders yet.</p>
      ) : null}
    </div>
  );
}

function ProductsTable() {
  const qc = useQueryClient();
  const [edits, setEdits] = useState<Record<string, { price: string; stock: string }>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,slug,sku,price,discount_price,stock,status,sold_count")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async ({ id, price, stock }: { id: string; price: number; stock: number }) => {
      if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
        throw new Error("Enter a valid price and stock");
      }
      const { error } = await supabase.from("products").update({ price, stock }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Product updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "active" | "draft" | "archived" }) => {
      const { error } = await supabase.from("products").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Status updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;

  return (
    <div className="surface-card overflow-x-auto p-2">
      <table className="w-full min-w-[820px] text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="p-3">Product</th>
            <th className="p-3">Price</th>
            <th className="p-3">Stock</th>
            <th className="p-3">Sold</th>
            <th className="p-3">Status</th>
            <th className="p-3" />
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((p) => {
            const edit = edits[p.id] ?? { price: String(p.price), stock: String(p.stock) };
            return (
              <tr key={p.id} className="border-t border-border">
                <td className="p-3">
                  <Link to="/product/$slug" params={{ slug: p.slug }} className="font-medium hover:text-primary">
                    {p.name}
                  </Link>
                  <span className="block text-xs text-muted-foreground">{p.sku}</span>
                </td>
                <td className="p-3">
                  <Input
                    value={edit.price}
                    inputMode="decimal"
                    className="w-28"
                    onChange={(e) => setEdits({ ...edits, [p.id]: { ...edit, price: e.target.value } })}
                  />
                </td>
                <td className="p-3">
                  <Input
                    value={edit.stock}
                    inputMode="numeric"
                    className="w-24"
                    onChange={(e) => setEdits({ ...edits, [p.id]: { ...edit, stock: e.target.value } })}
                  />
                </td>
                <td className="p-3 text-muted-foreground">{p.sold_count}</td>
                <td className="p-3">
                  <Select
                    value={p.status}
                    onValueChange={(value) =>
                      setStatus.mutate({ id: p.id, status: value as "active" | "draft" | "archived" })
                    }
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </td>
                <td className="p-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="rounded-full"
                    onClick={() =>
                      save.mutate({
                        id: p.id,
                        price: Number(edit.price),
                        stock: Number(edit.stock),
                      })
                    }
                  >
                    Save
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
