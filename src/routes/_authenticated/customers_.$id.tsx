import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MessageCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { customersQuery, invoicesQuery } from "@/lib/invoices";
import { belongsTo, customerBalance, docTotal } from "@/lib/business";
import { isOverdue, todayISO } from "@/lib/invoice-math";
import { formatZAR } from "@/lib/currency";
import { invoiceWhatsAppUrl } from "@/lib/invoice-export";
import { InvoiceStatusBadge } from "@/components/InvoiceStatus";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/customers_/$id")({
  head: () => ({
    meta: [
      { title: "Customer — BizMind SA" },
      { name: "description", content: "Invoices, payments and balance owed for one customer." },
      { property: "og:title", content: "Customer — BizMind SA" },
      { property: "og:description", content: "See what this customer has paid and still owes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CustomerDetail,
});

function CustomerDetail() {
  const { id } = Route.useParams();
  const customers = useQuery(customersQuery);
  const { data: invoices = [] } = useQuery(invoicesQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const c = customers.data?.find((x) => x.id === id);

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("customers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Customer removed. Their invoices are kept.");
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      navigate({ to: "/customers", replace: true });
    },
    onError: () => toast.error("Couldn't remove the customer"),
  });

  if (customers.isPending) return <p className="px-4 pt-8 text-sm text-muted-foreground">Loading…</p>;
  if (!c) return <div className="px-4 pt-8"><h1 className="font-display text-2xl font-bold">Customer not found</h1><Link to="/customers" className="mt-3 inline-block font-semibold text-primary underline">Back to customers</Link></div>;

  const docs = invoices.filter((d) => belongsTo(d, c));
  const bal = customerBalance(invoices, c);
  const today = todayISO();

  return (
    <div className="px-4 pt-8 pb-6">
      <Button asChild variant="ghost" className="mb-2 -ml-2"><Link to="/customers"><ArrowLeft /> Customers</Link></Button>
      <h1 className="font-display text-2xl font-bold">{c.name}</h1>
      <p className="text-sm text-muted-foreground">{[c.phone, c.email].filter(Boolean).join(" · ") || "No contact details"}</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-card"><p className="text-xs text-muted-foreground">Paid</p><p className="font-display text-lg font-bold text-success">{formatZAR(bal.paid)}</p></div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-card"><p className="text-xs text-muted-foreground">Still owes</p><p className="font-display text-lg font-bold text-expense">{formatZAR(bal.owed)}</p></div>
      </div>

      {c.phone && (
        <Button size="lg" variant="whatsapp" className="mt-4 w-full" onClick={() => {
          try { window.open(invoiceWhatsAppUrl(c.phone, `Hi ${c.name}, `), "_blank", "noopener,noreferrer"); }
          catch (e) { toast.error(e instanceof Error ? e.message : "Check the phone number"); }
        }}><MessageCircle /> Message on WhatsApp</Button>
      )}

      <h2 className="mt-6 mb-2 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">History</h2>
      <ul className="space-y-2">
        {docs.length === 0 && <li className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No invoices or quotations for this customer yet.</li>}
        {docs.map((d) => (
          <li key={d.id}>
            <Link to="/invoices/$id" params={{ id: d.id }} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 shadow-card">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{d.number}</span>
                  {d.kind === "quote" ? <span className="text-[11px] font-semibold text-muted-foreground">Quote</span> : <InvoiceStatusBadge status={d.status} />}
                  {isOverdue(d, today) && <span className="text-[11px] font-semibold text-expense">Overdue</span>}
                </div>
                <p className="text-xs text-muted-foreground">{new Date(d.issued_on).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}</p>
              </div>
              <span className="font-display font-bold">{formatZAR(docTotal(d))}</span>
            </Link>
          </li>
        ))}
      </ul>

      <button type="button" className="mt-6 flex w-full items-center justify-center gap-1 text-sm font-semibold text-expense"
        onClick={() => { if (confirm(`Remove ${c.name}? Their invoices stay in your records.`)) remove.mutate(); }}>
        <Trash2 className="h-4 w-4" /> Remove customer
      </button>
    </div>
  );
}
