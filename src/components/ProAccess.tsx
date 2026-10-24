import { Link } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/lib/subscriptions";

export function ProAccess({ feature }: { feature: string }) {
  const plan = useSubscription();
  return <div className="mt-4 space-y-2 border-y border-border py-4">
    <p className="flex items-center gap-2 text-sm font-semibold"><LockKeyhole className="h-4 w-4" />{feature} · Pro</p>
    {plan.isPending ? <p className="text-sm text-muted-foreground">Checking your plan…</p> : <>
      {plan.isError && <p role="alert" className="text-sm text-muted-foreground">Plan unavailable. Your records remain accessible.</p>}
      <Button asChild variant="outline" className="w-full"><Link to="/upgrade">View Pro plans</Link></Button>
      {plan.isError && <Button variant="ghost" onClick={() => void plan.refetch()}>Retry plan check</Button>}
    </>}
  </div>;
}