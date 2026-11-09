import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  ArrowLeft,
  CalendarIcon,
  Copy,
  Download,
  MessageCircle,
  ExternalLink,
  Link2,
  Plus,
  Save,
  Trash2,
  UserPlus,
  ArrowRightLeft,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatZAR } from "@/lib/currency";
import { buildInvoiceText, invoiceTotals, shareUrl, todayISO } from "@/lib/invoice-math";
import { createInvoicePdf, deliverInvoicePdf, invoiceWhatsAppUrl } from "@/lib/invoice-export";
import { businessQuery, customersQuery, invoicesQuery, type InvoiceRow } from "@/lib/invoices";
import { isOverdue } from "@/lib/invoice-math";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { setInvoiceStatus, type InvoiceStatus } from "@/lib/invoices.functions";
import { authorizeInvoiceExport } from "@/lib/subscriptions.functions";
import { useSubscription } from "@/lib/subscriptions";
import { ProAccess } from "@/components/ProAccess";
import { InvoiceStatusBadge } from "@/components/InvoiceStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/invoices_/$id")({
  head: () => ({
    meta: [
      { title: "Invoice — BizMind SA" },
      {
        name: "description",
        content: "Fill in your client and line items, then send the invoice link.",
      },
      { property: "og:title", content: "Invoice — BizMind SA" },
      {
        property: "og:description",
        content: "Build an invoice in Rand with VAT calculated for you.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InvoiceDetail,
});

type Line = { key: string; description: string; quantity: string; unit_price: string };

function showNum(v: string | number) {
  const n = Number(v);
  return Number.isFinite(n) ? String(n) : String(v ?? "");
}

function toISO(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function InvoiceDetail() {
  const { id } = Route.useParams();
  const { data = [], isLoading } = useQuery(invoicesQuery);
  const invoice = data.find((i) => i.id === id);

  if (isLoading) {
    return (
      <div className="px-4 pt-8">
        <h1 className="font-display text-2xl font-bold">Invoice</h1>
        <p className="mt-4 text-sm text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="px-4 pt-8">
        <h1 className="font-display text-2xl font-bold">Invoice not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          It may have been deleted on another device.
        </p>
        <Link to="/invoices" className="mt-4 inline-block font-semibold text-primary underline">
          Back to invoices
        </Link>
      </div>
    );
  }

  return <InvoiceEditor key={invoice.id} invoice={invoice} />;
}

function InvoiceEditor({ invoice }: { invoice: InvoiceRow }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const changeStatus = useServerFn(setInvoiceStatus);
  const authorizePdf = useServerFn(authorizeInvoiceExport);
  const subscription = useSubscription();
  const { data: business } = useQuery(businessQuery);
  const { data: customers = [] } = useQuery(customersQuery);
  const isQuote = invoice.kind === "quote";
  const docWord = isQuote ? "quotation" : "invoice";
  const [customerId, setCustomerId] = useState<string | null>(invoice.customer_id ?? null);
  const [discount, setDiscount] = useState(Number(invoice.discount) ? String(Number(invoice.discount)) : "");

  const [clientName, setClientName] = useState(invoice.client_name ?? "");
  const [clientContact, setClientContact] = useState(invoice.client_contact ?? "");
  const [notes, setNotes] = useState(invoice.notes ?? "");
  const [issued, setIssued] = useState(new Date(invoice.issued_on));
  const [due, setDue] = useState<Date | null>(invoice.due_on ? new Date(invoice.due_on) : null);
  const [lines, setLines] = useState<Line[]>(() =>
    (invoice.invoice_items ?? []).map((it) => ({
      key: it.id,
      description: it.description ?? "",
      quantity: showNum(it.quantity),
      unit_price: showNum(it.unit_price),
    })),
  );

  const totals = invoiceTotals(lines, discount);
  const invoiceText = buildInvoiceText({
    number: invoice.number,
    kind: invoice.kind,
    status: invoice.status,
    issuedOn: toISO(issued),
    dueOn: due ? toISO(due) : null,
    clientName: clientName.trim(),
    businessName: business?.trading_name,
    businessPhone: business?.phone,
    vatNumber: business?.vat_number,
    notes,
    lines,
    totals,
  });
  const exportText = clientContact.trim()
    ? `${invoiceText}\nCustomer phone: ${clientContact.trim()}`
    : invoiceText;
  const [pdfRecord, setPdfRecord] = useState<{ text: string; blob: Blob } | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!subscription.pro) { setPdfRecord(null); return; }
    authorizePdf({ data: { text: exportText } }).then(() => createInvoicePdf(exportText)).then((blob) => {
      if (!cancelled) setPdfRecord({ text: exportText, blob });
    }).catch(() => { if (!cancelled) toast.error("Could not prepare the invoice PDF"); });
    return () => { cancelled = true; };
  }, [exportText, subscription.pro, authorizePdf]);
  const link = shareUrl(typeof window !== "undefined" ? window.location.origin : "", invoice.share_token);

  const dirty =
    clientName !== (invoice.client_name ?? "") ||
    clientContact !== (invoice.client_contact ?? "") ||
    notes !== (invoice.notes ?? "") ||
    toISO(issued) !== invoice.issued_on ||
    (due ? toISO(due) : null) !== invoice.due_on ||
    customerId !== (invoice.customer_id ?? null) ||
    (Number(discount) || 0) !== (Number(invoice.discount) || 0) ||
    lines.length !== (invoice.invoice_items ?? []).length;

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("invoices")
        .update({
          client_name: clientName.trim(),
          client_contact: clientContact.trim(),
          notes: notes.trim(),
          issued_on: toISO(issued),
          due_on: due ? toISO(due) : null,
          customer_id: customerId,
          discount: Math.max(0, Number(discount) || 0),
          updated_at: new Date().toISOString(),
        })
        .eq("id", invoice.id);
      if (error) throw error;

      const { error: delError } = await supabase
        .from("invoice_items")
        .delete()
        .eq("invoice_id", invoice.id);
      if (delError) throw delError;

      const rows = lines
        .filter((l) => l.description.trim() || Number(l.unit_price) > 0)
        .map((l, i) => ({
          invoice_id: invoice.id,
          description: l.description.trim(),
          quantity: Number(l.quantity) || 0,
          unit_price: Number(l.unit_price) || 0,
          position: i,
        }));

      if (rows.length) {
        const { error: insError } = await supabase.from("invoice_items").insert(rows);
        if (insError) throw insError;
      }
    },
    onSuccess: () => {
      toast.success(isQuote ? "Quotation saved" : "Invoice saved");
      qc.invalidateQueries({ queryKey: ["invoices"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const status = useMutation({
    mutationFn: async (next: InvoiceStatus) =>
      changeStatus({ data: { invoiceId: invoice.id, status: next, paidOn: todayISO() } }),
    onSuccess: (res) => {
      toast.success(
        res.status === "paid" && res.saleAdded
          ? "Marked paid — sale added to your Dashboard"
          : res.status === "paid"
            ? "Marked paid"
            : `Marked ${res.status}`,
      );
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addCustomer = useMutation({
    mutationFn: async () => {
      const { data: c, error } = await supabase
        .from("customers")
        .insert({ name: clientName.trim(), phone: clientContact.trim() })
        .select("id")
        .single();
      if (error) throw error;
      return c.id as string;
    },
    onSuccess: (id) => {
      setCustomerId(id);
      qc.invalidateQueries({ queryKey: ["customers"] });
      toast.success("Customer saved — remember to save this " + docWord);
    },
    onError: () => toast.error("Couldn't save the customer"),
  });

  const convert = useMutation({
    mutationFn: async () => {
      if (dirty) throw new Error("Save your changes first");
      const { error } = await supabase
        .from("invoices")
        .update({ kind: "invoice", status: "draft", issued_on: todayISO(), updated_at: new Date().toISOString() })
        .eq("id", invoice.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Quotation turned into an invoice");
      qc.invalidateQueries({ queryKey: ["invoices"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("invoices").delete().eq("id", invoice.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Invoice deleted");
      qc.invalidateQueries({ queryKey: ["invoices"] });
      navigate({ to: "/invoices", replace: true });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied`);
    } catch {
      toast.error("Your browser blocked copying — try the share link instead");
    }
  }

  return (
    <div className="px-4 pt-8 pb-6">
      <Link
        to="/invoices"
        className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to invoices
      </Link>

      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{isQuote ? "Quotation" : "Invoice"}</p>
          <h1 className="font-display text-2xl font-bold">{invoice.number}</h1>
          {invoice.source_quote_number && <p className="text-xs text-muted-foreground">From quotation {invoice.source_quote_number}</p>}
        </div>
        <div className="flex flex-col items-end gap-1">
          {!isQuote && <InvoiceStatusBadge status={invoice.status} />}
          {isOverdue(invoice, todayISO()) && <span className="rounded-full bg-expense/10 px-2 py-0.5 text-[11px] font-semibold text-expense">Overdue</span>}
        </div>
      </div>

      <div className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
        {customers.length > 0 && (
          <div className="space-y-1.5">
            <Label>Saved customer</Label>
            <Select
              value={customerId ?? "none"}
              onValueChange={(v) => {
                if (v === "none") { setCustomerId(null); return; }
                const c = customers.find((x) => x.id === v);
                if (!c) return;
                setCustomerId(c.id);
                setClientName(c.name);
                if (c.phone) setClientContact(c.phone);
              }}
            >
              <SelectTrigger className="h-11"><SelectValue placeholder="Choose a customer" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not linked</SelectItem>
                {customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="client">Customer name</Label>
          <Input
            id="client"
            placeholder="e.g. Thandi Mokoena"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="contact">Phone number</Label>
          <Input
            id="contact"
            type="tel"
            placeholder="e.g. 082 123 4567"
            value={clientContact}
            onChange={(e) => setClientContact(e.target.value)}
          />
        </div>
        {!customerId && clientName.trim() && (
          <Button type="button" variant="outline" className="w-full" disabled={addCustomer.isPending} onClick={() => addCustomer.mutate()}>
            <UserPlus /> {addCustomer.isPending ? "Saving…" : `Save ${clientName.trim()} as a customer`}
          </Button>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Issued</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button type="button" variant="outline" className="h-11 w-full justify-start font-normal">
                  <CalendarIcon /> {format(issued, "d MMM yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="pointer-events-auto w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={issued}
                  onSelect={(d) => d && setIssued(d)}
                  initialFocus
                  className="pointer-events-auto p-3"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-1.5">
            <Label>Due</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button type="button" variant="outline" className="h-11 w-full justify-start font-normal">
                  <CalendarIcon /> {due ? format(due, "d MMM yyyy") : "None"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="pointer-events-auto w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={due ?? undefined}
                  onSelect={(d) => setDue(d ?? null)}
                  initialFocus
                  className="pointer-events-auto p-3"
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      <h2 className="mt-6 mb-2 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Items
      </h2>

      <ul className="space-y-2">
        {lines.map((l, i) => (
          <li key={l.key} className="rounded-2xl border border-border bg-card p-3 shadow-card">
            <div className="flex items-center gap-2">
              <Input
                aria-label={`Item ${i + 1} name`}
                placeholder="What are you charging for?"
                value={l.description}
                onChange={(e) =>
                  setLines((ls) =>
                    ls.map((x) => (x.key === l.key ? { ...x, description: e.target.value } : x)),
                  )
                }
              />
              <button
                type="button"
                aria-label={`Remove item ${i + 1}`}
                className="p-1.5 text-muted-foreground"
                onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div className="space-y-1">
                <Label className="text-[11px]">Qty</Label>
                <Input
                  aria-label={`Item ${i + 1} quantity`}
                  inputMode="decimal"
                  className="h-10 w-16 text-center"
                  value={l.quantity}
                  onChange={(e) =>
                    setLines((ls) =>
                      ls.map((x) => (x.key === l.key ? { ...x, quantity: e.target.value } : x)),
                    )
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Price each (R)</Label>
                <Input
                  aria-label={`Item ${i + 1} price`}
                  inputMode="decimal"
                  className="h-10 w-28"
                  placeholder="0.00"
                  value={l.unit_price}
                  onChange={(e) =>
                    setLines((ls) =>
                      ls.map((x) => (x.key === l.key ? { ...x, unit_price: e.target.value } : x)),
                    )
                  }
                />
              </div>
              <span className="ml-auto font-display font-semibold">
                {formatZAR((Number(l.quantity) || 0) * (Number(l.unit_price) || 0))}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <Button
        type="button"
        variant="outline"
        className="mt-3 w-full"
        onClick={() =>
          setLines((ls) => [
            ...ls,
            { key: `new-${Date.now()}-${ls.length}`, description: "", quantity: "1", unit_price: "" },
          ])
        }
      >
        <Plus /> Add item
      </Button>

      <dl className="mt-4 space-y-2 rounded-2xl bg-hero p-5 text-primary-foreground">
        <div className="flex items-center justify-between">
          <dt className="text-sm opacity-85">Subtotal</dt>
          <dd className="font-display font-semibold">{formatZAR(totals.subtotal)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-sm opacity-85"><label htmlFor="discount">Discount (R)</label></dt>
          <dd>
            <Input id="discount" inputMode="decimal" placeholder="0.00" value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className="h-9 w-28 border-primary-foreground/30 bg-primary-foreground/10 text-right text-primary-foreground placeholder:text-primary-foreground/60" />
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-sm opacity-85">VAT (15%)</dt>
          <dd className="font-display font-semibold">{formatZAR(totals.vat)}</dd>
        </div>
        <div className="border-t border-primary-foreground/20 pt-2">
          <div className="flex items-center justify-between">
            <dt className="text-sm opacity-85">{isQuote ? "Quoted total" : "Total due"}</dt>
            <dd className="font-display text-2xl font-extrabold">{formatZAR(totals.total)}</dd>
          </div>
        </div>
      </dl>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea
          id="notes"
          rows={3}
          placeholder="e.g. Pay into Capitec, acc 123456789, ref INV-0001"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <Button
        size="lg"
        className="mt-4 w-full"
        onClick={() => save.mutate()}
        disabled={save.isPending}
      >
        <Save />
        {save.isPending ? "Saving…" : dirty ? "Save changes" : `Save ${docWord}`}
      </Button>

      <h2 className="mt-6 mb-2 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Status
      </h2>
      {isQuote && (
        <Button size="lg" variant="gold" className="mb-3 w-full" disabled={convert.isPending} onClick={() => convert.mutate()}>
          <ArrowRightLeft /> {convert.isPending ? "Converting…" : "Turn into invoice"}
        </Button>
      )}
      <div className={cn("grid gap-1 rounded-xl bg-muted p-1", isQuote ? "grid-cols-2" : "grid-cols-3")}>
        {(isQuote ? (["draft", "sent"] as const) : (["draft", "sent", "paid"] as const)).map((s) => (
          <button
            key={s}
            type="button"
            disabled={status.isPending}
            onClick={() => status.mutate(s)}
            className={cn(
              "rounded-lg py-2.5 text-sm font-semibold capitalize transition-colors",
              invoice.status === s
                ? s === "paid"
                  ? "bg-success text-primary-foreground shadow-sm"
                  : "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground",
            )}
          >
            {s}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {isQuote
          ? "A quotation is not counted as money owed. Turn it into an invoice when the customer accepts."
          : "Marking an invoice paid adds a matching sale to your Dashboard. Unmarking it removes that sale again."}
      </p>

      <h2 className="mt-6 mb-2 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Send to client
      </h2>
      <div className="mb-2 space-y-2">
        <Button size="lg" className="w-full" onClick={() => {
          try {
            window.open(invoiceWhatsAppUrl(clientContact, exportText), "_blank", "noopener,noreferrer");
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Check the customer phone number");
          }
        }}>
          <MessageCircle /> Share to WhatsApp
        </Button>
        {subscription.pro ? <Button size="lg" variant="gold" className="w-full"
          disabled={!pdfRecord || pdfRecord.text !== exportText}
          onClick={() => {
            if (!subscription.pro || !pdfRecord || pdfRecord.text !== exportText) return;
            const filename = `${invoice.number.replace(/[^a-zA-Z0-9_-]/g, "-")}.pdf`;
            void deliverInvoicePdf(pdfRecord.blob, filename).catch(() => toast.error("Could not download the PDF"));
          }}>
          <Download /> Download PDF
        </Button> : <ProAccess feature="PDF invoice downloads" />}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          onClick={() =>
            copy(
              exportText,
              "Invoice text",
            )
          }
        >
          <Copy /> Copy text
        </Button>
        <Button variant="outline" onClick={() => copy(link, "Share link")}>
          <Link2 /> Copy link
        </Button>
      </div>
      <a href={link} target="_blank" rel="noreferrer" className="mt-2 block">
        <Button variant="outline" className="w-full">
          <ExternalLink /> Open shareable view
        </Button>
      </a>

      <button
        type="button"
        className="mt-6 w-full text-center text-sm font-semibold text-expense"
        onClick={() => {
          if (confirm(`Delete ${invoice.number}? This cannot be undone.`)) remove.mutate();
        }}
      >
        Delete this {docWord}
      </button>
    </div>
  );
}
