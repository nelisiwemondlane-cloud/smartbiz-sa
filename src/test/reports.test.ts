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
import { periodRange, rangeReport, reportCsv } from "@/lib/reports";
it("weeks run Monday to Sunday", () => {
  expect(periodRange("week", "2026-11-08")).toEqual({ from: "2026-11-02", to: "2026-11-08" });
});
it("CSV lists each transaction and the estimated profit", () => {
  const r = rangeReport([{ kind: "sale", amount: 1000, occurred_on: "2026-11-03", category: "Sales Revenue" }, { kind: "expense", amount: 400, occurred_on: "2026-11-04", category: "Stock" }], "2026-11-01", "2026-11-30");
  const csv = reportCsv(r, "2026-11-01", "2026-11-30");
  expect(csv).toContain("2026-11-04,Expense,Stock,,400.00");
  expect(csv).toContain("Estimated profit,600.00");
});
