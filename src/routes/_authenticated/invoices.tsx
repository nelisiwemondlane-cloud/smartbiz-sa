import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FilePlus2, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatZAR } from "@/lib/currency";
import { invoiceTotals, newShareToken, nextInvoiceNumber, todayISO } from "@/lib/invoice-math";
import { invoicesQuery } from "@/lib/invoices";
import { InvoiceStatusBadge } from "@/components/InvoiceStatus";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/invoices")({
  head: () => ({
    meta: [
      { title: "Invoices — SmartBiz SA" },
      {
        name: "description",
        content:
          "Create invoices in Rand with line items and 15% VAT, mark them paid, and send customers a link they can open on any phone.",
      },
      { property: "og:title", content: "Invoices — SmartBiz SA" },
      {
        property: "og:description",
        content: "Create and send invoices in Rand, with VAT calculated for you.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Invoices,
});

function Invoices() {
  const { data = [], isLoading } = useQuery(invoicesQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();

  const create = useMutation({
    mutationFn: async () => {
      const number = nextInvoiceNumber(data.map((i) => i.number));
      const { data: created, error } = await supabase
        .from("invoices")
        .insert({
          number,
          client_name: "",
          status: "draft",
          issued_on: todayISO(),
          share_token: newShareToken(),
        })
        .select("id")
        .single();
      if (error) throw error;
      return created.id as string;
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      navigate({ to: "/invoices/$id", params: { id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="px-4 pt-8 pb-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Invoices</h1>
          <p className="text-sm text-muted-foreground">
            Quote, send and track what's still owing you.
          </p>
        </div>
        <Link
          to="/business"
          aria-label="Business details"
          className="mt-1 flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground"
        >
          <Settings2 className="h-4 w-4" /> Details
        </Link>
      </div>

      <Button
        size="lg"
        className="mt-5 w-full"
        onClick={() => create.mutate()}
        disabled={create.isPending}
      >
        <FilePlus2 />
        {create.isPending ? "Opening…" : "New invoice"}
      </Button>

      <h2 className="mt-6 mb-3 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {isLoading ? "Loading…" : `${data.length} invoice${data.length === 1 ? "" : "s"}`}
      </h2>

      <ul className="space-y-2">
        {!isLoading && data.length === 0 && (
          <li className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No invoices yet. Tap <span className="font-semibold">New invoice</span> to make your
            first one.
          </li>
        )}

        {data.map((inv) => {
          const { total } = invoiceTotals(inv.invoice_items);
          return (
            <li key={inv.id}>
              <Link
                to="/invoices/$id"
                params={{ id: inv.id }}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-display font-semibold">{inv.number}</p>
                    <InvoiceStatusBadge status={inv.status} />
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {inv.client_name || "No client yet"} ·{" "}
                    {new Date(inv.issued_on).toLocaleDateString("en-ZA", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <p className="font-display text-lg font-bold">{formatZAR(total)}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
