import { createFileRoute } from "@tanstack/react-router";
import { ProAccess } from "@/components/ProAccess";
import { MarketingWorkspace } from "@/components/MarketingWorkspace";
import { useSubscription } from "@/lib/subscriptions";

export const Route = createFileRoute("/_authenticated/marketing")({
  head: () => ({ meta: [
    { title: "Marketing Assistant — BizMind SA" },
    { name: "description", content: "Create marketing copy, organize a calendar, record campaign results and review business performance in BizMind SA." },
    { property: "og:title", content: "Marketing Assistant — BizMind SA" },
    { property: "og:description", content: "Marketing content, planning and performance for your South African business." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: MarketingPage,
});

function MarketingPage() {
  const { user } = Route.useRouteContext();
  const plan = useSubscription();

  if (plan.isPending) return <main className="px-4 pt-8"><h1 className="font-display text-2xl font-bold">Marketing Assistant</h1><p className="mt-3 text-sm text-muted-foreground">Checking your plan…</p></main>;
  if (plan.isError || !plan.pro) return <main className="px-4 pt-8 pb-8"><h1 className="font-display text-2xl font-bold">Marketing Assistant</h1><ProAccess feature="Marketing Assistant" /></main>;

  return <MarketingWorkspace userId={user.id} />;
}