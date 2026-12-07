import { z } from "zod";
import { isPro, type Subscription } from "@/lib/plans";

export const MARKETING_PLATFORMS = ["Facebook", "Instagram", "WhatsApp", "TikTok", "LinkedIn"] as const;
export const MARKETING_LANGUAGES = ["English", "Afrikaans", "isiZulu", "isiXhosa", "Sesotho"] as const;
export const MARKETING_TONES = ["Friendly", "Confident", "Playful", "Professional", "Premium"] as const;
export const MARKETING_FORMATS = [
  "caption",
  "promotional message",
  "product description",
  "ad headlines",
  "short video script",
  "call to action",
] as const;

export type MarketingPlatform = (typeof MARKETING_PLATFORMS)[number];
export type MarketingLanguage = (typeof MARKETING_LANGUAGES)[number];
export type MarketingTone = (typeof MARKETING_TONES)[number];
export type MarketingFormat = (typeof MARKETING_FORMATS)[number];
export type MarketingArea = "content" | "calendar" | "strategy" | "campaign";

export const marketingGenerationSchema = z.object({
  platform: z.enum(MARKETING_PLATFORMS),
  format: z.enum(MARKETING_FORMATS),
  productOrService: z.string().trim().min(2).max(160),
  objective: z.string().trim().min(3).max(240),
  audience: z.string().trim().min(2).max(180),
  offer: z.string().trim().max(180),
  businessCategory: z.string().trim().max(100),
  tone: z.enum(MARKETING_TONES),
  language: z.enum(MARKETING_LANGUAGES),
});

export type MarketingGenerationInput = z.infer<typeof marketingGenerationSchema>;

export type MarketingAsset = {
  id: string;
  area: MarketingArea;
  title: string;
  body: string;
  platform: string;
  scheduledFor: string | null;
  createdAt: string;
  details: Record<string, string | number | boolean | null>;
};

export function marketingStorageKey(userId: string): string {
  return `bizmind-marketing-v1:${encodeURIComponent(userId)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMarketingAsset(value: unknown): value is MarketingAsset {
  if (!isRecord(value)) return false;
  const areas: readonly string[] = ["content", "calendar", "strategy", "campaign"];
  return typeof value["id"] === "string" && areas.includes(String(value["area"])) &&
    typeof value["title"] === "string" && typeof value["body"] === "string" &&
    typeof value["platform"] === "string" &&
    (value["scheduledFor"] === null || typeof value["scheduledFor"] === "string") &&
    typeof value["createdAt"] === "string" && isRecord(value["details"]);
}

export function readMarketingAssets(storage: Pick<Storage, "getItem">, userId: string): MarketingAsset[] {
  if (!userId) return [];
  try {
    const raw = storage.getItem(marketingStorageKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isMarketingAsset) : [];
  } catch {
    return [];
  }
}

export function writeMarketingAssets(
  storage: Pick<Storage, "setItem">,
  userId: string,
  assets: MarketingAsset[],
): void {
  if (!userId) throw new Error("A signed-in account is required to save marketing records.");
  storage.setItem(marketingStorageKey(userId), JSON.stringify(assets));
}

export function addMarketingAsset(assets: MarketingAsset[], asset: MarketingAsset): MarketingAsset[] {
  return [asset, ...assets.filter((item) => item.id !== asset.id)];
}

export function removeMarketingAsset(assets: MarketingAsset[], id: string): MarketingAsset[] {
  return assets.filter((asset) => asset.id !== id);
}

export function marketingAccessAllowed(subscription: Subscription | null | undefined, now = Date.now()): boolean {
  return isPro(subscription, now);
}

export function campaignMetrics(details: Record<string, string | number | boolean | null>) {
  const numberValue = (key: string) => {
    const value = Number(details[key]);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  };
  const spend = numberValue("spend");
  const reach = numberValue("reach");
  const clicks = numberValue("clicks");
  const inquiries = numberValue("inquiries");
  const attributedSales = numberValue("attributedSales");
  return {
    costPerInquiry: inquiries > 0 ? spend / inquiries : null,
    clickThroughRate: reach > 0 ? (clicks / reach) * 100 : null,
    returnOnAdSpend: spend > 0 ? attributedSales / spend : null,
  };
}