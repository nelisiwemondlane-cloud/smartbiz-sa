import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatZAR } from "@/lib/currency";
import { priceFromMargin } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSubscription } from "@/lib/subscriptions";
import { ProAccess } from "@/components/ProAccess";

export const Route = createFileRoute("/_authenticated/calculator")({
  head: () => ({
    meta: [
      { title: "Profit & Pricing Calculator — SmartBiz SA" },
      {
        name: "description",
        content:
          "Enter a cost price and your target profit margin to get a recommended selling price in Rand, then save the product to your stock list.",
      },
      { property: "og:title", content: "Profit & Pricing Calculator — SmartBiz SA" },
      {
        property: "og:description",
        content: "Work out your selling price from cost and profit margin, in Rand.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CalculatorPage,
});

function num(v: string) {
  return Number(String(v).replace(/\s/g, "").replace(",", ".")) || 0;
}

function toISO(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function CalculatorPage() {
  const subscription = useSubscription();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [margin, setMargin] = useState("30");
  const [qty, setQty] = useState("1");

  const plan = priceFromMargin(num(cost), num(margin));

  const save = useMutation({
    mutationFn: async () => {
      if (!subscription.pro) throw new Error("Pro is required to save stock items. Your pricing calculations remain free.");
      const product = name.trim();
      if (!product) throw new Error("Give the product a name");
      if (!plan.valid) throw new Error(plan.message ?? "Check the cost price and margin");
      const quantity = num(qty);
      if (quantity < 0) throw new Error("Quantity can't be negative");

      const { error } = await supabase.from("inventory_items").insert({
        product_name: product,
        quantity,
        cost_price: num(cost),
        selling_price: plan.sellingPrice,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Saved to Inventory", {
        description: "Open the Inventory tab to see your stock.",
      });
      qc.invalidateQueries({ queryKey: ["inventory"] });
      setName("");
      setQty("1");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="px-4 pt-8 pb-6">
      <h1 className="font-display text-2xl font-bold">Profit &amp; Pricing</h1>
      <p className="text-sm text-muted-foreground">
        Set a price from your cost and the profit you want to make.
      </p>

      <div className="mt-5 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="space-y-1.5">
          <Label htmlFor="product">Product name</Label>
          <Input
            id="product"
            placeholder="e.g. 2L cooking oil"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="cost">Cost price per item (R)</Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-semibold text-muted-foreground">
              R
            </span>
            <Input
              id="cost"
              inputMode="decimal"
              className="h-12 pl-8 text-lg"
              placeholder="0.00"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="margin">Desired profit margin (%)</Label>
          <div className="relative">
            <span className="absolute right-3 top-1/2 -translate-y-1/2 font-semibold text-muted-foreground">
              %
            </span>
            <Input
              id="margin"
              inputMode="decimal"
              className="h-12 pr-8 text-lg"
              placeholder="30"
              value={margin}
              onChange={(e) => setMargin(e.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Margin is profit as a share of the selling price — 30% margin means R30 profit on every
            R100 of sales.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="qty">Quantity in stock</Label>
          <Input
            id="qty"
            inputMode="numeric"
            className="h-12 text-lg"
            placeholder="1"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </div>
      </div>

      <dl className="mt-4 space-y-2 rounded-2xl bg-hero p-5 text-primary-foreground">
        <div className="flex items-center justify-between">
          <dt className="text-sm opacity-85">Recommended selling price (R)</dt>
          <dd className="font-display text-2xl font-extrabold">
            {plan.valid ? formatZAR(plan.sellingPrice) : "—"}
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-sm opacity-85">Expected profit per unit (R)</dt>
          <dd className="font-display text-xl font-bold">
            {plan.valid ? formatZAR(plan.profitPerUnit) : "—"}
          </dd>
        </div>
        <div className="border-t border-primary-foreground/20 pt-2 space-y-2">
          <div className="flex items-center justify-between">
            <dt className="text-sm opacity-85">VAT (15%) per unit</dt>
            <dd className="font-display font-semibold">
              {plan.valid ? formatZAR(plan.vatPerUnit) : "—"}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-sm opacity-85">Shelf price incl. VAT</dt>
            <dd className="font-display font-semibold">
              {plan.valid ? formatZAR(plan.priceInclVat) : "—"}
            </dd>
          </div>
        </div>
      </dl>

      {subscription.pro ? <Button
        size="lg"
        className="mt-4 w-full"
        onClick={() => save.mutate()}
        disabled={save.isPending || !plan.valid}
      >
        <PackageCheck />
        {save.isPending ? "Saving…" : "Save to Inventory"}
      </Button> : <ProAccess feature="Save to Inventory" />}
      {!plan.valid && (cost || margin) && (
        <p className="mt-2 text-center text-sm text-expense">{plan.message}</p>
      )}

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Saved products live in{" "}
        <Link to="/inventory" className="font-semibold text-primary underline">
          Inventory
        </Link>
        .
      </p>
    </div>
  );
}
