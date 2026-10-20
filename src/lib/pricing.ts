import { VAT_RATE } from "@/lib/currency";

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export type PricePlan = {
  valid: boolean;
  message?: string;
  /** Recommended selling price excluding VAT. */
  sellingPrice: number;
  profitPerUnit: number;
  vatPerUnit: number;
  priceInclVat: number;
};

const EMPTY: PricePlan = {
  valid: false,
  sellingPrice: 0,
  profitPerUnit: 0,
  vatPerUnit: 0,
  priceInclVat: 0,
};

/**
 * Selling price from a desired profit margin.
 * Margin is profit as a share of the selling price, so
 * selling price = cost / (1 - margin). A 30% margin on R100 cost is R142,86.
 */
export function priceFromMargin(cost: number, marginPct: number): PricePlan {
  if (!Number.isFinite(cost) || cost <= 0) {
    return { ...EMPTY, message: "Enter a cost price above R0" };
  }
  if (!Number.isFinite(marginPct) || marginPct < 0 || marginPct >= 100) {
    return { ...EMPTY, message: "Profit margin must be between 0% and 99%" };
  }

  const sellingPrice = round2(cost / (1 - marginPct / 100));
  const vatPerUnit = round2(sellingPrice * VAT_RATE);

  return {
    valid: true,
    sellingPrice,
    profitPerUnit: round2(sellingPrice - cost),
    vatPerUnit,
    priceInclVat: round2(sellingPrice + vatPerUnit),
  };
}
