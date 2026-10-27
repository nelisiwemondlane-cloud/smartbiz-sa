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
import { monthlyTrend } from "@/lib/trends";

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
  const { data = [], isLoading, isError, refetch } = useQuery(transactionsQuery);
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
            <p className="text-sm opacity-80">Sawubona 👋 · Growing Local Enterprises.</p>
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

      {isError && (
        <div role="alert" className="mx-4 mt-4 rounded-xl border border-expense/40 bg-card p-3 text-sm">
          Your figures couldn't load. Your records are safe. <button className="font-semibold text-primary underline" onClick={() => void refetch()}>Try again</button>
        </div>
      )}

      {!isLoading && !isError && <Trend rows={data} />}
      {!isLoading && !isError && <Recent rows={data} onAdd={() => setDialog("sale")} />}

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

type Row = { id: string; kind: string; amount: number; description: string; category: string; occurred_on: string };

function Trend({ rows }: { rows: Row[] }) {
  const now = new Date();
  const points = monthlyTrend(rows, `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  const max = Math.max(1, ...points.flatMap((p) => [p.sales, p.expenses]));
  if (!points.some((p) => p.sales || p.expenses)) return null;
  return (
    <section className="mx-4 mt-6 rounded-2xl border border-border bg-card p-4 shadow-card">
      <h2 className="font-display text-sm font-semibold">Last 6 months</h2>
      <div className="mt-1 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-primary" />Sales</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-accent" />Expenses</span>
      </div>
      <div className="mt-3 flex h-32 items-end justify-between gap-2">
        {points.map((p) => (
          <div key={p.month} className="flex flex-1 flex-col items-center gap-1" title={`${p.label}: sales ${formatZAR(p.sales)}, expenses ${formatZAR(p.expenses)}, profit ${formatZAR(p.profit)}`}>
            <div className="flex h-24 w-full items-end justify-center gap-0.5">
              <div className="w-1/3 rounded-t bg-primary transition-all" style={{ height: `${(p.sales / max) * 100}%` }} />
              <div className="w-1/3 rounded-t bg-accent transition-all" style={{ height: `${(p.expenses / max) * 100}%` }} />
            </div>
            <span className="text-[10px] text-muted-foreground">{p.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Recent({ rows, onAdd }: { rows: Row[]; onAdd: () => void }) {
  const recent = rows.slice(0, 5);
  return (
    <section className="mt-6 px-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">Recent activity</h2>
        {recent.length > 0 && <Link to="/transactions" className="text-sm font-medium text-primary">See all</Link>}
      </div>
      {recent.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-5 text-center">
          <p className="font-medium">No sales or expenses yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Record your first sale and your profit will appear here.</p>
          <Button className="mt-3" onClick={onAdd}><Plus /> Add your first sale</Button>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {recent.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{r.description || r.category}</p>
                <p className="text-xs text-muted-foreground">{r.category} · {new Date(r.occurred_on).toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}</p>
              </div>
              <span className={`shrink-0 font-semibold ${r.kind === "sale" ? "text-success" : "text-expense"}`}>{r.kind === "sale" ? "+" : "−"}{formatZAR(Number(r.amount))}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
