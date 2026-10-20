import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Minus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { transactionsQuery } from "@/lib/transactions";
import { formatZAR } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { AddTransactionDialog } from "@/components/AddTransactionDialog";

export const Route = createFileRoute("/_authenticated/transactions")({
  head: () => ({
    meta: [
      { title: "Sales & Expenses — SmartBiz SA" },
      { name: "description", content: "Every sale and expense, in Rand." },
      { property: "og:title", content: "Sales & Expenses — SmartBiz SA" },
      { property: "og:description", content: "Every sale and expense, in Rand." },
    ],
  }),
  component: Transactions,
});

function Transactions() {
  const { data = [], isLoading } = useQuery(transactionsQuery);
  const [dialog, setDialog] = useState<null | "sale" | "expense">(null);
  const [filter, setFilter] = useState<"all" | "sale" | "expense">("all");
  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("transactions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["transactions"] }),
  });
  const rows = data.filter((r) => filter === "all" || r.kind === filter);

  return (
    <div className="px-4 pt-8">
      <h1 className="font-display text-2xl font-bold">Sales & Expenses</h1>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button size="lg" onClick={() => setDialog("sale")}><Plus /> Add Sale</Button>
        <Button size="lg" variant="expense" onClick={() => setDialog("expense")}><Minus /> Add Expense</Button>
      </div>
      <div className="mt-5 flex gap-2">
        {(["all", "sale", "expense"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} className="rounded-full" onClick={() => setFilter(f)}>
            {f === "all" ? "All" : f === "sale" ? "Sales" : "Expenses"}
          </Button>
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {isLoading && <li className="text-sm text-muted-foreground">Loading…</li>}
        {!isLoading && rows.length === 0 && (
          <li className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nothing here yet. Add your first entry above.
          </li>
        )}
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{r.description || (r.kind === "sale" ? "Sale" : "Expense")}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(r.occurred_on).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}
              </p>
            </div>
            <p className={`font-display font-semibold ${r.kind === "sale" ? "text-success" : "text-expense"}`}>
              {r.kind === "sale" ? "+" : "−"}{formatZAR(Number(r.amount))}
            </p>
            <button aria-label="Delete" className="p-1.5 text-muted-foreground" onClick={() => del.mutate(r.id)}>
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
      <AddTransactionDialog kind={dialog ?? "sale"} open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)} />
    </div>
  );
}
