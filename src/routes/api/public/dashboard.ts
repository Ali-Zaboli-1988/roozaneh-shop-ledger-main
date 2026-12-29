import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Dashboard, DashboardRow } from "@/lib/api-schemas/shop";

export const Route = createFileRoute("/api/public/dashboard")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getDashboard",
        output: Dashboard,
        handler: async ({ supabase }) => {
          const { data, error } = await supabase.rpc("dashboard");
          if (error) throw error;
          const row = DashboardRow.parse(data);
          return {
            todayTotal: row.today_total,
            todayCount: row.today_count,
            unpaidCount: row.unpaid_count,
            unpaidTotal: row.unpaid_total,
            claimedCount: row.claimed_count,
            claimedTotal: row.claimed_total,
            toShipCount: row.to_ship_count,
            inTransitCount: row.in_transit_count,
            hasSample: row.has_sample,
            invoiceTotalCount: row.invoice_total_count,
            week: row.week,
          };
        },
      }),
    ),
  },
});
