import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SiteLayout } from "@/components/store/SiteLayout";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Lumière — support & enquiries" },
      {
        name: "description",
        content:
          "Questions about an order, a return or a product? Reach the Lumière support team by message, email or phone.",
      },
      { property: "og:title", content: "Contact Lumière" },
      { property: "og:description", content: "Reach the Lumière support team." },
    ],
  }),
  component: Contact,
});

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(255),
  message: z.string().trim().min(10, "Tell us a bit more").max(1000),
});

function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] = issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    toast.success("Message received — we'll reply within one business day.");
    setForm({ name: "", email: "", message: "" });
  }

  return (
    <SiteLayout>
      <div className="container-page grid gap-12 py-16 lg:grid-cols-2">
        <div>
          <h1 className="text-4xl font-semibold">Talk to us</h1>
          <p className="mt-4 max-w-md text-muted-foreground">
            Order questions, returns, product advice — we answer every message ourselves.
          </p>
          <ul className="mt-8 space-y-4 text-sm">
            <li className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-primary" /> support@lumiere.example
            </li>
            <li className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-primary" /> +91 98000 12345
            </li>
            <li className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-primary" /> 4th Floor, Indiranagar, Bengaluru 560038
            </li>
          </ul>
        </div>

        <form onSubmit={submit} className="surface-card space-y-4 p-7">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              maxLength={100}
              className="mt-1.5"
            />
            {errors["name"] ? <p className="mt-1 text-xs text-destructive">{errors["name"]}</p> : null}
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              maxLength={255}
              className="mt-1.5"
            />
            {errors["email"] ? <p className="mt-1 text-xs text-destructive">{errors["email"]}</p> : null}
          </div>
          <div>
            <Label htmlFor="message">Message</Label>
            <Textarea
              id="message"
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              maxLength={1000}
              className="mt-1.5"
            />
            {errors["message"] ? (
              <p className="mt-1 text-xs text-destructive">{errors["message"]}</p>
            ) : null}
          </div>
          <Button type="submit" size="lg" className="w-full rounded-full">
            Send message
          </Button>
        </form>
      </div>
    </SiteLayout>
  );
}
