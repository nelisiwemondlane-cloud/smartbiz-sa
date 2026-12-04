import { GatewayError, PaymentRequiredError, PermissionDeniedError, RequestRejectedError, streamResponse } from "@lovable.dev/ai-gateway";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { marketingAccessAllowed, marketingGenerationSchema } from "@/lib/marketing";
import type { Subscription } from "@/lib/plans";

export const generateMarketingCopy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => marketingGenerationSchema.parse(input))
  .handler(async ({ context, data }) => {
    const { data: subscription, error: subscriptionError } = await context.supabase
      .from("subscriptions")
      .select("plan_type,status,current_period_end")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (subscriptionError) throw new Error("Your Pro access could not be checked. Please try again.");
    if (!marketingAccessAllowed(subscription as Subscription | null)) {
      throw new Error("An active BizMind Pro subscription is required to generate marketing content.");
    }

    const [{ data: business, error: businessError }, { data: products, error: productsError }] = await Promise.all([
      context.supabase.from("business_profiles").select("trading_name").maybeSingle(),
      context.supabase.from("inventory_items").select("product_name").order("created_at", { ascending: false }).limit(12),
    ]);
    if (businessError || productsError) throw new Error("Your saved business details could not be loaded. Please try again.");

    const productNames = (products ?? []).map((product) => product.product_name).filter(Boolean);
    const businessName = business?.trading_name?.trim() || "Not provided";
    const input = [
      "Create useful, specific marketing copy for a small business in South Africa.",
      `Platform: ${data.platform}`,
      `Output type: ${data.format}`,
      `Business name from the owner's saved profile: ${businessName}`,
      `Business type supplied for this request: ${data.businessCategory || "Not provided"}`,
      `Product or service: ${data.productOrService}`,
      `Inventory product names from this account, if relevant: ${productNames.length ? productNames.join(", ") : "None saved"}`,
      `Marketing objective: ${data.objective}`,
      `Target audience: ${data.audience}`,
      `Promotion or offer supplied by the owner: ${data.offer || "No offer supplied"}`,
      `Tone: ${data.tone}`,
      `Write in: ${data.language}`,
      "Use only facts and prices supplied above. Do not invent discounts, prices, scarcity, testimonials, guarantees, or claims about business results.",
      "Keep the wording natural for the selected platform and audience in South Africa. Do not claim that the content was published.",
      "Return polished, ready-to-edit copy with short labels where useful. Do not add a long explanation.",
    ].join("\n");

    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions: "You are BizMind SA's careful marketing writing assistant. Follow the user's language and platform, avoid fabricated business facts, and create practical copy for South African small businesses.",
        input,
        max_output_tokens: 900,
      });
      let text = "";
      let refusal = "";
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") text += event.delta;
        if (event.type === "response.refusal.delta") refusal += event.delta;
      }
      if (refusal) throw new Error("This request could not be completed. Adjust the product details or wording and try again.");
      if (!text.trim()) throw new Error("No copy was returned. Your details remain available; please try again.");
      return { text: text.trim() };
    } catch (error) {
      if (error instanceof Error && !(error instanceof GatewayError)) throw error;
      if (error instanceof PaymentRequiredError) {
        throw new Error("The writing service is out of credits. Generation will remain paused until credits are restored.");
      }
      if (error instanceof PermissionDeniedError) {
        throw new Error("The writing model is blocked by workspace access settings. Please ask the workspace owner to restore access.");
      }
      if (error instanceof RequestRejectedError) {
        console.error("Marketing Assistant request rejected", error.toJSON());
        throw new Error("The writing service rejected this request. Check the details and try again.");
      }
      if (error instanceof GatewayError) {
        console.error("Marketing Assistant gateway failure", error.toJSON());
        throw new Error("The result could not be confirmed. Your details are still here; check saved drafts before starting another generation.");
      }
      console.error("Marketing Assistant application failure", error);
      throw new Error("Marketing copy could not be generated. Your details are still here; please try again later.");
    }
  });