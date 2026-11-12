import { Link } from "@tanstack/react-router";
import { LayoutDashboard, ArrowLeftRight, Calculator, Package, FileText } from "lucide-react";
import { BrandSymbol } from "@/components/BrandSymbol";

const tabs = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Sales", icon: ArrowLeftRight },
  { to: "/calculator", label: "Pricing", icon: Calculator },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/invoices", label: "Invoices", icon: FileText },
] as const;

export function BottomNav() {
  return (
    <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md bg-background/95 px-3 pb-3 pt-1 backdrop-blur">
      <BrandSymbol className="relative z-10 mx-auto mb-1 h-9 w-auto" />
      <ul className="grid grid-cols-5 rounded-2xl border border-border bg-card/95 p-1.5 shadow-nav backdrop-blur">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex flex-col items-center gap-1 rounded-xl px-0.5 py-2 text-[10px] font-medium text-muted-foreground transition-colors"
              activeProps={{ className: "bg-primary text-primary-foreground" }}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
