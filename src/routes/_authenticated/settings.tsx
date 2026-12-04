import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Crown, LogOut, Building2, BarChart3, Users, BellRing, LifeBuoy, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/lib/subscriptions";
import { PLAN_CONFIG } from "@/lib/plans";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [
    { title: "Settings & subscription — BizMind SA" }, { name: "description", content: "Manage your BizMind SA account, business details and subscription." },
    { property: "og:title", content: "Settings & subscription — BizMind SA" }, { property: "og:description", content: "Your account and BizMind SA plan." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Settings,
});
function Settings() {
  const { user } = Route.useRouteContext();
  const plan = useSubscription();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const subscription = plan.data?.subscription;
  const date = subscription?.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString("en-ZA", { dateStyle: "long" }) : null;
  return <main className="px-4 pt-8 pb-6">
    <Button asChild variant="ghost" className="mb-4"><Link to="/dashboard"><ArrowLeft /> Dashboard</Link></Button>
    <h1 className="font-display text-2xl font-bold">Settings</h1>
    <p className="mt-2 break-words text-sm text-muted-foreground">{user.email}</p>
    <section className="mt-6 border-y border-border py-5">
      <h2 className="flex items-center gap-2 font-display font-semibold"><Crown className="h-5 w-5 text-primary" /> Subscription</h2>
      {plan.isPending ? <p className="mt-3 text-sm">Checking your plan…</p> : plan.isError ? <div role="alert" className="mt-3"><p className="text-sm">Your plan could not be checked. Your records are still available.</p><Button variant="outline" onClick={() => void plan.refetch()}>Try again</Button></div> : <dl className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between gap-3"><dt>Plan</dt><dd className="font-semibold">{plan.pro ? PLAN_CONFIG.pro.name : PLAN_CONFIG.free.name}</dd></div>
        <div className="flex justify-between gap-3"><dt>Status</dt><dd className="capitalize">{subscription?.status ?? "active"}{subscription?.plan_type === "pro" && subscription.status === "active" && !plan.pro ? " · expired" : ""}</dd></div>
        <div className="flex justify-between gap-3"><dt>{plan.pro ? "Renewal date" : "Last period end"}</dt><dd>{date ?? "No renewal due"}</dd></div>
      </dl>}
      <Button asChild className="mt-5 w-full"><Link to="/upgrade">{plan.pro ? "View subscription plans" : `Upgrade to Pro (R${PLAN_CONFIG.pro.monthlyPrice}/mo)`}</Link></Button>
      {plan.pro && <p className="mt-3 text-xs text-muted-foreground">To manage billing or cancellation, use the link in your payment receipt.</p>}
    </section>
    <div className="mt-5 space-y-3">
      <Button asChild variant="outline" className="w-full justify-start"><Link to="/business"><Building2 /> Business details</Link></Button>
      <Button asChild variant="outline" className="w-full justify-start"><Link to="/customers"><Users /> Customers</Link></Button>
      <Button asChild variant="outline" className="w-full justify-start"><Link to="/reminders"><BellRing /> Payment reminders</Link></Button>
      <Button asChild variant="outline" className="w-full justify-start"><Link to="/reports"><BarChart3 /> Performance reports</Link></Button>
      <Button asChild variant="outline" className="w-full justify-start"><Link to="/marketing"><Sparkles /> Marketing Assistant · Pro</Link></Button>
      <Button asChild variant="outline" className="w-full justify-start"><Link to="/support"><LifeBuoy /> Help &amp; Support</Link></Button>
      <Button variant="ghost" className="w-full justify-start text-expense" onClick={async () => {
        try { await qc.cancelQueries(); qc.clear(); const { error } = await supabase.auth.signOut(); if (error) throw error; await navigate({ to: "/auth", replace: true }); }
        catch { toast.error("Could not sign out. Please try again."); }
      }}><LogOut /> Sign out</Button>
    </div>
  </main>;
}