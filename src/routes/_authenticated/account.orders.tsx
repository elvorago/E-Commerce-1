import { createFileRoute, Link } from "@tanstack/react-router";
import { Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SiteLayout } from "@/components/store/SiteLayout";
import { useOrders } from "@/lib/store-hooks";
import { formatDate, formatPrice } from "@/lib/format";
import { ORDER_FLOW, type OrderStatus } from "@/lib/store-types";

export const Route = createFileRoute("/_authenticated/account/orders")({
  head: () => ({
    meta: [
      { title: "Your orders — Lumière" },
      { name: "description", content: "Track the status of every order you've placed with Lumière." },
      { property: "og:title", content: "Your orders — Lumière" },
      { property: "og:description", content: "Track your Lumière orders." },
    ],
  }),
  component: OrdersPage,
});

function OrdersPage() {
  const { data: orders, isLoading } = useOrders();
  const list = orders ?? [];

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <h1 className="text-3xl font-semibold sm:text-4xl">Your orders</h1>

        {isLoading ? (
          <div className="mt-8 space-y-4">
            {[0, 1].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="surface-card mt-8 p-16 text-center">
            <Package className="mx-auto h-10 w-10 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-semibold">No orders yet</h2>
            <Button asChild className="mt-6 rounded-full px-7">
              <Link to="/shop">Start shopping</Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-8 space-y-5">
            {list.map((order) => {
              const status = order.status as OrderStatus;
              const stepIndex = ORDER_FLOW.indexOf(status);
              return (
                <li key={order.id} className="surface-card p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{order.order_number}</p>
                      <p className="text-xs text-muted-foreground">Placed {formatDate(order.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={status === "cancelled" ? "destructive" : "secondary"} className="capitalize">
                        {status}
                      </Badge>
                      <span className="text-sm font-semibold">{formatPrice(Number(order.total))}</span>
                    </div>
                  </div>

                  {status !== "cancelled" ? (
                    <div className="mt-5 flex items-center gap-2">
                      {ORDER_FLOW.map((step, i) => (
                        <div key={step} className="flex flex-1 flex-col gap-1">
                          <span
                            className={`h-1.5 rounded-full ${i <= stepIndex ? "bg-primary" : "bg-border"}`}
                          />
                          <span className="text-[10px] capitalize text-muted-foreground">{step}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <Separator className="my-5" />
                  <ul className="space-y-3">
                    {(order.order_items ?? []).map((item) => (
                      <li key={item.id} className="flex items-center gap-4 text-sm">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.product_name}
                            loading="lazy"
                            width={120}
                            height={120}
                            className="h-14 w-14 rounded-lg object-cover"
                          />
                        ) : null}
                        <div className="flex-1">
                          {item.product_slug ? (
                            <Link
                              to="/product/$slug"
                              params={{ slug: item.product_slug }}
                              className="font-medium hover:text-primary"
                            >
                              {item.product_name}
                            </Link>
                          ) : (
                            <span className="font-medium">{item.product_name}</span>
                          )}
                          <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
                        </div>
                        <span>{formatPrice(Number(item.line_total))}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </SiteLayout>
  );
}
