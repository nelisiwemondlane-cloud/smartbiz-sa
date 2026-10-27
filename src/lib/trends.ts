export type TrendRow = { kind: string; amount: number | string; occurred_on: string };
export type TrendPoint = { month: string; label: string; sales: number; expenses: number; profit: number };

/** Monthly sales/expenses/profit for the `count` months ending at `end` (YYYY-MM), oldest first. */
export function monthlyTrend(rows: TrendRow[], end: string, count = 6): TrendPoint[] {
  const [y = 1970, m = 1] = end.split("-").map(Number);
  const points: TrendPoint[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    const month = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-ZA", { month: "short", timeZone: "UTC" });
    points.push({ month, label, sales: 0, expenses: 0, profit: 0 });
  }
  const byMonth = new Map(points.map((p) => [p.month, p]));
  for (const r of rows) {
    const p = byMonth.get(r.occurred_on.slice(0, 7));
    if (!p) continue;
    const a = Number(r.amount) || 0;
    if (r.kind === "sale") p.sales += a;
    else p.expenses += a;
  }
  for (const p of points) p.profit = p.sales - p.expenses;
  return points;
}
