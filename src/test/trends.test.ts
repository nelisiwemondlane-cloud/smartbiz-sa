import { describe, expect, it } from "vitest";
import { monthlyTrend } from "@/lib/trends";

describe("monthly trend", () => {
  const rows = [
    { kind: "sale", amount: 1000, occurred_on: "2026-10-03" },
    { kind: "expense", amount: "250", occurred_on: "2026-10-20" },
    { kind: "sale", amount: 400, occurred_on: "2026-09-01" },
    { kind: "sale", amount: 999, occurred_on: "2026-01-01" },
  ];
  it("returns six months ending at the chosen month", () => {
    const t = monthlyTrend(rows, "2026-10");
    expect(t.map((p) => p.month)).toEqual(["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"]);
  });
  it("profit is sales minus expenses per month", () => {
    const t = monthlyTrend(rows, "2026-10");
    expect(t[5]).toMatchObject({ sales: 1000, expenses: 250, profit: 750 });
    expect(t[4]?.profit).toBe(400);
  });
  it("ignores months outside the window", () => {
    expect(monthlyTrend(rows, "2026-10").reduce((s, p) => s + p.sales, 0)).toBe(1400);
  });
  it("crosses year boundaries", () => {
    expect(monthlyTrend([], "2026-02", 3).map((p) => p.month)).toEqual(["2025-12", "2026-01", "2026-02"]);
  });
});
