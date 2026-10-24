import { expect, it } from "vitest";
import { performanceReport } from "@/lib/reports";
it("reports calculate sales minus expenses within the selected month", () => {
  const report = performanceReport([
    { kind: "sale", amount: 1000, occurred_on: "2026-10-01", category: "Sales Revenue" },
    { kind: "expense", amount: 250, occurred_on: "2026-10-02", category: "Stock" },
    { kind: "sale", amount: 100, occurred_on: "2026-09-01", category: "Sales Revenue" },
  ], "2026-10");
  expect(report).toMatchObject({ sales: 1000, expenses: 250, profit: 750, profitMargin: 75, transactions: 2, expensesByCategory: [["Stock", 250]] });
});