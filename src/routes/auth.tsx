import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup" } => (s["mode"] === "signup" ? { mode: "signup" } : {}),
  head: () => ({
    meta: [
      { title: "Sign in — SmartBiz SA" },
      { name: "description", content: "Sign in or create your SmartBiz SA account." },
      { property: "og:title", content: "Sign in — SmartBiz SA" },
      { property: "og:description", content: "Sign in or create your SmartBiz SA account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(search.mode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSent(true);
      } else if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        navigate({ to: "/dashboard", replace: true });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) navigate({ to: "/dashboard", replace: true });
        else setSent(true);
      }
    } catch (err) {
      const msg = (err as Error).message;
      toast.error(/invalid login/i.test(msg) ? "Email or password is incorrect." : msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col">
      <div className="bg-hero rounded-b-[2rem] px-6 pb-12 pt-16 text-primary-foreground">
        <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent font-display text-xl font-extrabold text-accent-foreground">
          R
        </div>
        <h1 className="font-display text-3xl font-bold">SmartBiz SA</h1>
        <p className="mt-2 opacity-85">Growing Local Enterprises.</p>
      </div>

      <div className="-mt-6 flex-1 px-4">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
          {sent ? (
            <div className="space-y-3 text-center">
              <h2 className="font-display text-xl font-semibold">Check your email</h2>
              <p className="text-sm text-muted-foreground">
                {mode === "forgot" ? <>If an account exists for <strong>{email}</strong>, we sent a link to choose a new password.</> : <>We sent a confirmation link to <strong>{email}</strong>. Click it, then sign in.</>}
              </p>
              <Button variant="outline" className="w-full" onClick={() => { setSent(false); setMode("signin"); }}>
                Back to sign in
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <h2 className="font-display text-xl font-semibold">
                {mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password"}
              </h2>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required className="h-11" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              {mode !== "forgot" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    {mode === "signin" && <button type="button" className="text-xs font-medium text-primary underline-offset-2 hover:underline" onClick={() => setMode("forgot")}>Forgot password?</button>}
                  </div>
                  <Input id="password" type="password" required minLength={6} autoComplete={mode === "signup" ? "new-password" : "current-password"} className="h-11" value={password} onChange={(e) => setPassword(e.target.value)} />
                  {mode === "signup" && <p className="text-xs text-muted-foreground">At least 6 characters.</p>}
                </div>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
              </Button>
              <button
                type="button"
                className="w-full text-sm text-muted-foreground"
                onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              >
                {mode === "signin" ? "New here? Create an account" : mode === "signup" ? "Already have an account? Sign in" : "Back to sign in"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
