import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const Row = z.object({
  shop_name: z.string(),
  instagram: z.string(),
  card_number: z.string(),
  card_holder: z.string(),
  sheba: z.string(),
  invoice_footer: z.string(),
  number: z.coerce.number(),
  customer_name: z.string(),
  status: z.string(),
  subtotal: z.coerce.number(),
  discount: z.coerce.number(),
  shipping_fee: z.coerce.number(),
  total: z.coerce.number(),
  note: z.string(),
  ship_status: z.string(),
  carrier: z.string(),
  tracking_code: z.string(),
  created_at: z.string(),
  items: z.array(z.object({ title: z.string(), quantity: z.coerce.number(), unit_price: z.coerce.number() })),
});

export type PublicInvoice = z.infer<typeof Row>;

// Customers are not signed in: this client can only call the two functions that take an invoice's link token.
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export async function fetchPublicInvoice(token: string): Promise<PublicInvoice | null> {
  if (!UUID.test(token)) return null;
  const { data, error } = await publicClient().rpc("public_invoice", { p_token: token });
  if (error) {
    console.error("public_invoice failed", error.message);
    throw new Error("Invoice could not be loaded");
  }
  if (!data) return null;
  return Row.parse(data);
}

export async function claimPublicInvoice(token: string, ref: string): Promise<boolean> {
  if (!UUID.test(token)) return false;
  const { data, error } = await publicClient().rpc("public_claim_payment", { p_token: token, p_ref: ref });
  if (error) {
    console.error("public_claim_payment failed", error.message);
    throw new Error("Payment could not be recorded");
  }
  return data === true;
}
