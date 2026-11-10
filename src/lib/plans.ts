export const PLAN_CONFIG = {
  free: { name: "BizMind Free", price: 0 },
  pro: { name: "BizMind Pro", monthlyPrice: 89, yearlyPrice: 900 },
  checkout: { monthly: "", yearly: "", management: "" },
} as const;

export type Subscription = {
  plan_type: "free" | "pro";
  status: "active" | "canceled" | "past_due";
  current_period_end: string | null;
};

export function isPro(subscription: Subscription | null | undefined, now = Date.now()): boolean {
  return subscription?.plan_type === "pro" && subscription.status === "active" &&
    subscription.current_period_end !== null && Date.parse(subscription.current_period_end) > now;
}

export function checkoutLink(interval: "monthly" | "yearly"): string | null {
  const value: string = PLAN_CONFIG.checkout[interval];
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch { return null; }
}

export const PLAN_FEATURES = [
  { name: "Sales & expense logging", free: true },
  { name: "Profit & pricing calculator", free: true },
  { name: "Text WhatsApp invoices", free: true },
  { name: "Customer list with balances owed", free: true },
  { name: "Business Health score", free: true },
  { name: "Existing business records", free: true },
  { name: "Full stock management", free: false },
  { name: "Low-stock alerts", free: false },
  { name: "PDF invoice downloads", free: false },
  { name: "Advanced reports & performance summaries", free: false },
  { name: "Daily, weekly & monthly reports with CSV/PDF export", free: false },
  { name: "Quotations that convert into invoices", free: false },
  { name: "Smart WhatsApp payment reminders", free: false },
  { name: "Business Health breakdown & tips", free: false },
];