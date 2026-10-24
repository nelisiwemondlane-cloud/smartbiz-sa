import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type InventoryRow = {
  id: string;
  product_name: string;
  quantity: number;
  cost_price: number;
  selling_price: number;
  created_at: string;
  updated_at: string;
  low_stock_threshold?: number;
};

export const inventoryQuery = queryOptions({
  queryKey: ["inventory"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("inventory_items")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as InventoryRow[];
  },
});

export type StockSummary = {
  items: number;
  units: number;
  stockValue: number;
  potentialProfit: number;
};

/** Value of stock on hand at cost, and profit if every unit sold at its price. */
export function stockSummary(rows: InventoryRow[]): StockSummary {
  let units = 0;
  let stockValue = 0;
  let potentialProfit = 0;
  for (const r of rows) {
    const qty = Number(r.quantity) || 0;
    const cost = Number(r.cost_price) || 0;
    const price = Number(r.selling_price) || 0;
    units += qty;
    stockValue += qty * cost;
    potentialProfit += qty * (price - cost);
  }
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  return {
    items: rows.length,
    units: round2(units),
    stockValue: round2(stockValue),
    potentialProfit: round2(potentialProfit),
  };
}
