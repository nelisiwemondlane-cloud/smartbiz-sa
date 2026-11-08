import { describe, expect, it } from "vitest";
import { businessHealth } from "@/lib/health";
import { customerBalance, outstandingSummary } from "@/lib/business";

const today = "2026-11-08";
const sale = (d: string, amount = 100) => ({ kind: "sale", amount, occurred_on: d });
const inv = (status: string, due_on: string | null, price = 100, extra: Record<string, unknown> = {}) => ({
  kind: "invoice", status, due_on, issued_on: "2026-10-01", client_name: "Thandi",
  discount: 0, invoice_items: [{ quantity: 1, unit_price: price }], ...extra,
});

describe("business health", () => {
  it("gives no score with fewer than 5 recent records", () => {
    const r = businessHealth([sale("2026-11-01"), sale("2026-11-02")], [], today);
    expect(r.score).toBeNull();
  });
  it("each overdue invoice costs 5 of the 20 overdue points", () => {
    const txns = ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05"].map((d) => sale(d));
    const r = businessHealth(txns, [inv("sent", "2026-10-01"), inv("sent", "2026-10-02")], today);
    if (r.score === null) throw new Error("expected a score");
    expect(r.factors.find((f) => f.key === "overdue")?.points).toBe(10);
  });
});

describe("money owed", () => {
  it("outstanding counts sent invoices only, with VAT", () => {
    const s = outstandingSummary([inv("sent", "2026-11-01"), inv("draft", null), inv("paid", null), inv("sent", null, 100, { kind: "quote" })], today);
    expect(s).toEqual({ count: 1, amount: 115, overdueCount: 1, overdueAmount: 115 });
  });
  it("a customer's balance splits paid and owed", () => {
    const b = customerBalance([inv("paid", null), inv("sent", null, 200)], { id: "c1", name: "thandi" });
    expect(b).toEqual({ paid: 115, owed: 230, invoices: 2 });
  });
});
