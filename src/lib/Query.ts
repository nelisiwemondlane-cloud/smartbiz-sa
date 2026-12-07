import { supabase } from "@/integrations/supabase/client";

export async function getInvoiceSummary() {
  try {
    const { data, error } = await supabase
      .from("invoices")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  } catch (error) {
    console.error("Error fetching invoices", error);
    return [];
  }
}
