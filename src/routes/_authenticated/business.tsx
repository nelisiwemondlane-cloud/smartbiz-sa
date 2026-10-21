import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { businessQuery } from "@/lib/invoices";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/business")({
  head: () => ({
    meta: [
      { title: "Business details — SmartBiz SA" },
      {
        name: "description",
        content:
          "Save your trading name, contact details and VAT vendor number once — every invoice you send shows them.",
      },
      { property: "og:title", content: "Business details — SmartBiz SA" },
      {
        property: "og:description",
        content: "Your business details, printed on every invoice.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BusinessDetails,
});

const FIELDS = [
  { key: "trading_name", label: "Trading name", placeholder: "e.g. Thandi's Kitchen" },
  { key: "phone", label: "Phone", placeholder: "e.g. 082 123 4567" },
  { key: "email", label: "Email", placeholder: "e.g. hello@thandiskitchen.co.za" },
  { key: "vat_number", label: "VAT vendor number", placeholder: "e.g. 4123456789" },
] as const;

function BusinessDetails() {
  const qc = useQueryClient();
  const { data: saved, isLoading } = useQuery(businessQuery);
  const [form, setForm] = useState({
    trading_name: "",
    phone: "",
    email: "",
    address: "",
    vat_number: "",
  });

  useEffect(() => {
    if (saved) {
      setForm({
        trading_name: saved.trading_name ?? "",
        phone: saved.phone ?? "",
        email: saved.email ?? "",
        address: saved.address ?? "",
        vat_number: saved.vat_number ?? "",
      });
    }
  }, [saved]);

  const save = useMutation({
    mutationFn: async () => {
      const payload = { ...form, updated_at: new Date().toISOString() };
      if (saved) {
        const { error } = await supabase
          .from("business_profiles")
          .update(payload)
          .eq("user_id", saved.user_id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("business_profiles").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Business details saved");
      qc.invalidateQueries({ queryKey: ["business-profile"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="px-4 pt-8">
        <h1 className="font-display text-2xl font-bold">Business details</h1>
        <p className="mt-4 text-sm text-muted-foreground">Loading…</p>
      </div>
    );
  }

  return (
    <div className="px-4 pt-8 pb-6">
      <Link
        to="/invoices"
        className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to invoices
      </Link>

      <h1 className="font-display text-2xl font-bold">Business details</h1>
      <p className="text-sm text-muted-foreground">
        These appear at the top of every invoice you send.
      </p>

      <form
        className="mt-5 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        {FIELDS.map(({ key, label, placeholder }) => (
          <div key={key} className="space-y-1.5">
            <Label htmlFor={key}>{label}</Label>
            <Input
              id={key}
              placeholder={placeholder}
              value={form[key]}
              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            />
          </div>
        ))}

        <div className="space-y-1.5">
          <Label htmlFor="address">Address</Label>
          <Textarea
            id="address"
            rows={3}
            placeholder="Street, area, city"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          />
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
          <Save />
          {save.isPending ? "Saving…" : "Save details"}
        </Button>
      </form>
    </div>
  );
}
