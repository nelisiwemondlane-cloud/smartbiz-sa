import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, MessageCircle, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { customersQuery, invoicesQuery } from "@/lib/invoices";
import { customerBalance } from "@/lib/business";
import { formatZAR } from "@/lib/currency";
import { invoiceWhatsAppUrl } from "@/lib/invoice-export";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/customers")({
  head: () => ({
    meta: [
      { title: "Customers — BizMind SA" },
      { name: "description", content: "Your customers, what they've paid and what they still owe, in Rand." },
      { property: "og:title", content: "Customers — BizMind SA" },
      { property: "og:description", content: "Find a customer, see who owes you and message them on WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Customers,
});

function Customers() {
  const customers = useQuery(customersQuery);
  const { data: invoices = [] } = useQuery(invoicesQuery);
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [owingOnly, setOwingOnly] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const add = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Enter the customer's name");
      const { error } = await supabase.from("customers").insert({ name: name.trim(), phone: phone.trim(), email: email.trim() });
      if (error) throw new Error("Couldn't save the customer. Try again.");
    },
    onSuccess: () => {
      toast.success("Customer saved");
      setName(""); setPhone(""); setEmail(""); setAdding(false);
      qc.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const q = search.trim().toLowerCase();
  const rows = (customers.data ?? [])
    .map((c) => ({ ...c, ...customerBalance(invoices, c) }))
    .filter((c) => (!q || c.name.toLowerCase().includes(q) || c.phone.includes(q)) && (!owingOnly || c.owed > 0));
  const totalOwed = rows.reduce((s, c) => s + c.owed, 0);

  return (
    <div className="px-4 pt-8 pb-6">
      <Button asChild variant="ghost" className="mb-2 -ml-2"><Link to="/dashboard"><ArrowLeft /> Dashboard</Link></Button>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Customers</h1>
          <p className="text-sm text-muted-foreground">Who you sell to, and who still owes you.</p>
        </div>
        <Button size="sm" onClick={() => setAdding((a) => !a)}><UserPlus /> Add</Button>
      </div>

      {adding && (
        <form className="mt-4 space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card" onSubmit={(e) => { e.preventDefault(); if (!add.isPending) add.mutate(); }}>
          <div className="space-y-1.5"><Label htmlFor="c-name">Name</Label><Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Thandi Mokoena" /></div>
          <div className="space-y-1.5"><Label htmlFor="c-phone">Phone (WhatsApp)</Label><Input id="c-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 082 123 4567" /></div>
          <div className="space-y-1.5"><Label htmlFor="c-email">Email (optional)</Label><Input id="c-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <Button type="submit" className="w-full" disabled={add.isPending}>{add.isPending ? "Saving…" : "Save customer"}</Button>
        </form>
      )}

      <div className="relative mt-5">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search customers" placeholder="Search by name or phone" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <button type="button" onClick={() => setOwingOnly((o) => !o)}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${owingOnly ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground"}`}>
          Owes me money
        </button>
        {totalOwed > 0 && <p className="text-sm">Owed: <span className="font-semibold text-expense">{formatZAR(totalOwed)}</span></p>}
      </div>

      {customers.isError && (
        <div role="alert" className="mt-3 rounded-xl border border-expense/40 bg-card p-3 text-sm">
          Customers couldn't load. <button className="font-semibold text-primary underline" onClick={() => void customers.refetch()}>Try again</button>
        </div>
      )}

      <ul className="mt-4 space-y-2">
        {customers.isPending && <li className="text-sm text-muted-foreground">Loading…</li>}
        {!customers.isPending && rows.length === 0 && (
          <li className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {(customers.data ?? []).length === 0 ? "No customers yet. Tap Add, or save one from an invoice." : "No customers match."}
          </li>
        )}
        {rows.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
            <Link to="/customers/$id" params={{ id: c.id }} className="min-w-0 flex-1">
              <p className="truncate font-display font-semibold">{c.name}</p>
              <p className="truncate text-xs text-muted-foreground">{c.phone || "No phone"} · {c.invoices} invoice{c.invoices === 1 ? "" : "s"}</p>
              {c.owed > 0 && <p className="text-xs font-semibold text-expense">Owes {formatZAR(c.owed)}</p>}
            </Link>
            {c.phone && (
              <Button size="icon" variant="whatsapp" aria-label={`WhatsApp ${c.name}`} onClick={() => {
                try { window.open(invoiceWhatsAppUrl(c.phone, `Hi ${c.name}, `), "_blank", "noopener,noreferrer"); }
                catch (e) { toast.error(e instanceof Error ? e.message : "Check the phone number"); }
              }}><MessageCircle /></Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
