import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, Wallet, Plus, Minus, LogOut, Settings, BarChart3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { transactionsQuery } from "@/lib/transactions";
import { formatZAR, summarise } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { AddTransactionDialog } from "@/components/AddTransactionDialog";
import { WelcomeModal } from "@/components/WelcomeModal";
import { hasSeenWelcome, markWelcomeSeen } from "@/lib/onboarding";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — SmartBiz SA" },
      { name: "description", content: "Your sales, expenses and net profit in Rand." },
      { property: "og:title", content: "Dashboard — SmartBiz SA" },
      { property: "og:description", content: "Your sales, expenses and net profit in Rand." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = Route.useRouteContext();
  const { data = [], isLoading } = useQuery(transactionsQuery);
  const { sales, expenses, profit } = summarise(data);
  const [dialog, setDialog] = useState<null | "sale" | "expense">(null);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (!hasSeenWelcome(window.localStorage, user.id)) setWelcomeOpen(true);
  }, [user.id]);

  function dismissWelcome() {
    markWelcomeSeen(window.localStorage, user.id);
    setWelcomeOpen(false);
  }

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div>
      <header className="bg-hero rounded-b-[2rem] px-5 pb-8 pt-10 text-primary-foreground">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm opacity-80">Sawubona 👋</p>
            <h1 className="font-display text-2xl font-bold">SmartBiz SA</h1>
            <p className="mt-0.5 max-w-[14rem] truncate text-xs opacity-70">{user.email}</p>
          </div>
          <div className="flex gap-1">
            <Button asChild size="icon" variant="ghost"><Link to="/settings" aria-label="Settings"><Settings /></Link></Button>
            <Button onClick={signOut} aria-label="Sign out" size="icon" variant="ghost"><LogOut /></Button>
          </div>
        </div>
        <div className="mt-6">
          <p className="text-sm opacity-80">Estimated Net Profit</p>
          <p className="font-display text-4xl font-extrabold tracking-tight">
            {isLoading ? "…" : formatZAR(profit)}
          </p>
        </div>
      </header>

      <section className="-mt-4 space-y-3 px-4">
        <SummaryCard label="Total Sales" value={sales} icon={<TrendingUp className="h-5 w-5" />} tone="sale" loading={isLoading} />
        <SummaryCard label="Total Expenses" value={expenses} icon={<TrendingDown className="h-5 w-5" />} tone="expense" loading={isLoading} />
        <SummaryCard label="Estimated Net Profit" value={profit} icon={<Wallet className="h-5 w-5" />} tone="profit" loading={isLoading} hint="Sales − Expenses" />
      </section>

      <section className="mt-6 px-4">
        <h2 className="mb-3 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">Quick actions</h2>
        <div className="grid grid-cols-2 gap-3">
          <Button size="lg" onClick={() => setDialog("sale")}>
            <Plus /> Add Sale
          </Button>
          <Button size="lg" variant="expense" onClick={() => setDialog("expense")}>
            <Minus /> Add Expense
          </Button>
        </div>
      </section>

      <AddTransactionDialog kind={dialog ?? "sale"} open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)} />
      <WelcomeModal open={welcomeOpen} onDismiss={dismissWelcome} />
      <div className="mt-5 px-4"><Button asChild variant="outline" className="w-full"><Link to="/reports"><BarChart3 /> Performance reports · Pro</Link></Button></div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  tone,
  loading,
  hint,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: "sale" | "expense" | "profit";
  loading: boolean;
  hint?: string;
}) {
  const iconTone =
    tone === "sale" ? "bg-secondary text-primary" : tone === "expense" ? "bg-expense/10 text-expense" : "bg-accent/25 text-accent-foreground";
  const valueTone = tone === "profit" && value < 0 ? "text-expense" : "text-foreground";
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconTone}`}>{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">
          {label} <span className="text-xs">(R)</span>
        </p>
        <p className={`font-display text-xl font-bold ${valueTone}`}>{loading ? "…" : formatZAR(value)}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}
