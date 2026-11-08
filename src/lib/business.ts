import { invoiceTotals, isOverdue, type InvoiceLine } from "@/lib/invoice-math";

export type DocLike = {
  kind?: string | null;
  status: string;
  due_on: string | null;
  issued_on: string;
  client_name: string;
  customer_id?: string | null;
  discount?: number | string | null;
  invoice_items: InvoiceLine[];
};

export function docTotal(inv: Pick<DocLike, "invoice_items" | "discount">): number {
  return invoiceTotals(inv.invoice_items ?? [], inv.discount ?? 0).total;
}

/** Real invoices only (quotations are never owed money). */
export function invoicesOnly<T extends DocLike>(docs: T[]): T[] {
  return docs.filter((d) => (d.kind ?? "invoice") === "invoice");
}

/** What customers still owe: sent (not draft) invoices that are not paid. */
export function outstandingSummary(docs: DocLike[], today: string) {
  let count = 0, amount = 0, overdueCount = 0, overdueAmount = 0;
  for (const d of invoicesOnly(docs)) {
    if (d.status !== "sent") continue;
    const t = docTotal(d);
    count++; amount += t;
    if (isOverdue(d, today)) { overdueCount++; overdueAmount += t; }
  }
  return { count, amount, overdueCount, overdueAmount };
}

/** Does this document belong to the customer? Linked id wins; unlinked docs match by name. */
export function belongsTo(doc: Pick<DocLike, "customer_id" | "client_name">, customer: { id: string; name: string }) {
  if (doc.customer_id) return doc.customer_id === customer.id;
  return doc.client_name.trim().toLowerCase() === customer.name.trim().toLowerCase() && customer.name.trim() !== "";
}

export function customerBalance(docs: DocLike[], customer: { id: string; name: string }) {
  let paid = 0, owed = 0, invoices = 0;
  for (const d of invoicesOnly(docs)) {
    if (!belongsTo(d, customer)) continue;
    invoices++;
    if (d.status === "paid") paid += docTotal(d);
    else if (d.status === "sent") owed += docTotal(d);
  }
  return { paid, owed, invoices };
}
