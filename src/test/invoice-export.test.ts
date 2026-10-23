import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { createInvoicePdf, invoiceWhatsAppUrl } from "@/lib/invoice-export";

describe("invoice exports", () => {
  it("opens a direct WhatsApp chat for a South African local number", () => {
    const url = new URL(invoiceWhatsAppUrl("082 123 4567", "TOTAL: R 345,00"));
    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toBe("/27821234567");
    expect(url.searchParams.get("text")).toBe("TOTAL: R 345,00");
  });
  it("keeps international recipients and rejects an email recipient", () => {
    expect(new URL(invoiceWhatsAppUrl("+44 7700 900123", "Invoice")).pathname).toBe("/447700900123");
    expect(() => invoiceWhatsAppUrl("customer@example.com", "Invoice")).toThrow();
  });
  it("creates a lightweight PDF record and paginates long invoices", async () => {
    const blob = await createInvoicePdf("INVOICE INV-0001\n" + "2 x Stock @ R 150,00\n".repeat(100) + "TOTAL: R 345,00");
    expect(blob.type).toBe("application/pdf");
    const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result instanceof ArrayBuffer) resolve(reader.result);
        else reject(new Error("Expected PDF bytes"));
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(blob);
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(1);
    expect(blob.size).toBeLessThan(50000);
  });
});