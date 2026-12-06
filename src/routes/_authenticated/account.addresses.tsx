import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SiteLayout } from "@/components/store/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAddresses } from "@/lib/store-hooks";

export const Route = createFileRoute("/_authenticated/account/addresses")({
  head: () => ({
    meta: [
      { title: "Your addresses — Lumière" },
      { name: "description", content: "Manage the delivery addresses saved to your Lumière account." },
      { property: "og:title", content: "Your addresses — Lumière" },
      { property: "og:description", content: "Manage your saved delivery addresses." },
    ],
  }),
  component: AddressesPage,
});

const schema = z.object({
  label: z.string().trim().max(40).optional(),
  full_name: z.string().trim().min(2, "Enter a name").max(100),
  phone: z.string().trim().min(7, "Enter a phone number").max(20),
  line1: z.string().trim().min(4, "Enter the street address").max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, "Enter the city").max(80),
  state: z.string().trim().min(2, "Enter the state").max(80),
  postal_code: z.string().trim().min(4, "Enter the postal code").max(12),
  country: z.string().trim().min(2).max(60),
});

const EMPTY = {
  label: "",
  full_name: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
};

function AddressesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: addresses } = useAddresses();
  const [form, setForm] = useState(EMPTY);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["addresses"] });

  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in.");
      const parsed = schema.safeParse(form);
      if (!parsed.success) throw new Error(parsed.error.issues[0]!.message);
      const { label, ...rest } = parsed.data;
      const { error } = await supabase.from("addresses").insert({
        ...rest,
        label: label || null,
        line2: rest.line2 || null,
        user_id: user.id,
        is_default: (addresses ?? []).length === 0,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setForm(EMPTY);
      invalidate();
      toast.success("Address saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("addresses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Address removed");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const setDefault = useMutation({
    mutationFn: async (id: string) => {
      if (!user) return;
      await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
      const { error } = await supabase.from("addresses").update({ is_default: true }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <h1 className="text-3xl font-semibold sm:text-4xl">Addresses</h1>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_400px]">
          <ul className="space-y-4">
            {(addresses ?? []).length === 0 ? (
              <li className="surface-card p-10 text-center text-sm text-muted-foreground">
                No saved addresses yet.
              </li>
            ) : (
              (addresses ?? []).map((a) => (
                <li key={a.id} className="surface-card flex items-start justify-between gap-4 p-5">
                  <div className="text-sm">
                    <p className="font-semibold">
                      {a.label ? `${a.label} · ` : ""}
                      {a.full_name}
                      {a.is_default ? (
                        <span className="ml-2 rounded-full bg-surface px-2 py-0.5 text-[10px] uppercase tracking-wide text-primary">
                          Default
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {a.line1}
                      {a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} {a.postal_code}, {a.country}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{a.phone}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {!a.is_default ? (
                      <Button variant="ghost" size="sm" onClick={() => setDefault.mutate(a.id)}>
                        Make default
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete address"
                      onClick={() => remove.mutate(a.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))
            )}
          </ul>

          <form
            className="surface-card h-fit space-y-4 p-6"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <h2 className="text-lg font-semibold">Add a new address</h2>
            {(
              [
                ["label", "Label (Home, Office…)"],
                ["full_name", "Full name"],
                ["phone", "Phone"],
                ["line1", "Address line 1"],
                ["line2", "Address line 2 (optional)"],
                ["city", "City"],
                ["state", "State"],
                ["postal_code", "Postal code"],
                ["country", "Country"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <Label htmlFor={key}>{label}</Label>
                <Input
                  id={key}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="mt-1.5"
                />
              </div>
            ))}
            <Button type="submit" className="w-full rounded-full" disabled={save.isPending}>
              Save address
            </Button>
          </form>
        </div>
      </div>
    </SiteLayout>
  );
}
