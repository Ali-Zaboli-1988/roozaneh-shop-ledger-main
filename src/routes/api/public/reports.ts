import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Report, ReportRow } from "@/lib/api-schemas/shop";

export const Route = createFileRoute("/api/public/reports")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getReport",
        input: z.object({ from: z.iso.datetime({ offset: true }), to: z.iso.datetime({ offset: true }) }),
        output: Report,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("sales_report", { p_from: input.from, p_to: input.to });
          if (error) throw error;
          const row = ReportRow.parse(data);
          return {
            total: row.total,
            count: row.count,
            shippingTotal: row.shipping_total,
            discountTotal: row.discount_total,
            customerCount: row.customer_count,
            openTotal: row.open_total,
            days: row.days,
            topCustomers: row.top_customers,
            topProducts: row.top_products,
          };
        },
      }),
    ),
  },
});
