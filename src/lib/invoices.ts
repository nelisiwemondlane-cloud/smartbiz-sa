import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type InvoiceItemRow = {
  id: string;
  description: string;
  quantity: string;
  unit_price: string;
  position: number;
};

export type InvoiceRow = {
  id: string;
  number: string;
  client_name: string;
  client_contact: string;
  notes: string;
  status: "draft" | "sent" | "paid";
  issued_on: string;
  due_on: string | null;
  share_token: string;
  transaction_id: string | null;
  created_at: string;
  updated_at: string;
  kind: "invoice" | "quote";
  discount: number | string;
  customer_id: string | null;
  source_quote_number: string | null;
  invoice_items: InvoiceItemRow[];
};

export type BusinessRow = {
  user_id: string;
  trading_name: string;
  phone: string;
  email: string;
  address: string;
  vat_number: string;
};

export const invoicesQuery = queryOptions({
  queryKey: ["invoices"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("invoices")
      .select("*, invoice_items(*)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return ((data ?? []) as unknown as InvoiceRow[]).map((inv) => ({
      ...inv,
      invoice_items: [...(inv.invoice_items ?? [])].sort(
        (a, b) => (a.position ?? 0) - (b.position ?? 0),
      ),
    }));
  },
});

export const businessQuery = queryOptions({
  queryKey: ["business-profile"],
  queryFn: async () => {
    const { data, error } = await supabase.from("business_profiles").select("*").maybeSingle();
    if (error) throw error;
    return data as BusinessRow | null;
  },
});

export type CustomerRow = {
  id: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  created_at: string;
};

export const customersQuery = queryOptions({
  queryKey: ["customers"],
  queryFn: async () => {
    const { data, error } = await supabase.from("customers").select("*").order("name");
    if (error) throw error;
    return (data ?? []) as CustomerRow[];
  },
});

export type ReminderRow = { id: string; invoice_id: string; message: string; sent_at: string };

export const remindersQuery = queryOptions({
  queryKey: ["reminders"],
  queryFn: async () => {
    const { data, error } = await supabase.from("reminders").select("id, invoice_id, message, sent_at").order("sent_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as ReminderRow[];
  },
});
