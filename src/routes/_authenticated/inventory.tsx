import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatZAR } from "@/lib/currency";
import { inventoryQuery, stockSummary, type InventoryRow } from "@/lib/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSubscription } from "@/lib/subscriptions";
import { ProAccess } from "@/components/ProAccess";

export const Route = createFileRoute("/_authenticated/inventory")({
  head: () => ({
    meta: [
      { title: "Inventory — SmartBiz SA" },
      {
        name: "description",
        content:
          "See every product you sell with its quantity on hand, cost price and selling price, and update stock as things move.",
      },
      { property: "og:title", content: "Inventory — SmartBiz SA" },
      {
        property: "og:description",
        content: "Track your stock quantities, cost prices and selling prices in Rand.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Inventory,
});

function clean(v: string) {
  const n = Number(String(v).replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function Inventory() {
  const { data = [], isLoading, isError, refetch } = useQuery(inventoryQuery);
  const subscription = useSubscription();
  const lowStock = data.filter(row => Number(row.quantity) <= (row.low_stock_threshold ?? 5));
  const qc = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const setQty = useMutation({
    mutationFn: async ({ id, quantity }: { id: string; quantity: number }) => {
      if (!subscription.pro) throw new Error("Pro is required to update stock.");
      const { error } = await supabase
        .from("inventory_items")
        .update({ quantity, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      if (!subscription.pro) throw new Error("Pro is required to remove stock items.");
      const { error } = await supabase.from("inventory_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Product removed");
      qc.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function commit(row: InventoryRow, raw: string) {
    if (!subscription.pro) return;
    const value = clean(raw);
    setDrafts((d) => {
      const next = { ...d };
      delete next[row.id];
      return next;
    });
    if (value === null) {
      toast.error("Quantity must be a number of 0 or more");
      return;
    }
    if (value === Number(row.quantity)) return;
    setQty.mutate({ id: row.id, quantity: value });
  }

  const summary = stockSummary(data);

  return (
    <div className="px-4 pt-8 pb-6">
      <h1 className="font-display text-2xl font-bold">Inventory</h1>
      <p className="text-sm text-muted-foreground">Your saved stock items and what they're worth.</p>
      {!subscription.pro && <ProAccess feature="Stock management & low-stock alerts" />}
      {subscription.pro && <section className="mt-4 border-y border-border py-3"><h2 className="text-sm font-semibold">Low-stock alerts</h2><p className="mt-1 text-sm text-muted-foreground">{lowStock.length ? `${lowStock.length} product${lowStock.length === 1 ? "" : "s"} need restocking` : "No low-stock items"}</p>{lowStock.map(row => <p key={row.id} className="mt-1 text-sm text-expense">{row.product_name} · {row.quantity} remaining</p>)}</section>}
      {isError && <div role="alert" className="mt-4"><p className="text-sm">Stock could not be loaded. Your records are unchanged.</p><Button variant="outline" onClick={() => void refetch()}>Try again</Button></div>}

      {subscription.pro && <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card p-3 shadow-card">
          <p className="text-xs text-muted-foreground">Stock value (at cost)</p>
          <p className="font-display text-lg font-bold">{formatZAR(summary.stockValue)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3 shadow-card">
          <p className="text-xs text-muted-foreground">Profit if all sold</p>
          <p className="font-display text-lg font-bold text-success">
            {formatZAR(summary.potentialProfit)}
          </p>
        </div>
      </div>}

      <h2 className="mt-6 mb-3 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {isLoading ? "Loading…" : `${summary.items} product${summary.items === 1 ? "" : "s"}`}
      </h2>

      <ul className="space-y-3">
        {!isLoading && data.length === 0 && (
          <li className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No products yet. Use{" "}
            <Link to="/calculator" className="font-semibold text-primary underline">
              Profit &amp; Pricing
            </Link>{" "}
            to add your first one.
          </li>
        )}

        {data.map((row) => {
          const cost = Number(row.cost_price) || 0;
          const price = Number(row.selling_price) || 0;
          const perUnit = price - cost;
          const draft = drafts[row.id];
          return (
            <li key={row.id} className="rounded-2xl border border-border bg-card p-4 shadow-card">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display font-semibold">{row.product_name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Cost {formatZAR(cost)} · Sells {formatZAR(price)}
                  </p>
                  <p className={`text-xs font-medium ${perUnit >= 0 ? "text-success" : "text-expense"}`}>
                    {perUnit >= 0 ? "+" : "−"}
                    {formatZAR(Math.abs(perUnit))} profit per unit
                  </p>
                </div>
                 <Button
                   size="icon" variant="ghost"
                   disabled={!subscription.pro || del.isPending}
                  aria-label={`Delete ${row.product_name}`}
                  className="p-1.5 text-muted-foreground"
                  onClick={() => {
                    if (confirm(`Remove ${row.product_name} from inventory?`)) del.mutate(row.id);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                 </Button>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Qty
                </span>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Decrease quantity"
                  disabled={!subscription.pro || setQty.isPending}
                  onClick={() => commit(row, String(Math.max(0, (Number(row.quantity) || 0) - 1)))}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                  aria-label={`Quantity for ${row.product_name}`}
                  inputMode="decimal"
                  className="h-10 w-20 text-center text-lg"
                  value={draft ?? row.quantity}
                  readOnly={!subscription.pro}
                  onChange={(e) => setDrafts((d) => ({ ...d, [row.id]: e.target.value }))}
                  onBlur={(e) => commit(row, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commit(row, (e.target as HTMLInputElement).value);
                    }
                  }}
                />
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Increase quantity"
                  disabled={!subscription.pro || setQty.isPending}
                  onClick={() => commit(row, String((Number(row.quantity) || 0) + 1))}
                >
                  <Plus className="h-4 w-4" />
                </Button>
                <span className="ml-auto text-sm text-muted-foreground">
                  {formatZAR((Number(row.quantity) || 0) * cost)} on shelf
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
