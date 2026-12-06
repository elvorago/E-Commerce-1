import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Heart, LogOut, MapPin, Package } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SiteLayout } from "@/components/store/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useOrders } from "@/lib/store-hooks";

export const Route = createFileRoute("/_authenticated/account/")({
  head: () => ({
    meta: [
      { title: "Your account — Lumière" },
      { name: "description", content: "Manage your Lumière profile, orders, addresses and wishlist." },
      { property: "og:title", content: "Your account — Lumière" },
      { property: "og:description", content: "Manage your Lumière profile and orders." },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile, refreshProfile } = useAuth();
  const { data: orders } = useOrders();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name ?? "");
    setPhone(profile?.phone ?? "");
  }, [profile]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim() || null, phone: phone.trim() || null })
      .eq("id", user.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refreshProfile();
    toast.success("Profile updated");
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  const recent = (orders ?? []).slice(0, 3);

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold sm:text-4xl">Hello{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{user?.email}</p>
          </div>
          <Button variant="outline" className="rounded-full" onClick={signOut}>
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <QuickLink to="/account/orders" icon={<Package className="h-5 w-5" />} label="Orders" hint={`${orders?.length ?? 0} placed`} />
          <QuickLink to="/account/wishlist" icon={<Heart className="h-5 w-5" />} label="Wishlist" hint="Saved items" />
          <QuickLink to="/account/addresses" icon={<MapPin className="h-5 w-5" />} label="Addresses" hint="Delivery details" />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <form onSubmit={saveProfile} className="surface-card space-y-4 p-6">
            <h2 className="text-lg font-semibold">Profile details</h2>
            <div>
              <Label htmlFor="fullName">Full name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={100}
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={20}
                className="mt-1.5"
              />
            </div>
            <Button type="submit" className="rounded-full px-7" disabled={saving}>
              Save changes
            </Button>
          </form>

          <div className="surface-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent orders</h2>
              <Link to="/account/orders" className="text-sm text-primary underline">
                View all
              </Link>
            </div>
            {recent.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              <ul className="mt-4 space-y-3 text-sm">
                {recent.map((o) => (
                  <li key={o.id} className="flex items-center justify-between rounded-xl bg-surface px-4 py-3">
                    <span className="font-medium">{o.order_number}</span>
                    <span className="text-xs uppercase tracking-wide text-muted-foreground">{o.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}

function QuickLink({
  to,
  icon,
  label,
  hint,
}: {
  to: "/account/orders" | "/account/wishlist" | "/account/addresses";
  icon: React.ReactNode;
  label: string;
  hint: string;
}) {
  return (
    <Link to={to} className="surface-card flex items-center gap-4 p-5 transition-colors hover:border-primary">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-primary">{icon}</span>
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </Link>
  );
}
