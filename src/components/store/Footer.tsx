import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { subscribeNewsletter } from "@/lib/catalog.functions";

const emailSchema = z.string().trim().email("Enter a valid email address").max(255);

export function Footer() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid email");
      return;
    }
    setPending(true);
    try {
      await subscribeNewsletter({ data: { email: parsed.data } });
      toast.success("You're on the list. Welcome to Lumière.");
      setEmail("");
    } catch {
      toast.error("Could not subscribe right now. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <footer className="mt-20 border-t border-border bg-surface">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="font-display text-2xl font-semibold">Lumière</span>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            Considered everyday objects — electronics, fashion, home and beauty — chosen for how they
            feel, not just how they look.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Shop</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/shop" className="hover:text-foreground">
                All products
              </Link>
            </li>
            <li>
              <Link to="/category/$slug" params={{ slug: "electronics" }} className="hover:text-foreground">
                Electronics
              </Link>
            </li>
            <li>
              <Link to="/category/$slug" params={{ slug: "fashion" }} className="hover:text-foreground">
                Fashion
              </Link>
            </li>
            <li>
              <Link to="/deals" className="hover:text-foreground">
                Deals
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Help</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/account/orders" className="hover:text-foreground">
                Track an order
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-foreground">
                Contact us
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-foreground">
                About Lumière
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Newsletter</h3>
          <p className="mt-3 text-sm text-muted-foreground">
            Early access to new arrivals and seasonal offers.
          </p>
          <form onSubmit={subscribe} className="mt-4 flex gap-2">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              maxLength={255}
              aria-label="Email address"
              className="bg-background"
            />
            <Button type="submit" disabled={pending}>
              Join
            </Button>
          </form>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} Lumière. All rights reserved.</p>
          <p>Secure checkout · Cash on Delivery available</p>
        </div>
      </div>
    </footer>
  );
}
