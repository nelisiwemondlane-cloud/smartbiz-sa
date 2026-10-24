import { summarise } from "@/lib/currency";

export type ReportTransaction = { kind: string; amount: number; occurred_on: string; category: string };
export function performanceReport(rows: ReportTransaction[], month: string) {
  const current = rows.filter(row => row.occurred_on.startsWith(month));
  const totals = summarise(current);
  const categories: Record<string, number> = {};
  for (const row of current) {
    if (row.kind === "expense") categories[row.category] = (categories[row.category] ?? 0) + Number(row.amount);
  }
  return { ...totals, transactions: current.length,
    profitMargin: totals.sales > 0 ? (totals.profit / totals.sales) * 100 : null,
    expensesByCategory: Object.entries(categories).sort((a, b) => b[1] - a[1]) };
}