import { describe, expect, it } from "vitest";
import { priceFromMargin } from "@/lib/pricing";

describe("priceFromMargin", () => {
  it("prices a 30% margin on a R100 cost so profit is 30% of the selling price", () => {
    const plan = priceFromMargin(100, 30);

    expect(plan.valid).toBe(true);
    expect(plan.sellingPrice).toBeCloseTo(142.86, 2);
    expect(plan.profitPerUnit).toBeCloseTo(42.86, 2);
    // VAT is 15% of the price excluding VAT.
    expect(plan.vatPerUnit).toBeCloseTo(21.43, 2);
    expect(plan.priceInclVat).toBeCloseTo(164.29, 2);
  });

  it("keeps profit equal to margin times selling price", () => {
    const plan = priceFromMargin(45.5, 25);

    expect(plan.profitPerUnit).toBeCloseTo(plan.sellingPrice * 0.25, 1);
  });

  it("refuses a margin of 100% or more, which has no finite price", () => {
    expect(priceFromMargin(100, 100).valid).toBe(false);
    expect(priceFromMargin(100, 100).message).toMatch(/between 0% and 99%/);
  });

  it("refuses a missing or zero cost price", () => {
    expect(priceFromMargin(0, 30).valid).toBe(false);
    expect(priceFromMargin(0, 30).message).toMatch(/cost price above R0/);
  });
});
