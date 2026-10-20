import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { formatZAR, VAT_RATE } from "@/lib/currency";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/calculator")({
  head: () => ({
    meta: [
      { title: "Calculator — SmartBiz SA" },
      { name: "description", content: "Quick VAT (15%) and markup calculator in Rand." },
      { property: "og:title", content: "Calculator — SmartBiz SA" },
      { property: "og:description", content: "Quick VAT (15%) and markup calculator in Rand." },
    ],
  }),
  component: CalculatorPage,
});

function CalculatorPage() {
  const [cost, setCost] = useState("");
  const [markup, setMarkup] = useState("30");
  const c = Number(cost.replace(",", ".")) || 0;
  const m = Number(markup) || 0;
  const price = c * (1 + m / 100);
  const vat = price * VAT_RATE;

  return (
    <div className="px-4 pt-8">
      <h1 className="font-display text-2xl font-bold">Price Calculator</h1>
      <p className="text-sm text-muted-foreground">Work out your selling price incl. 15% VAT.</p>
      <div className="mt-5 space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="space-y-1.5">
          <Label htmlFor="cost">Cost price (R)</Label>
          <Input id="cost" inputMode="decimal" className="h-12 text-lg" placeholder="0.00" value={cost} onChange={(e) => setCost(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="markup">Markup (%)</Label>
          <Input id="markup" inputMode="decimal" className="h-12 text-lg" value={markup} onChange={(e) => setMarkup(e.target.value)} />
        </div>
      </div>
      <dl className="mt-4 space-y-2 rounded-2xl bg-hero p-5 text-primary-foreground">
        <Row label="Selling price (excl. VAT)" value={formatZAR(price)} />
        <Row label="VAT (15%)" value={formatZAR(vat)} />
        <Row label="Profit per item" value={formatZAR(price - c)} />
        <div className="border-t border-primary-foreground/20 pt-2">
          <Row label="Selling price (incl. VAT)" value={formatZAR(price + vat)} big />
        </div>
      </dl>
    </div>
  );
}

function Row({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-sm opacity-85">{label}</dt>
      <dd className={`font-display font-bold ${big ? "text-2xl" : ""}`}>{value}</dd>
    </div>
  );
}
