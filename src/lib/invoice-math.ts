import { formatZAR, VAT_RATE } from "@/lib/currency";

export type InvoiceLine = { quantity: number | string; unit_price: number | string };
export type InvoiceTotals = { subtotal: number; vat: number; total: number };

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Subtotal + 15% VAT + total for a set of invoice lines (prices exclude VAT). */
export function invoiceTotals(lines: InvoiceLine[]): InvoiceTotals {
  const subtotal = lines.reduce(
    (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unit_price) || 0),
    0,
  );
  const sub = round2(subtotal);
  const vat = round2(sub * VAT_RATE);
  return { subtotal: sub, vat, total: round2(sub + vat) };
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
  out.push(`INVOICE ${input.number}${input.businessName ? ` — ${input.businessName}` : ""}`);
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
  out.push(`VAT (15%): ${formatZAR(input.totals.vat)}`);
  out.push(`TOTAL: ${formatZAR(input.totals.total)}`);
  out.push(`Status: ${STATUS_LABEL[input.status] ?? input.status}`);
  if (input.notes?.trim()) {
    out.push("");
    out.push(input.notes.trim());
  }
  return out.join("\n");
}
