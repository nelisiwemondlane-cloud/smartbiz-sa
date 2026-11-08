# BizMind SA — Audit and Staged Upgrade Plan

## Audit: what already works (kept as is)
- Sign-in with email, password reset, each owner sees only their own records.
- Sales and expenses: add, categorise, date, delete. Dashboard totals, net profit, 6-month trend, recent activity.
- Pricing calculator with Save to Inventory. Inventory list, quantity edit, low-stock alerts (Pro).
- Invoices: line items, 15% VAT, Draft/Sent/Paid, a paid invoice adds a sale once (removed if un-paid), WhatsApp sharing, share link, PDF (Pro), business details.
- Free/Pro plans at R89/month (R900/year), Upgrade page, plan status in Settings, Help & Support screen, welcome popup.

## Gaps found
- No saved customers — names are typed per invoice, so there are no balances or histories per customer.
- No quotations, discounts or automatic invoice numbers checked for duplicates.
- Dashboard doesn't show outstanding invoices, customer count, notifications or next steps.
- Reports are monthly only; no weekly/daily views and no CSV/PDF summary download.
- No overdue detection or payment reminders.
- Risk: a double-tap on Save could record a sale twice.
- Payments: Paystack link still not connected (needs your checkout link) — unchanged in this plan.

## Stages (each tested before the next)
1. **Customers** — saved customer list with search, phone, WhatsApp button; invoices link to a customer; each customer shows invoices, amount paid and amount owed. Existing invoices are matched by name without changing them.
2. **Invoices + quotations** — automatic unique numbering (INV-0001 / QUO-0001), optional discount per invoice, due dates, overdue badge, and quotations that convert to an invoice in one tap.
3. **Smart dashboard + Business Health** — adds Outstanding invoices, This month's revenue, Customers, clearly separating cash received vs unpaid vs profit. A Health Score (0–100) from real records only: sales activity, profit margin, overdue payments, invoice payment speed, trend. Shows "Not enough data yet" when records are thin, with plain explanations and "next actions". Labelled as a guide, not a guarantee.
4. **Payment reminders** — list of overdue invoices, a polite pre-written message you can edit, opens WhatsApp only when you tap Send, and logs each reminder sent. Nothing is sent automatically.
5. **Reports** — daily / weekly / monthly views of sales, expenses, profit, outstanding, top customers; CSV and PDF download (Pro). Free keeps the basic dashboard.
6. **Reliability** — block double submissions on Save buttons; final phone-size check of every screen.

Pro will include: Health Score detail, reminders, quotations, advanced reports and exports, plus the current Pro features. Free keeps sales, expenses, customers, basic invoices and WhatsApp sharing. No payment settings change. No sample data is created. No "SARS-certified" claims.

## Technical details
- New tables: `customers`, `reminders`; additive columns on `invoices` (`customer_id`, `kind` invoice/quote, `discount`). All with own-row RLS and grants; Pro-gated writes via existing `has_active_pro()`.
- Numbering via a per-user sequence function to avoid duplicates.
- Health score and report maths in plain `src/lib/*.ts` modules with tests.
- Bottom nav stays 5 tabs; Customers, Reminders and Reports reached from Dashboard and Settings.
