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
export type Period = "day" | "week" | "month";

/** Inclusive yyyy-MM-dd range for the day, Monday-start week, or month containing `date`. */
export function periodRange(period: Period, date: string): { from: string; to: string } {
  const d = new Date(`${date}T00:00:00Z`);
  const iso = (x: Date) => x.toISOString().slice(0, 10);
  if (period === "day") return { from: date, to: date };
  if (period === "week") {
    const back = (d.getUTCDay() + 6) % 7;
    const start = new Date(d.getTime() - back * 86_400_000);
    return { from: iso(start), to: iso(new Date(start.getTime() + 6 * 86_400_000)) };
  }
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  return { from: iso(start), to: iso(end) };
}

export function rangeReport(rows: ReportTransaction[], from: string, to: string) {
  const current = rows.filter((r) => r.occurred_on >= from && r.occurred_on <= to);
  const totals = summarise(current);
  const categories: Record<string, number> = {};
  for (const row of current) {
    if (row.kind === "expense") categories[row.category] = (categories[row.category] ?? 0) + Number(row.amount);
  }
  return { ...totals, rows: current, transactions: current.length,
    profitMargin: totals.sales > 0 ? (totals.profit / totals.sales) * 100 : null,
    expensesByCategory: Object.entries(categories).sort((a, b) => b[1] - a[1]) };
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV of every transaction in the report, plus totals, ready for Excel or Google Sheets. */
export function reportCsv(report: ReturnType<typeof rangeReport>, from: string, to: string): string {
  const lines = [["Date", "Type", "Category", "Description", "Amount (R)"].join(",")];
  for (const r of report.rows) {
    const row = r as ReportTransaction & { description?: string };
    lines.push([r.occurred_on, r.kind === "sale" ? "Sale" : "Expense", r.category, row.description ?? "", Number(r.amount).toFixed(2)].map(csvCell).join(","));
  }
  lines.push("");
  lines.push(`Period,${from} to ${to}`);
  lines.push(`Total sales,${report.sales.toFixed(2)}`);
  lines.push(`Total expenses,${report.expenses.toFixed(2)}`);
  lines.push(`Estimated profit,${report.profit.toFixed(2)}`);
  return lines.join("\n");
}
