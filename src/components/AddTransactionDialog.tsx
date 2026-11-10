import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

type Kind = "sale" | "expense";

export function AddTransactionDialog({
  kind,
  open,
  onOpenChange,
}: {
  kind: Kind;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [submitRef, setSubmitRef] = useState(() => crypto.randomUUID());
  const mutation = useMutation({
    mutationFn: async () => {
      const value = Number(amount.replace(",", "."));
      if (!Number.isFinite(value) || value <= 0) throw new Error("Enter an amount above R0");
      const { error } = await supabase
        .from("transactions")
        .insert({ kind, amount: value, description: description.trim(), occurred_on: date, client_ref: submitRef });
      // Same submission already saved (double tap / retry): treat as done, never save twice.
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: () => {
      toast.success(kind === "sale" ? "Sale added" : "Expense added");
      setSubmitRef(crypto.randomUUID());
      qc.invalidateQueries({ queryKey: ["transactions"] });
      setAmount("");
      setDescription("");
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">
            {kind === "sale" ? "Add a sale" : "Add an expense"}
          </DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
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
                autoFocus
              />
            </div>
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
            <Label htmlFor="date">Date</Label>
            <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <Button
            type="submit"
            size="lg"
            variant={kind === "sale" ? "default" : "expense"}
            className="w-full"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
