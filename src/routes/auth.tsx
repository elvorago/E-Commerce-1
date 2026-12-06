import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SiteLayout } from "@/components/store/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in or create an account — Lumière" },
      {
        name: "description",
        content: "Access your Lumière account to track orders, save favourites and check out faster.",
      },
      { property: "og:title", content: "Sign in — Lumière" },
      { property: "og:description", content: "Access your Lumière account." },
    ],
  }),
  component: AuthPage,
});

const emailSchema = z.string().trim().email("Enter a valid email address").max(255);
const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(72);

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [pendingVerify, setPendingVerify] = useState<string | null>(null);

  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [name, setName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");

  useEffect(() => {
    if (!loading && user) void navigate({ to: "/account", replace: true });
  }, [loading, user, navigate]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    const email = emailSchema.safeParse(signInEmail);
    if (!email.success) { toast.error(email.error.issues[0]!.message); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.data,
      password: signInPassword,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Welcome back");
    void navigate({ to: "/account" });
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    const email = emailSchema.safeParse(signUpEmail);
    if (!email.success) { toast.error(email.error.issues[0]!.message); return; }
    const password = passwordSchema.safeParse(signUpPassword);
    if (!password.success) { toast.error(password.error.issues[0]!.message); return; }
    if (name.trim().length < 2) { toast.error("Please enter your full name"); return; }

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.data,
      password: password.data,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: name.trim() },
      },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (!data.session) {
      setPendingVerify(email.data);
      return;
    }
    toast.success("Account created");
    void navigate({ to: "/account" });
  }

  async function handleGoogle() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      { toast.error("Google sign-in failed. Please try again."); return; }
    }
    if (result.redirected) return;
    setBusy(false);
    void navigate({ to: "/account" });
  }

  async function handleReset() {
    const email = emailSchema.safeParse(signInEmail);
    if (!email.success) { toast.error("Enter your email above first"); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Password reset link sent — check your inbox.");
  }

  if (pendingVerify) {
    return (
      <SiteLayout>
        <div className="container-page flex justify-center py-24">
          <div className="surface-card max-w-md p-8 text-center">
            <h1 className="text-2xl font-semibold">Confirm your email</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              We sent a confirmation link to <span className="font-medium">{pendingVerify}</span>. Click it
              to activate your account, then come back and sign in.
            </p>
            <Button className="mt-6 rounded-full px-7" onClick={() => setPendingVerify(null)}>
              Back to sign in
            </Button>
          </div>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="container-page flex justify-center py-16">
        <div className="w-full max-w-md">
          <div className="text-center">
            <h1 className="text-3xl font-semibold">Welcome to Lumière</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Track orders, save favourites and check out in seconds.
            </p>
          </div>

          <div className="surface-card mt-8 p-7">
            <Button
              variant="outline"
              size="lg"
              className="w-full rounded-full"
              disabled={busy}
              onClick={handleGoogle}
            >
              Continue with Google
            </Button>

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> or use email <span className="h-px flex-1 bg-border" />
            </div>

            <Tabs defaultValue="signin">
              <TabsList className="w-full">
                <TabsTrigger value="signin" className="flex-1">
                  Sign in
                </TabsTrigger>
                <TabsTrigger value="signup" className="flex-1">
                  Create account
                </TabsTrigger>
              </TabsList>

              <TabsContent value="signin">
                <form className="mt-5 space-y-4" onSubmit={handleSignIn}>
                  <div>
                    <Label htmlFor="si-email">Email</Label>
                    <Input
                      id="si-email"
                      type="email"
                      autoComplete="email"
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      className="mt-1.5"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="si-password">Password</Label>
                    <Input
                      id="si-password"
                      type="password"
                      autoComplete="current-password"
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      className="mt-1.5"
                      required
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-xs text-primary underline underline-offset-2"
                  >
                    Forgot your password?
                  </button>
                  <Button type="submit" size="lg" className="w-full rounded-full" disabled={busy}>
                    Sign in
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form className="mt-5 space-y-4" onSubmit={handleSignUp}>
                  <div>
                    <Label htmlFor="su-name">Full name</Label>
                    <Input
                      id="su-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1.5"
                      maxLength={100}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="su-email">Email</Label>
                    <Input
                      id="su-email"
                      type="email"
                      autoComplete="email"
                      value={signUpEmail}
                      onChange={(e) => setSignUpEmail(e.target.value)}
                      className="mt-1.5"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="su-password">Password</Label>
                    <Input
                      id="su-password"
                      type="password"
                      autoComplete="new-password"
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      className="mt-1.5"
                      required
                    />
                    <p className="mt-1 text-xs text-muted-foreground">At least 8 characters.</p>
                  </div>
                  <Button type="submit" size="lg" className="w-full rounded-full" disabled={busy}>
                    Create account
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            By continuing you agree to our terms.{" "}
            <Link to="/contact" className="text-primary underline">
              Need help?
            </Link>
          </p>
        </div>
      </div>
    </SiteLayout>
  );
}
