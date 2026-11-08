import { describe, expect, it } from "vitest";
import { buildInvoiceText, invoiceTotals, isOverdue, nextDocumentNumber, nextInvoiceNumber } from "@/lib/invoice-math";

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
    expect(invoiceTotals([])).toEqual({ subtotal: 0, discount: 0, vat: 0, total: 0 });
  });
});

describe("discounts", () => {
  it("takes the Rand discount off before adding 15% VAT", () => {
    const t = invoiceTotals([{ quantity: 1, unit_price: 200 }], 50);
    expect(t).toEqual({ subtotal: 200, discount: 50, vat: 22.5, total: 172.5 });
  });
  it("never discounts below zero", () => {
    expect(invoiceTotals([{ quantity: 1, unit_price: 100 }], 500).total).toBe(0);
  });
});

describe("quotes and overdue", () => {
  it("numbers quotations separately from invoices", () => {
    expect(nextDocumentNumber(["INV-0009", "QUO-0002"], "QUO")).toBe("QUO-0003");
    expect(nextDocumentNumber(["QUO-0002"], "INV")).toBe("INV-0001");
  });
  it("an unpaid invoice past its due date is overdue", () => {
    expect(isOverdue({ status: "sent", due_on: "2026-11-01", kind: "invoice" }, "2026-11-08")).toBe(true);
  });
  it("paid invoices and quotations are never overdue", () => {
    expect(isOverdue({ status: "paid", due_on: "2026-11-01", kind: "invoice" }, "2026-11-08")).toBe(false);
    expect(isOverdue({ status: "sent", due_on: "2026-11-01", kind: "quote" }, "2026-11-08")).toBe(false);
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
