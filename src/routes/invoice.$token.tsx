import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatZAR } from "@/lib/currency";
import { invoiceTotals } from "@/lib/invoice-math";
import { InvoiceStatusBadge } from "@/components/InvoiceStatus";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/invoice/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Invoice — BizMind SA" },
      {
        name: "description",
        content: "A copy of your invoice, with totals and VAT in South African Rand.",
      },
      { property: "og:title", content: "Invoice — BizMind SA" },
      {
        property: "og:description",
        content: "View this invoice and its total in Rand.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SharedInvoicePage,
});

type SharedBusiness = {
  trading_name: string;
  phone: string;
  email: string;
  address: string;
  vat_number: string;
};

type SharedInvoice = {
  number: string;
  kind?: "invoice" | "quote";
  discount?: number;
  status: string;
  issued_on: string;
  due_on: string | null;
  client_name: string;
  client_contact: string;
  notes: string;
  business: SharedBusiness | null;
  items: { description: string; quantity: number; unit_price: number }[];
};

function sharedInvoiceQuery(token: string) {
  return queryOptions({
    queryKey: ["shared-invoice", token],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_invoice_by_token", { p_token: token });
      if (error) throw error;
      return (data as unknown as SharedInvoice | null) ?? null;
    },
  });
}

function day(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
}

function SharedInvoicePage() {
  const { token } = Route.useParams();
  const { data: invoice, isLoading } = useQuery(sharedInvoiceQuery(token));
  const exportAccess = useQuery({ queryKey: ["invoice-export-access", token], queryFn: async () => {
    const { data, error } = await supabase.rpc("invoice_export_allowed", { p_token: token });
    if (error) throw error;
    return data === true;
  }, retry: 1, refetchInterval: 60000 });

  if (isLoading) {
    return (
      <div className="mx-auto min-h-screen max-w-md bg-background px-5 py-10">
        <p className="text-sm text-muted-foreground">Loading invoice…</p>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="mx-auto min-h-screen max-w-md bg-background px-5 py-10">
        <h1 className="font-display text-xl font-bold">This link doesn't work</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The invoice may have been deleted, or the link was copied only partly. Ask the sender for a
          new one.
        </p>
      </div>
    );
  }

  const totals = invoiceTotals(invoice.items, invoice.discount ?? 0);
  const business = invoice.business;

  return (
    <div className="mx-auto min-h-screen max-w-md bg-background px-4 py-8">
      <div className="print-sheet rounded-2xl border border-border bg-card p-5 shadow-card">
        <header className="border-b border-border pb-4">
          <p className="font-display text-lg font-bold">
            {business?.trading_name || "Invoice"}
          </p>
          {business && (
            <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
              {business.phone && <p>Tel: {business.phone}</p>}
              {business.email && <p>Email: {business.email}</p>}
              {business.address && <p>{business.address}</p>}
              {business.vat_number && <p>VAT vendor no: {business.vat_number}</p>}
            </div>
          )}
        </header>

        <div className="flex items-start justify-between gap-3 py-4">
          <div>
            <p className="font-display text-2xl font-extrabold">{invoice.kind === "quote" ? "QUOTATION" : "INVOICE"}</p>
            <p className="text-sm font-semibold text-muted-foreground">{invoice.number}</p>
          </div>
          {invoice.kind !== "quote" && <InvoiceStatusBadge status={invoice.status} />}
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted p-3 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Billed to</p>
            <p className="font-semibold">{invoice.client_name || "—"}</p>
            {invoice.client_contact && (
              <p className="text-xs text-muted-foreground">{invoice.client_contact}</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Issued</p>
            <p className="font-semibold">{day(invoice.issued_on)}</p>
            {invoice.due_on && (
              <p className="text-xs text-muted-foreground">Due {day(invoice.due_on)}</p>
            )}
          </div>
        </div>

        <table className="mt-5 w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="py-2 font-medium">Item</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Each</th>
              <th className="py-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((it, i) => (
              <tr key={i} className="border-b border-border/60">
                <td className="py-2 pr-2">{it.description || "Item"}</td>
                <td className="py-2 text-right tabular-nums">{Number(it.quantity) || 0}</td>
                <td className="py-2 text-right tabular-nums">{formatZAR(Number(it.unit_price) || 0)}</td>
                <td className="py-2 text-right font-semibold tabular-nums">
                  {formatZAR((Number(it.quantity) || 0) * (Number(it.unit_price) || 0))}
                </td>
              </tr>
            ))}
            {invoice.items.length === 0 && (
              <tr>
                <td colSpan={4} className="py-4 text-center text-muted-foreground">
                  No items on this invoice yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <dl className="mt-4 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="font-semibold tabular-nums">{formatZAR(totals.subtotal)}</dd>
          </div>
          {totals.discount > 0 && (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Discount</dt>
              <dd className="font-semibold tabular-nums">−{formatZAR(totals.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted-foreground">VAT (15%)</dt>
            <dd className="font-semibold tabular-nums">{formatZAR(totals.vat)}</dd>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
            <dt className="font-display font-semibold">{invoice.kind === "quote" ? "Quoted total" : "Total due"}</dt>
            <dd className="font-display text-2xl font-extrabold">{formatZAR(totals.total)}</dd>
          </div>
        </dl>

        {invoice.notes && (
          <p className="mt-4 whitespace-pre-line rounded-xl bg-muted p-3 text-sm text-muted-foreground">
            {invoice.notes}
          </p>
        )}
      </div>

      {exportAccess.data === true && !exportAccess.isError && <Button
        type="button"
        onClick={() => window.print()}
        className="no-print mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card py-3 text-sm font-semibold"
      >
        <Printer className="h-4 w-4" /> Print or save as PDF
      </Button>}

      <p className="no-print mt-4 text-center text-xs text-muted-foreground">
        Invoice from BizMind SA
      </p>
    </div>
  );
}
