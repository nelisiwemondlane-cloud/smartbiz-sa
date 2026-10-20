import { describe, expect, it } from "vitest";
import { formatZAR, summarise } from "@/lib/currency";

describe("currency", () => {
  it("formats amounts in Rand", () => {
    expect(formatZAR(1234.5)).toMatch(/^R\s?1\s?234,50$/);
  });
  it("net profit is sales minus expenses", () => {
    const s = summarise([
      { kind: "sale", amount: 500 },
      { kind: "sale", amount: "250.50" },
      { kind: "expense", amount: 300 },
    ]);
    expect(s).toEqual({ sales: 750.5, expenses: 300, profit: 450.5 });
  });
});
