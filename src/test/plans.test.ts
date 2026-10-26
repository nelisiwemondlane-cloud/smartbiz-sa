import { describe, expect, it } from "vitest";
import { isPro, PLAN_CONFIG, checkoutLink } from "@/lib/plans";

describe("subscription rules", () => {
  const now = Date.parse("2026-10-24T00:00:00Z");
  it("Free costs R0", () => expect(PLAN_CONFIG.free.price).toBe(0));
  it("Pro costs R89 per month", () => expect(PLAN_CONFIG.pro.monthlyPrice).toBe(89));
  it("Pro costs R900 per year", () => expect(PLAN_CONFIG.pro.yearlyPrice).toBe(900));
  it("missing subscriptions are Free", () => expect(isPro(null, now)).toBe(false));
  it("Free cannot access Pro even when active", () => expect(isPro({ plan_type: "free", status: "active", current_period_end: "2027-01-01" }, now)).toBe(false));
  it("active unexpired Pro can access paid features", () => expect(isPro({ plan_type: "pro", status: "active", current_period_end: "2027-01-01" }, now)).toBe(true));
  it("expired Pro loses paid access", () => expect(isPro({ plan_type: "pro", status: "active", current_period_end: "2026-10-24T00:00:00Z" }, now)).toBe(false));
  it("canceled Pro loses paid access", () => expect(isPro({ plan_type: "pro", status: "canceled", current_period_end: "2027-01-01" }, now)).toBe(false));
  it("past due Pro loses paid access", () => expect(isPro({ plan_type: "pro", status: "past_due", current_period_end: "2027-01-01" }, now)).toBe(false));
  it("Pro without a renewal date fails closed", () => expect(isPro({ plan_type: "pro", status: "active", current_period_end: null }, now)).toBe(false));
  it("unconfigured checkout never redirects to a fake payment page", () => expect(checkoutLink("monthly")).toBe(null));
});