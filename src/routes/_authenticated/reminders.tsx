import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { businessQuery, invoicesQuery, remindersQuery, type InvoiceRow } from "@/lib/invoices";
import { docTotal, invoicesOnly } from "@/lib/business";
import { isOverdue, todayISO } from "@/lib/invoice-math";
import { formatZAR } from "@/lib/currency";
import { invoiceWhatsAppUrl } from "@/lib/invoice-export";
import { reminderMessage } from "@/lib/reminders";
import { useSubscription } from "@/lib/subscriptions";
import { ProAccess } from "@/components/ProAccess";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/reminders")({
  head: () => ({
    meta: [
      { title: "Payment reminders — BizMind SA" },
      { name: "description", content: "Review polite WhatsApp reminders for unpaid invoices before you send them." },
      { property: "og:title", content: "Payment reminders — BizMind SA" },
      { property: "og:description", content: "See who owes you and send a friendly reminder." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Reminders,
});

function Reminders() {
  const plan = useSubscription();
  const invoices = useQuery(invoicesQuery);
  const today = todayISO();
  const unpaid = invoicesOnly(invoices.data ?? []).filter((d) => d.status === "sent")
    .sort((a, b) => Number(isOverdue(b, today)) - Number(isOverdue(a, today)) || (a.due_on ?? "9").localeCompare(b.due_on ?? "9"));

  return (
    <div className="px-4 pt-8 pb-6">
      <Button asChild variant="ghost" className="mb-2 -ml-2"><Link to="/dashboard"><ArrowLeft /> Dashboard</Link></Button>
      <h1 className="font-display text-2xl font-bold">Payment reminders</h1>
      <p className="text-sm text-muted-foreground">Nothing is sent automatically. Check each message, then tap Send to open WhatsApp.</p>
      {invoices.isPending ? <p className="mt-4 text-sm text-muted-foreground">Loading…</p>
        : invoices.isError ? <p role="alert" className="mt-4 text-sm">Invoices couldn't load. <button className="font-semibold text-primary underline" onClick={() => void invoices.refetch()}>Try again</button></p>
        : unpaid.length === 0 ? <p className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Nobody owes you right now. Invoices marked “Sent” but not paid will show here.</p>
        : !plan.pro ? <>
            <p className="mt-4 text-sm">{unpaid.length} unpaid invoice{unpaid.length === 1 ? "" : "s"} worth {formatZAR(unpaid.reduce((s, d) => s + docTotal(d), 0))}.</p>
            <ProAccess feature="Smart payment reminders" />
          </>
        : <ul className="mt-4 space-y-3">{unpaid.map((d) => <ReminderCard key={d.id} inv={d} today={today} />)}</ul>}
    </div>
  );
}

function ReminderCard({ inv, today }: { inv: InvoiceRow; today: string }) {
  const { data: business } = useQuery(businessQuery);
  const { data: history = [] } = useQuery(remindersQuery);
  const qc = useQueryClient();
  const overdue = isOverdue(inv, today);
  const total = docTotal(inv);
  const [text, setText] = useState(() => reminderMessage({ clientName: inv.client_name, number: inv.number, total, dueOn: inv.due_on, businessName: business?.trading_name, overdue }));
  const sent = history.filter((r) => r.invoice_id === inv.id);

  const log = useMutation({
    mutationFn: async (message: string) => {
      const { error } = await supabase.from("reminders").insert({ invoice_id: inv.id, message });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reminders"] }),
    onError: () => toast.error("WhatsApp opened, but the reminder couldn't be added to your history"),
  });

  function send() {
    let url: string;
    try { url = invoiceWhatsAppUrl(inv.client_contact, text); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Check the customer's phone number"); return; }
    window.open(url, "_blank", "noopener,noreferrer");
    log.mutate(text);
  }

  return (
    <li className="rounded-2xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <Link to="/invoices/$id" params={{ id: inv.id }} className="font-display font-semibold">{inv.number} · {inv.client_name || "No customer"}</Link>
          <p className="text-xs text-muted-foreground">{inv.due_on ? `Due ${new Date(inv.due_on).toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}` : "No due date"}{inv.client_contact ? "" : " · no phone saved"}</p>
        </div>
        <div className="text-right">
          <p className="font-display font-bold">{formatZAR(total)}</p>
          {overdue && <span className="text-[11px] font-semibold text-expense">Overdue</span>}
        </div>
      </div>
      <Textarea aria-label={`Reminder for ${inv.number}`} className="mt-3" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      <Button variant="whatsapp" className="mt-2 h-12 w-full" disabled={!inv.client_contact || !text.trim()} onClick={send}><MessageCircle /> Send on WhatsApp</Button>
      {sent.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Reminded {sent.length}× · last {new Date(sent[0]!.sent_at).toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}</p>}
    </li>
  );
}
