import { cn } from "@/lib/utils";

const STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-accent/25 text-accent-foreground",
  paid: "bg-success/15 text-success",
};

export function InvoiceStatusBadge({ status, className }: { status: string; className?: string }) {
  const label = status === "draft" ? "Draft" : status === "sent" ? "Sent" : "Paid";
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        STYLES[status] ?? STYLES["draft"],
        className,
      )}
    >
      {label}
    </span>
  );
}
