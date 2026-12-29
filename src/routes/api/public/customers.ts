import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost, withoutUndefined } from "@/lib/api-route";
import {
  CUSTOMER_COLUMNS,
  Customer,
  CustomerInput,
  customerColumns,
  latinDigits,
  toCustomer,
} from "@/lib/api-schemas/shop";

const PAGE = 50;

export const Route = createFileRoute("/api/public/customers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCustomers",
        input: z.object({ q: z.string().max(60).optional(), offset: z.number().int().min(0).optional() }),
        output: z.object({ customers: z.array(Customer), hasMore: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          let query = supabase.from("customers_with_stats").select(CUSTOMER_COLUMNS);
          const q = latinDigits(input.q ?? "")
            .replace(/[,()%*\\]/g, " ")
            .trim();
          if (q) query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,instagram.ilike.%${q}%`);
          const { data, error } = await query
            .order("last_invoice_at", { ascending: false, nullsFirst: false })
            .order("id")
            .range(offset, offset + PAGE);
          if (error) throw error;
          return { customers: data.slice(0, PAGE).map(toCustomer), hasMore: data.length > PAGE };
        },
      }),
      apiPost({
        name: "createCustomer",
        input: CustomerInput,
        output: Customer,
        handler: async ({ input, supabase, userId }) => {
          const ensured = await supabase.from("profiles").upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });
          if (ensured.error) throw ensured.error;
          const made = await supabase
            .from("customers")
            .insert({ ...withoutUndefined(customerColumns(input)), name: input.name })
            .select("id")
            .single();
          if (made.error) throw made.error;
          const { data, error } = await supabase
            .from("customers_with_stats")
            .select(CUSTOMER_COLUMNS)
            .eq("id", made.data.id)
            .single();
          if (error) throw error;
          return toCustomer(data);
        },
      }),
    ),
  },
});
