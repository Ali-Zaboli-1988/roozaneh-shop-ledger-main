import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import {
  CUSTOMER_COLUMNS,
  Customer,
  CustomerInput,
  INVOICE_SUMMARY_COLUMNS,
  InvoiceSummary,
  customerColumns,
  toCustomer,
  toInvoiceSummary,
} from "@/lib/api-schemas/shop";

export const Route = createFileRoute("/api/public/customers/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getCustomer",
        input: z.object({ id: z.uuid() }),
        output: z.object({ customer: Customer, invoices: z.array(InvoiceSummary) }),
        handler: async ({ input, supabase }) => {
          const found = await supabase
            .from("customers_with_stats")
            .select(CUSTOMER_COLUMNS)
            .eq("id", input.id)
            .maybeSingle();
          if (found.error) throw found.error;
          if (!found.data) throw apiError(404, "Customer not found");
          const { data, error } = await supabase
            .from("invoices")
            .select(INVOICE_SUMMARY_COLUMNS)
            .eq("customer_id", input.id)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(100);
          if (error) throw error;
          return { customer: toCustomer(found.data), invoices: data.map(toInvoiceSummary) };
        },
      }),
      apiPatch({
        name: "updateCustomer",
        input: CustomerInput.partial().extend({ id: z.uuid() }),
        output: Customer,
        handler: async ({ input, supabase }) => {
          const { id, ...rest } = input;
          const columns = withoutUndefined(customerColumns({ ...rest, name: rest.name ?? "" }));
          if (rest.name === undefined) delete columns.name;
          const updated = await supabase.from("customers").update(columns).eq("id", id).select("id").maybeSingle();
          if (updated.error) throw updated.error;
          if (!updated.data) throw apiError(404, "Customer not found");
          if (rest.name !== undefined) {
            const renamed = await supabase.from("invoices").update({ customer_name: rest.name }).eq("customer_id", id);
            if (renamed.error) throw renamed.error;
          }
          const { data, error } = await supabase.from("customers_with_stats").select(CUSTOMER_COLUMNS).eq("id", id).single();
          if (error) throw error;
          return toCustomer(data);
        },
      }),
      apiDelete({
        name: "deleteCustomer",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.from("customers").delete().eq("id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
