import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";

export const Route = createFileRoute("/_authenticated/invoices")({
  head: () => ({
    meta: [
      { title: "Invoices — SmartBiz SA" },
      { name: "description", content: "Create and send invoices in Rand." },
      { property: "og:title", content: "Invoices — SmartBiz SA" },
      { property: "og:description", content: "Create and send invoices in Rand." },
    ],
  }),
  component: Invoices,
});

function Invoices() {
  return (
    <div className="px-4 pt-8">
      <h1 className="font-display text-2xl font-bold">Invoices</h1>
      <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card p-10 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/25 text-accent-foreground">
          <FileText className="h-7 w-7" />
        </div>
        <p className="font-display font-semibold">Invoices are coming soon</p>
        <p className="mt-1 text-sm text-muted-foreground">You'll be able to create and share invoices in Rand here.</p>
      </div>
    </div>
  );
}
