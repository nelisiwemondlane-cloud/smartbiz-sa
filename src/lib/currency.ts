const zar = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats a number as South African Rand, e.g. R 1 234,50 */
export function formatZAR(value: number): string {
  return zar.format(Number.isFinite(value) ? value : 0);
}

export const VAT_RATE = 0.15;

export type Txn = { kind: "sale" | "expense"; amount: number | string };

export function summarise(rows: Txn[]) {
  let sales = 0;
  let expenses = 0;
  for (const r of rows) {
    const a = Number(r.amount) || 0;
    if (r.kind === "sale") sales += a;
    else expenses += a;
  }
  return { sales, expenses, profit: sales - expenses };
}
