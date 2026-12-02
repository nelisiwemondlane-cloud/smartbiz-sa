import { expect, it } from "vitest";
import {
  addMarketingAsset,
  campaignMetrics,
  marketingAccessAllowed,
  marketingGenerationSchema,
  marketingStorageKey,
  readMarketingAssets,
  removeMarketingAsset,
  writeMarketingAssets,
  type MarketingAsset,
} from "@/lib/marketing";

const future = "2099-12-31T23:59:59.000Z";

it("keeps Marketing Assistant generation restricted to active, unexpired Pro subscriptions", () => {
  const now = Date.parse("2026-12-01T00:00:00.000Z");
  expect(marketingAccessAllowed(null, now)).toBe(false);
  expect(marketingAccessAllowed({ plan_type: "pro", status: "active", current_period_end: future }, now)).toBe(true);
  expect(marketingAccessAllowed({ plan_type: "pro", status: "canceled", current_period_end: future }, now)).toBe(false);
  expect(marketingAccessAllowed({ plan_type: "pro", status: "active", current_period_end: "2026-11-30T23:59:59.000Z" }, now)).toBe(false);
});

it("accepts the agreed social channels and South African writing languages", () => {
  const base = {
    format: "caption",
    productOrService: "Fresh vetkoek",
    objective: "Bring more customers to my stall",
    audience: "People near the Saturday market",
    offer: "",
    businessCategory: "Food stall",
    tone: "Friendly",
    language: "isiZulu",
  };
  expect(marketingGenerationSchema.parse({ ...base, platform: "WhatsApp" }).platform).toBe("WhatsApp");
  expect(marketingGenerationSchema.safeParse({ ...base, platform: "Pinterest" }).success).toBe(false);
  expect(marketingGenerationSchema.safeParse({ ...base, language: "Swahili" }).success).toBe(false);
});

it("keeps saved drafts scoped to the signed-in account on the current device", () => {
  const memory = new Map<string, string>();
  const storage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, value); },
  };
  const asset: MarketingAsset = {
    id: "asset-1", area: "content", title: "Market caption", body: "Fresh today.",
    platform: "Facebook", scheduledFor: null, createdAt: "2026-12-01T00:00:00.000Z", details: {},
  };
  writeMarketingAssets(storage, "account-1", [asset]);
  expect(readMarketingAssets(storage, "account-1")).toEqual([asset]);
  expect(readMarketingAssets(storage, "account-2")).toEqual([]);
  expect(marketingStorageKey("account-1")).not.toBe(marketingStorageKey("account-2"));
  expect(removeMarketingAsset(addMarketingAsset([], asset), asset.id)).toEqual([]);
});

it("calculates campaign indicators only from supplied campaign figures", () => {
  expect(campaignMetrics({ spend: 500, reach: 1000, clicks: 50, inquiries: 10, attributedSales: 1500 })).toEqual({
    costPerInquiry: 50,
    clickThroughRate: 5,
    returnOnAdSpend: 3,
  });
  expect(campaignMetrics({ spend: 0, reach: 0, clicks: 0, inquiries: 0, attributedSales: 0 })).toEqual({
    costPerInquiry: null,
    clickThroughRate: null,
    returnOnAdSpend: null,
  });
});