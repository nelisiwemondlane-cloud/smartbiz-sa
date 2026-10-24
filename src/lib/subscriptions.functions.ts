import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isPro, type Subscription } from "@/lib/plans";

export const getSubscription = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("subscriptions")
      .select("plan_type,status,current_period_end").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Your plan could not be checked. Your business records are still available.");
    const subscription = data as Subscription | null;
    return { subscription, pro: isPro(subscription) };
  });

export const prepareProInvoicePdf = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { text: string }) => {
    if (typeof input.text !== "string" || input.text.length > 50000) throw new Error("Invoice is too large to export.");
    return { text: input.text };
  })
  .handler(async ({ context, data }) => {
    const { data: subscription, error } = await context.supabase.from("subscriptions")
      .select("plan_type,status,current_period_end").eq("user_id", context.userId).maybeSingle();
    if (error || !isPro(subscription as Subscription | null)) throw new Error("An active Pro subscription is required for PDF downloads.");
    const { createInvoicePdf } = await import("@/lib/invoice-export");
    const blob = await createInvoicePdf(data.text);
    return { bytes: Array.from(new Uint8Array(await blob.arrayBuffer())) };
  });