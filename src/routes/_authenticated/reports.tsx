import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSubscription } from "@/lib/subscriptions";
import { ProAccess } from "@/components/ProAccess";
import { transactionsQuery } from "@/lib/transactions";
import { periodRange, rangeReport, reportCsv, type Period } from "@/lib/reports";
import { invoicesQuery } from "@/lib/invoices";
import { docTotal, invoicesOnly, outstandingSummary } from "@/lib/business";
import { todayISO } from "@/lib/invoice-math";
import { createInvoicePdf, deliverInvoicePdf } from "@/lib/invoice-export";
import { formatZAR } from "@/lib/currency";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [
    { title: "Performance reports — BizMind SA" }, { name: "description", content: "Daily, weekly and monthly sales, expenses, profit and money owed, with CSV and PDF downloads." },
    { property: "og:title", content: "Performance reports — BizMind SA" }, { property: "og:description", content: "Monthly business performance in Rand." },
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
  const [period, setPeriod] = useState<Period>("month");
  const [date, setDate] = useState(() => todayISO());
  const rows = useQuery(transactionsQuery);
  const invoices = useQuery(invoicesQuery);
  const { from, to } = periodRange(period, date || todayISO());
  const report = rangeReport(rows.data ?? [], from, to);
  const out = outstandingSummary(invoices.data ?? [], todayISO());
  const byCustomer = new Map<string, number>();
  for (const d of invoicesOnly(invoices.data ?? [])) {
    if (d.status !== "paid" || d.issued_on < from || d.issued_on > to || !d.client_name) continue;
    byCustomer.set(d.client_name, (byCustomer.get(d.client_name) ?? 0) + docTotal(d));
  }
  const topCustomers = [...byCustomer].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const label = from === to ? from : `${from} to ${to}`;
  const summaryText = [
    `BizMind SA business summary`, `Period: ${label}`, "",
    `Sales received: ${formatZAR(report.sales)}`, `Expenses: ${formatZAR(report.expenses)}`, `Estimated profit: ${formatZAR(report.profit)}`,
    `Profit margin: ${report.profitMargin === null ? "-" : `${report.profitMargin.toFixed(1)}%`}`, `Transactions: ${report.transactions}`, "",
    `Unpaid invoices (today): ${out.count} worth ${formatZAR(out.amount)}`, `Overdue: ${out.overdueCount} worth ${formatZAR(out.overdueAmount)}`, "",
    "Expenses by category:", ...report.expensesByCategory.map(([c, v]) => `  ${c}: ${formatZAR(v)}`), "",
    "Figures come from your own BizMind records. This is not a tax document.",
  ].join("\n");
  const [pdf, setPdf] = useState<{ text: string; blob: Blob } | null>(null);
  useEffect(() => {
    let off = false;
    createInvoicePdf(summaryText).then((blob) => { if (!off) setPdf({ text: summaryText, blob }); }).catch(() => {});
    return () => { off = true; };
  }, [summaryText]);

  return <>
    <div className="mt-5 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
      {(["day", "week", "month"] as const).map((p) => <button key={p} type="button" onClick={() => setPeriod(p)} className={`rounded-lg py-2 text-sm font-semibold capitalize ${period === p ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{p === "day" ? "Daily" : p === "week" ? "Weekly" : "Monthly"}</button>)}
    </div>
    <label htmlFor="report-date" className="mt-4 block text-sm font-medium">Show the {period} that includes</label>
    <Input id="report-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-2" />
    <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    {rows.isPending ? <p className="mt-4">Loading report…</p> : rows.isError ? <div role="alert" className="mt-4"><p>Report unavailable. Your records have not changed.</p><Button onClick={() => void rows.refetch()}>Try again</Button></div> : <>
      <dl className="mt-5 divide-y divide-border">{[["Sales received", formatZAR(report.sales)], ["Expenses", formatZAR(report.expenses)], ["Estimated profit", formatZAR(report.profit)], ["Profit margin", report.profitMargin === null ? "—" : `${report.profitMargin.toFixed(1)}%`], ["Transactions", String(report.transactions)], ["Unpaid invoices (today)", `${formatZAR(out.amount)} · ${out.count}`], ["Overdue (today)", `${formatZAR(out.overdueAmount)} · ${out.overdueCount}`]].map(([l, v]) => <div key={l} className="flex justify-between gap-3 py-3"><dt className="text-sm text-muted-foreground">{l}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => downloadBlob(new Blob([reportCsv(report, from, to)], { type: "text/csv;charset=utf-8" }), `bizmind-${period}-${from}.csv`)}><FileSpreadsheet /> CSV</Button>
        <Button variant="outline" disabled={!pdf || pdf.text !== summaryText} onClick={() => { if (pdf) void deliverInvoicePdf(pdf.blob, `bizmind-${period}-${from}.pdf`); }}><Download /> PDF</Button>
      </div>
      <h2 className="mt-6 font-display font-semibold">Expenses by category</h2>
      {report.expensesByCategory.length ? <ul className="mt-3 divide-y divide-border">{report.expensesByCategory.map(([category, value]) => <li key={category} className="flex justify-between gap-3 py-3 text-sm"><span>{category}</span><span className="font-semibold">{formatZAR(value)}</span></li>)}</ul> : <p className="mt-3 text-sm text-muted-foreground">No expenses in this period.</p>}
      <h2 className="mt-6 font-display font-semibold">Top paying customers</h2>
      {topCustomers.length ? <ul className="mt-3 divide-y divide-border">{topCustomers.map(([n, v]) => <li key={n} className="flex justify-between gap-3 py-3 text-sm"><span>{n}</span><span className="font-semibold">{formatZAR(v)}</span></li>)}</ul> : <p className="mt-3 text-sm text-muted-foreground">No paid invoices in this period.</p>}
      <p className="mt-6 text-xs text-muted-foreground">Based only on your BizMind records. Not a tax document or SARS submission.</p>
    </>}
  </>;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
