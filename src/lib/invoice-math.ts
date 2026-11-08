import { formatZAR, VAT_RATE } from "@/lib/currency";

export type InvoiceLine = { quantity: number | string; unit_price: number | string };
export type InvoiceTotals = { subtotal: number; discount: number; vat: number; total: number };

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Subtotal, discount, 15% VAT and total for a set of invoice lines (prices exclude VAT).
 * The Rand discount comes off before VAT and can never exceed the subtotal.
 */
export function invoiceTotals(lines: InvoiceLine[], discount: number | string = 0): InvoiceTotals {
  const subtotal = lines.reduce(
    (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unit_price) || 0),
    0,
  );
  const sub = round2(subtotal);
  const off = round2(Math.min(Math.max(Number(discount) || 0, 0), sub));
  const net = round2(sub - off);
  const vat = round2(net * VAT_RATE);
  return { subtotal: sub, discount: off, vat, total: round2(net + vat) };
}

/** Next document number, e.g. "QUO-0003" for quotations or "INV-0007" for invoices. */
export function nextDocumentNumber(existing: string[], prefix: "INV" | "QUO"): string {
  let max = 0;
  for (const n of existing) {
    if (!n?.startsWith(`${prefix}-`)) continue;
    const m = /(\d+)\s*$/.exec(n);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}-${String(max + 1).padStart(4, "0")}`;
}

/** An unpaid invoice whose due date has passed. Quotations are never overdue. */
export function isOverdue(
  inv: { status: string; due_on: string | null; kind?: string | null },
  today: string,
): boolean {
  return (inv.kind ?? "invoice") === "invoice" && inv.status !== "paid" && !!inv.due_on && inv.due_on < today;
}

/** Whole days between two yyyy-MM-dd dates (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Next invoice number for a user, e.g. "INV-0007" from ["INV-0006", "INV-0002"]. */
export function nextInvoiceNumber(existing: string[]): string {
  let max = 0;
  for (const n of existing) {
    const m = /(\d+)\s*$/.exec(n ?? "");
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `INV-${String(max + 1).padStart(4, "0")}`;
}

/** Unguessable token used for the read-only share link. */
export function newShareToken(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  const bytes = new Uint8Array(16);
  c?.getRandomValues?.(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function shareUrl(origin: string, token: string): string {
  return `${origin}/invoice/${token}`;
}

/** Today's date as yyyy-MM-dd in the user's own timezone. */
export function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  sent: "Sent",
  paid: "Paid",
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
}

/** Plain-text invoice summary, ready to paste into WhatsApp or SMS. */
export function buildInvoiceText(input: {
  number: string;
  kind?: "invoice" | "quote" | undefined;
  status: string;
  issuedOn: string;
  dueOn?: string | null | undefined;
  clientName: string;
  businessName?: string | undefined;
  businessPhone?: string | undefined;
  vatNumber?: string | undefined;
  notes?: string | undefined;
  lines: { description: string; quantity: number | string; unit_price: number | string }[];
  totals: InvoiceTotals;
}): string {
  const out: string[] = [];
  out.push(`${input.kind === "quote" ? "QUOTATION" : "INVOICE"} ${input.number}${input.businessName ? ` — ${input.businessName}` : ""}`);
  if (input.businessPhone) out.push(`Tel: ${input.businessPhone}`);
  if (input.vatNumber) out.push(`VAT no: ${input.vatNumber}`);
  out.push("");
  if (input.clientName) out.push(`Billed to: ${input.clientName}`);
  const dates = [
    input.issuedOn ? `Date: ${formatDate(input.issuedOn)}` : "",
    input.dueOn ? `Due: ${formatDate(input.dueOn)}` : "",
  ].filter(Boolean);
  if (dates.length) out.push(dates.join("  |  "));
  out.push("");

  for (const l of input.lines) {
    const qty = Number(l.quantity) || 0;
    const price = Number(l.unit_price) || 0;
    out.push(
      `${qty} x ${l.description || "Item"} @ ${formatZAR(price)} = ${formatZAR(qty * price)}`,
    );
  }

  out.push("");
  out.push(`Subtotal: ${formatZAR(input.totals.subtotal)}`);
  if (input.totals.discount > 0) out.push(`Discount: -${formatZAR(input.totals.discount)}`);
  out.push(`VAT (15%): ${formatZAR(input.totals.vat)}`);
  out.push(`TOTAL: ${formatZAR(input.totals.total)}`);
  if (input.kind === "quote") out.push("This is a quotation, not a request for payment.");
  else out.push(`Status: ${STATUS_LABEL[input.status] ?? input.status}`);
  if (input.notes?.trim()) {
    out.push("");
    out.push(input.notes.trim());
  }
  return out.join("\n");
}
