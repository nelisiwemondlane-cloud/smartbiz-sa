import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSubscription } from "@/lib/subscriptions";
import { ProAccess } from "@/components/ProAccess";
import { transactionsQuery } from "@/lib/transactions";
import { performanceReport } from "@/lib/reports";
import { formatZAR } from "@/lib/currency";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [
    { title: "Performance reports — SmartBiz SA" }, { name: "description", content: "Monthly financial performance, profit margin and expense reports for SmartBiz Pro." },
    { property: "og:title", content: "Performance reports — SmartBiz SA" }, { property: "og:description", content: "Monthly business performance in Rand." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: Reports,
});
function Reports() {
  const plan = useSubscription();
  return <main className="px-4 pt-8 pb-6"><Button asChild variant="ghost" className="mb-4"><Link to="/dashboard"><ArrowLeft /> Dashboard</Link></Button>
    <h1 className="font-display text-2xl font-bold">Performance reports</h1>
    {plan.pro ? <ReportContent /> : <ProAccess feature="Advanced reports & financial summaries" />}
  </main>;
}
function ReportContent() {
  const [month, setMonth] = useState(() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`; });
  const rows = useQuery(transactionsQuery);
  const report = performanceReport(rows.data ?? [], month);
  return <>
    <label htmlFor="report-month" className="mt-5 block text-sm font-medium">Reporting month</label>
    <Input id="report-month" type="month" value={month} onChange={e => setMonth(e.target.value)} className="mt-2" />
    {rows.isPending ? <p className="mt-4">Loading report…</p> : rows.isError ? <div role="alert" className="mt-4"><p>Report unavailable. Your records have not changed.</p><Button onClick={() => void rows.refetch()}>Try again</Button></div> : <>
      <dl className="mt-5 divide-y divide-border">{[["Sales", formatZAR(report.sales)], ["Expenses", formatZAR(report.expenses)], ["Net profit", formatZAR(report.profit)], ["Net profit margin", report.profitMargin === null ? "—" : `${report.profitMargin.toFixed(1)}%`], ["Transactions", String(report.transactions)]].map(([label, value]) => <div key={label} className="flex justify-between gap-3 py-3"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-semibold">{value}</dd></div>)}</dl>
      <h2 className="mt-6 font-display font-semibold">Expenses by category</h2>
      {report.expensesByCategory.length ? <ul className="mt-3 divide-y divide-border">{report.expensesByCategory.map(([category, value]) => <li key={category} className="flex justify-between gap-3 py-3 text-sm"><span>{category}</span><span className="font-semibold">{formatZAR(value)}</span></li>)}</ul> : <p className="mt-3 text-sm text-muted-foreground">No expenses for this month.</p>}
    </>}
  </>;
}