import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { transactionsQuery } from "@/lib/transactions";
import { formatZAR } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/transactions")({
  head: () => ({
    meta: [
      { title: "Sales & Expenses — BizMind SA" },
      { name: "description", content: "Add and review every sale and expense, in Rand." },
      { property: "og:title", content: "Sales & Expenses — BizMind SA" },
      { property: "og:description", content: "Add and review every sale and expense, in Rand." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Transactions,
});

type Kind = "sale" | "expense";
const CATEGORIES: Record<Kind, string[]> = {
  sale: ["Sales Revenue", "Services", "Other"],
  expense: ["Stock", "Transport", "Wages", "Rent", "Airtime & Data", "Electricity", "Other"],
};

function toISO(d: Date) {
  return format(d, "yyyy-MM-dd");
}

function Transactions() {
  const { data = [], isLoading } = useQuery(transactionsQuery);
  const qc = useQueryClient();
  const [kind, setKind] = useState<Kind>("sale");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string>("Sales Revenue");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState<Date>(new Date());

  const [submitRef, setSubmitRef] = useState(() => crypto.randomUUID());
  const add = useMutation({
    mutationFn: async () => {
      const value = Number(amount.replace(/\s/g, "").replace(",", "."));
      if (!Number.isFinite(value) || value <= 0) throw new Error("Enter an amount above R0");
      const { error } = await supabase.from("transactions").insert({
        kind,
        amount: value,
        category,
        description: description.trim(),
        occurred_on: toISO(date),
        client_ref: submitRef,
      });
      // Same submission already saved (double tap / retry): treat as done, never save twice.
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: () => {
      toast.success(kind === "sale" ? "Sale added" : "Expense added");
      setSubmitRef(crypto.randomUUID());
      qc.invalidateQueries({ queryKey: ["transactions"] });
      setAmount("");
      setDescription("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("transactions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Entry deleted");
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function switchKind(k: Kind) {
    setKind(k);
    setCategory(CATEGORIES[k][0] ?? "Other");
  }

  return (
    <div className="px-4 pt-8 pb-6">
      <h1 className="font-display text-2xl font-bold">Sales & Expenses</h1>

      <form
        className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate();
        }}
      >
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1" role="radiogroup" aria-label="Type">
          {(["sale", "expense"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => switchKind(k)}
              className={cn(
                "rounded-lg py-2.5 text-sm font-semibold transition-colors",
                kind === k
                  ? k === "sale"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-expense text-expense-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              {k === "sale" ? "Sale" : "Expense"}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="amount">Amount (R)</Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-semibold text-muted-foreground">R</span>
            <Input
              id="amount"
              inputMode="decimal"
              placeholder="0.00"
              className="h-12 pl-8 text-lg"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="h-11" aria-label="Category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES[kind].map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="desc">Description</Label>
          <Input
            id="desc"
            placeholder={kind === "sale" ? "e.g. 10 x vetkoek" : "e.g. Stock from Makro"}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" className="h-11 w-full justify-start font-normal">
                <CalendarIcon /> {format(date, "d MMM yyyy")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={(d) => d && setDate(d)}
                initialFocus
                className="p-3 pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>

        <Button type="submit" size="lg" variant={kind === "sale" ? "default" : "expense"} className="w-full" disabled={add.isPending}>
          {add.isPending ? "Saving…" : kind === "sale" ? "Save Sale" : "Save Expense"}
        </Button>
      </form>

      <h2 className="mt-6 mb-3 font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Recent transactions
      </h2>
      <ul className="space-y-2">
        {isLoading && <li className="text-sm text-muted-foreground">Loading…</li>}
        {!isLoading && data.length === 0 && (
          <li className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Nothing here yet. Add your first entry above.
          </li>
        )}
        {data.map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{r.description || (r.kind === "sale" ? "Sale" : "Expense")}</p>
              <p className="text-xs text-muted-foreground">
                {r.category} ·{" "}
                {new Date(r.occurred_on).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}
              </p>
            </div>
            <p className={`font-display font-semibold ${r.kind === "sale" ? "text-success" : "text-expense"}`}>
              {r.kind === "sale" ? "+" : "−"}{formatZAR(Number(r.amount))}
            </p>
            <button
              aria-label="Delete"
              className="p-1.5 text-muted-foreground"
              disabled={del.isPending}
              onClick={() => {
                if (confirm("Delete this entry?")) del.mutate(r.id);
              }}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
