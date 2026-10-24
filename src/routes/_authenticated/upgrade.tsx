import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Check, Crown, Minus, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PLAN_CONFIG, PLAN_FEATURES, checkoutLink } from "@/lib/plans";
import { useSubscription } from "@/lib/subscriptions";

export const Route = createFileRoute("/_authenticated/upgrade")({
  head: () => ({ meta: [
    { title: "Upgrade to Pro — SmartBiz SA" },
    { name: "description", content: "Compare SmartBiz Free and Pro, with monthly and annual plans for South African businesses." },
    { property: "og:title", content: "Upgrade to Pro — SmartBiz SA" },
    { property: "og:description", content: "Choose the right SmartBiz SA plan for your business." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Upgrade,
});

function Upgrade() {
  const [interval, setInterval] = useState<"monthly" | "yearly">("monthly");
  const plan = useSubscription();
  const amount = interval === "monthly" ? PLAN_CONFIG.pro.monthlyPrice : PLAN_CONFIG.pro.yearlyPrice;
  const link = checkoutLink(interval);
  return <main className="px-4 pt-8 pb-6">
    <Button asChild variant="ghost" className="mb-4"><Link to="/settings"><ArrowLeft /> Settings</Link></Button>
    <Crown className="mb-3 h-9 w-9 text-primary" />
    <h1 className="font-display text-2xl font-bold">SmartBiz Pro</h1>
    <p className="mt-2 text-sm text-muted-foreground">More insight. Better stock control.</p>
    <p className="mt-3 text-sm font-medium">{plan.isPending ? "Checking your plan…" : plan.isError ? "Your plan is temporarily unavailable" : plan.pro ? "Your Pro plan is active" : "Current plan: SmartBiz Free"}</p>
    <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label="Billing interval">
      <Button variant={interval === "monthly" ? "default" : "outline"} aria-pressed={interval === "monthly"} onClick={() => setInterval("monthly")}>Monthly</Button>
      <Button variant={interval === "yearly" ? "default" : "outline"} aria-pressed={interval === "yearly"} onClick={() => setInterval("yearly")}>Yearly</Button>
    </div>
    <div className="py-6"><p className="font-display text-4xl font-bold">R{amount}<span className="text-base font-normal text-muted-foreground">/{interval === "monthly" ? "month" : "year"}</span></p>
      <p className="mt-2 text-sm text-muted-foreground">{interval === "yearly" ? `Save R${PLAN_CONFIG.pro.monthlyPrice * 12 - PLAN_CONFIG.pro.yearlyPrice} per year` : `Or R${PLAN_CONFIG.pro.yearlyPrice}/year`}</p>
    </div>
    <table className="w-full text-sm"><thead><tr className="border-b border-border"><th className="py-3 text-left">Features</th><th className="px-2">Free<br />R0</th><th className="px-2 text-primary">Pro</th></tr></thead>
      <tbody>{PLAN_FEATURES.map(feature => <tr key={feature.name} className="border-b border-border"><td className="py-3 pr-2">{feature.name}</td><td><span className="flex justify-center" aria-label={feature.free ? "Included" : "Not included"}>{feature.free ? <Check className="h-4 w-4 text-success" /> : <Minus className="h-4 w-4 text-muted-foreground" />}</span></td><td><Check aria-label="Included" className="mx-auto h-4 w-4 text-success" /></td></tr>)}</tbody>
    </table>
    <Button size="lg" className="mt-6 w-full" disabled={plan.isPending || plan.pro} onClick={() => {
      if (!link) { toast.info("Payments are not available yet. No charge was made."); return; }
      window.location.assign(link);
    }}><ExternalLink />{plan.pro ? "Pro is active" : `Upgrade to Pro (R${amount}/${interval === "monthly" ? "mo" : "year"})`}</Button>
    {!link && <p role="status" className="mt-3 text-sm text-muted-foreground">Checkout is not connected yet. You can continue using Free without losing your records.</p>}
    <p className="mt-4 text-xs text-muted-foreground">Pro starts only after payment is verified. All existing sales, expenses and invoices remain accessible on Free.</p>
  </main>;
}