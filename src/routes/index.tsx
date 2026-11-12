import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BarChart3, FileText, Package, Calculator, Wallet, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PLAN_CONFIG } from "@/lib/plans";
import { BrandLogo } from "@/components/BrandLogo";
import { BrandSymbol } from "@/components/BrandSymbol";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BizMind SA — Growing Local Enterprises" },
      { name: "description", content: "Track sales, expenses, profit, stock and invoices in Rand — built for South African small businesses." },
      { property: "og:title", content: "BizMind SA — Growing Local Enterprises" },
      { property: "og:description", content: "Sales, expenses, profit and invoices in Rand for SA small businesses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: Wallet, title: "Sales & expenses", text: "Log every rand in and out, by category." },
  { icon: BarChart3, title: "Profit at a glance", text: "See your real profit and monthly trends." },
  { icon: Calculator, title: "Pricing calculator", text: "Find the right selling price from your margin." },
  { icon: FileText, title: "Invoices", text: "Create invoices with 15% VAT and send on WhatsApp." },
  { icon: Package, title: "Stock", text: "Keep track of what's on the shelf (Pro)." },
  { icon: ShieldCheck, title: "Private & secure", text: "Only you can see your business records." },
];

function Landing() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-hero px-6 pb-14 pt-12 text-primary-foreground">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center gap-3">
            <BrandSymbol className="h-12 w-auto" />
            <span className="font-display text-lg font-bold">BizMind SA</span>
          </div>
          <h1 className="mt-10 max-w-xl font-display text-4xl font-extrabold leading-tight md:text-5xl">Growing Local Enterprises.</h1>
          <p className="mt-4 max-w-lg text-base opacity-85">The simple money app for South African small businesses, traders and start-ups. Know your numbers in Rand, every day.</p>
          <p className="mt-3 text-sm font-semibold tracking-wide text-accent">Think smarter. Manage better. Grow stronger.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {signedIn ? (
              <Button asChild size="lg" variant="secondary"><Link to="/dashboard">Open my dashboard</Link></Button>
            ) : (
              <>
                <Button asChild size="lg" variant="secondary"><Link to="/auth" search={{ mode: "signup" }}>Start free</Link></Button>
                <Button asChild size="lg" variant="ghost" className="border border-primary-foreground/40"><Link to="/auth">Sign in</Link></Button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-10">
        <h2 className="font-display text-xl font-bold">Everything you need to run the shop</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-border bg-card p-5 shadow-card transition-transform hover:-translate-y-0.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary"><Icon className="h-5 w-5" /></div>
              <h3 className="mt-3 font-display font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 rounded-2xl border border-accent bg-card p-6 text-center shadow-card">
          <p className="text-sm text-muted-foreground">Free forever for the basics. Upgrade any time.</p>
          <p className="mt-2 font-display text-2xl font-bold">{PLAN_CONFIG.pro.name} · R{PLAN_CONFIG.pro.monthlyPrice}/month</p>
        </div>
      </main>
      <footer className="pb-8 text-center text-xs text-muted-foreground">
        <BrandLogo onLight className="mx-auto mb-2 w-40" />
        © BizMind SA · Growing Local Enterprises.
      </footer>
    </div>
  );
}
