import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FilePlus2, FileText, Search, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatZAR } from "@/lib/currency";
import { isOverdue, newShareToken, todayISO } from "@/lib/invoice-math";
import { docTotal, outstandingSummary } from "@/lib/business";
import { useSubscription } from "@/lib/subscriptions";
import { Input } from "@/components/ui/input";
import { invoicesQuery } from "@/lib/invoices";
import { InvoiceStatusBadge } from "@/components/InvoiceStatus";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/invoices")({
  head: () => ({
    meta: [
      { title: "Invoices — BizMind SA" },
      {
        name: "description",
        content:
          "Create invoices in Rand with line items and 15% VAT, mark them paid, and send customers a link they can open on any phone.",
      },
      { property: "og:title", content: "Invoices — BizMind SA" },
      {
        property: "og:description",
        content: "Create and send invoices in Rand, with VAT calculated for you.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Invoices,
});

type Filter = "all" | "unpaid" | "overdue" | "paid" | "quotes";

function Invoices() {
  const { data = [], isLoading, isError, refetch } = useQuery(invoicesQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const plan = useSubscription();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const today = todayISO();

  const create = useMutation({
    mutationFn: async (kind: "invoice" | "quote") => {
      const { data: created, error } = await supabase
        .from("invoices")
        .insert({
          number: "NEW", // replaced by the next number on the server
          kind,
          client_name: "",
          status: "draft",
          issued_on: today,
          share_token: newShareToken(),
        })
        .select("id")
        .single();
      if (error) throw error;
      return created.id as string;
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      navigate({ to: "/invoices/$id", params: { id } });
    },
    onError: () => toast.error("Couldn't create it. Check your connection and try again."),
  });

  const out = outstandingSummary(data, today);
  const q = search.trim().toLowerCase();
  const shown = data.filter((inv) => {
    const kind = inv.kind ?? "invoice";
    if (filter === "quotes" && kind !== "quote") return false;
    if (filter !== "quotes" && filter !== "all" && kind === "quote") return false;
    if (filter === "unpaid" && inv.status !== "sent") return false;
    if (filter === "paid" && inv.status !== "paid") return false;
    if (filter === "overdue" && !isOverdue(inv, today)) return false;
    return !q || inv.number.toLowerCase().includes(q) || inv.client_name.toLowerCase().includes(q);
  });

  const chips: [Filter, string][] = [["all", "All"], ["unpaid", "Unpaid"], ["overdue", "Overdue"], ["paid", "Paid"], ["quotes", "Quotes"]];

  return (
    <div className="px-4 pt-8 pb-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Invoices</h1>
          <p className="text-sm text-muted-foreground">Quote, send and track what's still owing you.</p>
        </div>
        <Link
          to="/business"
          aria-label="Business details"
          className="mt-1 flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground"
        >
          <Settings2 className="h-4 w-4" /> Details
        </Link>
      </div>

      {!isLoading && out.count > 0 && (
        <Link to="/reminders" className="mt-4 flex items-center justify-between rounded-2xl border border-border bg-card p-4 shadow-card">
          <div>
            <p className="text-xs text-muted-foreground">Customers owe you</p>
            <p className="font-display text-xl font-bold">{formatZAR(out.amount)}</p>
            <p className="text-xs text-muted-foreground">{out.count} unpaid{out.overdueCount ? ` · ${out.overdueCount} overdue` : ""}</p>
          </div>
          <span className="text-sm font-semibold text-primary">Remind</span>
        </Link>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button size="lg" onClick={() => create.mutate("invoice")} disabled={create.isPending}>
          <FilePlus2 /> {create.isPending ? "Opening…" : "New invoice"}
        </Button>
        {plan.pro ? (
          <Button size="lg" variant="outline" onClick={() => create.mutate("quote")} disabled={create.isPending}>
            <FileText /> New quote
          </Button>
        ) : (
          <Button asChild size="lg" variant="outline"><Link to="/upgrade"><FileText /> Quotes · Pro</Link></Button>
        )}
      </div>

      <div className="relative mt-5">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search invoices" placeholder="Search by customer or number" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {chips.map(([key, label]) => (
          <button key={key} type="button" onClick={() => setFilter(key)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${filter === key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground"}`}>
            {label}
          </button>
        ))}
      </div>

      <h2 className="mt-4 mb-3 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {isLoading ? "Loading…" : `${shown.length} shown`}
      </h2>

      {isError && (
        <div role="alert" className="mb-3 rounded-xl border border-expense/40 bg-card p-3 text-sm">
          Invoices couldn't load. Your records are safe. <button className="font-semibold text-primary underline" onClick={() => void refetch()}>Try again</button>
        </div>
      )}

      <ul className="space-y-2">
        {!isLoading && shown.length === 0 && (
          <li className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {data.length === 0 ? <>No invoices yet. Tap <span className="font-semibold">New invoice</span> to make your first one.</> : "Nothing matches this filter."}
          </li>
        )}

        {shown.map((inv) => {
          const overdue = isOverdue(inv, today);
          return (
            <li key={inv.id}>
              <Link
                to="/invoices/$id"
                params={{ id: inv.id }}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-display font-semibold">{inv.number}</p>
                    {inv.kind === "quote" ? (
                      <span className="rounded-full bg-accent/25 px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">Quote</span>
                    ) : (
                      <InvoiceStatusBadge status={inv.status} />
                    )}
                    {overdue && <span className="rounded-full bg-expense/10 px-2 py-0.5 text-[11px] font-semibold text-expense">Overdue</span>}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {inv.client_name || "No customer yet"} ·{" "}
                    {new Date(inv.issued_on).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <p className="font-display text-lg font-bold">{formatZAR(docTotal(inv))}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
