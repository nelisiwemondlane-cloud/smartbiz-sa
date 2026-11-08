import { daysBetween } from "@/lib/invoice-math";
import { invoicesOnly, outstandingSummary, type DocLike } from "@/lib/business";

export type HealthTxn = { kind: string; amount: number | string; occurred_on: string };
export type HealthFactor = { key: string; label: string; points: number; max: number; note: string; tip: string };
export type HealthResult =
  | { score: null; reason: string }
  | { score: number; label: string; factors: HealthFactor[]; recommendations: string[] };

export const MIN_RECORDS = 5;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

/**
 * A guide to business health from the owner's own records (last 90 days).
 * Five equal parts of 20 points. Returns no score when there isn't enough data.
 */
export function businessHealth(txns: HealthTxn[], docs: DocLike[], today: string): HealthResult {
  const within = (d: string, from: number, to: number) => {
    const age = daysBetween(d, today);
    return age >= from && age < to;
  };
  const recent = txns.filter((t) => within(t.occurred_on, 0, 90));
  if (recent.length < MIN_RECORDS) {
    return { score: null, reason: `Record at least ${MIN_RECORDS} sales or expenses in the last 90 days to see your score. You have ${recent.length}.` };
  }
  const sum = (rows: HealthTxn[], kind: string) => rows.filter((r) => r.kind === kind).reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const saleDays = new Set(txns.filter((t) => t.kind === "sale" && within(t.occurred_on, 0, 30)).map((t) => t.occurred_on)).size;
  const activity = Math.round(20 * clamp(saleDays / 12));

  const sales90 = sum(recent, "sale"), exp90 = sum(recent, "expense");
  const margin = sales90 > 0 ? (sales90 - exp90) / sales90 : -1;
  const marginPts = Math.round(20 * clamp(margin / 0.2));

  const last30 = sum(txns.filter((t) => within(t.occurred_on, 0, 30)), "sale");
  const prev30 = sum(txns.filter((t) => within(t.occurred_on, 30, 60)), "sale");
  const trendPts = prev30 > 0 ? Math.round(20 * clamp((last30 / prev30 - 0.5) / 0.5)) : last30 > 0 ? 15 : 0;

  const out = outstandingSummary(docs, today);
  const overduePts = Math.max(0, 20 - out.overdueCount * 5);

  const billed = invoicesOnly(docs).filter((d) => d.status !== "draft");
  const paidShare = billed.length ? billed.filter((d) => d.status === "paid").length / billed.length : null;
  const payPts = paidShare === null ? 10 : Math.round(20 * paidShare);

  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const factors: HealthFactor[] = [
    { key: "activity", label: "Sales activity", points: activity, max: 20, note: `Sales recorded on ${saleDays} of the last 30 days.`, tip: "Record every sale on the day it happens so your figures stay complete." },
    { key: "margin", label: "Profit margin", points: marginPts, max: 20, note: sales90 > 0 ? `Keeping ${pct(Math.max(margin, -9.99))} of sales as profit (last 90 days).` : "No sales recorded in the last 90 days.", tip: "Check your prices in the Pricing calculator and look for expenses you can cut." },
    { key: "trend", label: "Revenue trend", points: trendPts, max: 20, note: prev30 > 0 ? `Last 30 days' sales are ${pct(last30 / prev30)} of the 30 days before.` : "Not enough history to compare months yet.", tip: "Follow up with past customers or run a small special to lift sales." },
    { key: "overdue", label: "Overdue payments", points: overduePts, max: 20, note: out.overdueCount ? `${out.overdueCount} invoice${out.overdueCount === 1 ? " is" : "s are"} past due.` : "No overdue invoices.", tip: "Send a friendly WhatsApp reminder for overdue invoices." },
    { key: "paid", label: "Invoices paid", points: payPts, max: 20, note: paidShare === null ? "No invoices sent yet." : `${pct(paidShare)} of sent invoices are paid.`, tip: "Add a due date and your bank details to each invoice so customers pay faster." },
  ];
  const score = factors.reduce((s, f) => s + f.points, 0);
  const label = score >= 75 ? "Strong" : score >= 50 ? "Steady" : score >= 30 ? "Needs attention" : "At risk";
  const recommendations = [...factors].filter((f) => f.points < f.max * 0.75).sort((a, b) => a.points / a.max - b.points / b.max).slice(0, 3).map((f) => f.tip);
  return { score, label, factors, recommendations };
}
