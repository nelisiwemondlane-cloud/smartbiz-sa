import { Link } from "@tanstack/react-router";
import { LayoutDashboard, ArrowLeftRight, Calculator, FileText } from "lucide-react";

const tabs = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transactions", label: "Sales & Exp.", icon: ArrowLeftRight },
  { to: "/calculator", label: "Calculator", icon: Calculator },
  { to: "/invoices", label: "Invoices", icon: FileText },
] as const;

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-3 pb-3">
      <ul className="grid grid-cols-4 rounded-2xl border border-border bg-card/95 p-1.5 shadow-nav backdrop-blur">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium text-muted-foreground transition-colors"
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
