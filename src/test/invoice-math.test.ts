import { describe, expect, it } from "vitest";
import { buildInvoiceText, invoiceTotals, nextInvoiceNumber } from "@/lib/invoice-math";

describe("invoiceTotals", () => {
  it("adds 15% VAT on top of the line subtotal", () => {
    const totals = invoiceTotals([
      { quantity: 2, unit_price: 15 },
      { quantity: 1, unit_price: "100.00" },
    ]);

    expect(totals.subtotal).toBeCloseTo(130, 2);
    expect(totals.vat).toBeCloseTo(19.5, 2);
    expect(totals.total).toBeCloseTo(149.5, 2);
  });

  it("is zero for an invoice with no items", () => {
    expect(invoiceTotals([])).toEqual({ subtotal: 0, vat: 0, total: 0 });
  });
});

describe("nextInvoiceNumber", () => {
  it("counts up from the highest number already used", () => {
    expect(nextInvoiceNumber(["INV-0006", "INV-0002"])).toBe("INV-0007");
    expect(nextInvoiceNumber([])).toBe("INV-0001");
  });
});

describe("buildInvoiceText", () => {
  it("shows the Rand total and VAT line for WhatsApp", () => {
    const totals = invoiceTotals([{ quantity: 2, unit_price: 15 }]);
    const text = buildInvoiceText({
      number: "INV-0001",
      status: "sent",
      issuedOn: "2026-10-20",
      dueOn: null,
      clientName: "Thandi",
      businessName: "Thandi's Kitchen",
      lines: [{ description: "Vetkoek", quantity: 2, unit_price: 15 }],
      totals,
    });

    expect(text).toContain("INVOICE INV-0001");
    expect(text).toContain("Billed to: Thandi");
    expect(text).toContain("2 x Vetkoek");
    expect(text).toMatch(/VAT \(15%\): R\s4,50/);
    expect(text).toMatch(/TOTAL: R\s34,50/);
  });
});
