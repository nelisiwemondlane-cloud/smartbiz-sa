import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { invoiceTotals } from "@/lib/invoice-math";

export type InvoiceStatus = "draft" | "sent" | "paid";

const STATUSES: InvoiceStatus[] = ["draft", "sent", "paid"];

/**
 * Move an invoice to draft / sent / paid.
 * Marking it paid records a matching sale so the Dashboard totals include it;
 * moving it away from paid removes that sale again, so nothing is counted twice.
 */
export const setInvoiceStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { invoiceId: string; status: InvoiceStatus; paidOn: string }) => {
    if (!input?.invoiceId) throw new Error("Invoice is missing an id");
    if (!STATUSES.includes(input.status)) throw new Error("Unknown invoice status");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.paidOn ?? "")) {
      throw new Error("Payment date must be yyyy-MM-dd");
    }
    return input;
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;

    const { data: invoice, error } = await supabase
      .from("invoices")
      .select("id, number, client_name, status, transaction_id, kind, discount")
      .eq("id", data.invoiceId)
      .maybeSingle();
    if (error) throw error;
    if (!invoice) throw new Error("Invoice not found");

    const now = new Date().toISOString();
    if (invoice.kind === "quote" && data.status === "paid") {
      throw new Error("Convert this quotation to an invoice before marking it paid");
    }

    if (data.status === "paid") {
      if (invoice.transaction_id) {
        const { error: upd } = await supabase
          .from("invoices")
          .update({ status: "paid", updated_at: now })
          .eq("id", invoice.id);
        if (upd) throw upd;
        return { status: "paid" as InvoiceStatus, saleAdded: false };
      }

      const { data: items, error: itemsError } = await supabase
        .from("invoice_items")
        .select("quantity, unit_price")
        .eq("invoice_id", invoice.id);
      if (itemsError) throw itemsError;

      const { total } = invoiceTotals(items ?? [], invoice.discount);
      if (total <= 0) throw new Error("Add at least one item before marking this invoice paid");

      const label = invoice.client_name ? `${invoice.number} — ${invoice.client_name}` : invoice.number;
      const { data: txn, error: txnError } = await supabase
        .from("transactions")
        .insert({
          kind: "sale",
          amount: total,
          category: "Sales Revenue",
          description: `Invoice ${label}`,
          occurred_on: data.paidOn,
        })
        .select("id")
        .single();
      if (txnError) throw txnError;

      const { error: upd } = await supabase
        .from("invoices")
        .update({ status: "paid", transaction_id: txn.id, updated_at: now })
        .eq("id", invoice.id);
      if (upd) throw upd;

      return { status: "paid" as InvoiceStatus, saleAdded: true };
    }

    if (invoice.transaction_id) {
      const { error: del } = await supabase
        .from("transactions")
        .delete()
        .eq("id", invoice.transaction_id);
      if (del) throw del;
    }

    const { error: upd } = await supabase
      .from("invoices")
      .update({ status: data.status, transaction_id: null, updated_at: now })
      .eq("id", invoice.id);
    if (upd) throw upd;

    return { status: data.status, saleAdded: false };
  });
