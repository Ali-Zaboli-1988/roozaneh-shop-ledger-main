import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import {
  INVOICE_DETAIL_COLUMNS,
  INVOICE_SUMMARY_COLUMNS,
  InvoiceDetail,
  InvoiceSummary,
  latinDigits,
  siteUrlFor,
  toInvoiceDetail,
  toInvoiceSummary,
} from "@/lib/api-schemas/shop";

const PAGE = 30;

export const Route = createFileRoute("/api/public/invoices")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listInvoices",
        input: z.object({
          // all, unpaid (waiting for payment), claimed (customer says paid), toship (paid, not sent), shipped, done
          filter: z.string().max(20).optional(),
          q: z.string().max(60).optional(),
          offset: z.number().int().min(0).optional(),
        }),
        output: z.object({ invoices: z.array(InvoiceSummary), hasMore: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          let query = supabase.from("invoices").select(INVOICE_SUMMARY_COLUMNS);
          switch (input.filter) {
            case "unpaid":
              query = query.eq("status", "unpaid");
              break;
            case "claimed":
              query = query.eq("status", "claimed");
              break;
            case "toship":
              query = query.eq("status", "paid").in("ship_status", ["none", "preparing"]);
              break;
            case "shipped":
              query = query.eq("status", "paid").eq("ship_status", "shipped");
              break;
            case "done":
              query = query.eq("status", "paid").eq("ship_status", "delivered");
              break;
            default:
              break;
          }
          const q = latinDigits(input.q ?? "")
            .replace(/[,()%*\\]/g, " ")
            .trim();
          if (q) {
            const parts = [`customer_name.ilike.%${q}%`, `tracking_code.ilike.%${q}%`];
            if (/^\d{1,9}$/.test(q)) parts.push(`number.eq.${q}`);
            query = query.or(parts.join(","));
          }
          const { data, error } = await query
            .order("created_at", { ascending: false })
            .order("id")
            .range(offset, offset + PAGE);
          if (error) throw error;
          return { invoices: data.slice(0, PAGE).map(toInvoiceSummary), hasMore: data.length > PAGE };
        },
      }),
      apiPost({
        name: "createInvoice",
        input: z.object({
          customerId: z.uuid(),
          items: z
            .array(
              z.object({
                title: z.string().trim().min(1).max(120),
                quantity: z.number().int().min(1).max(9999),
                unitPrice: z.number().int().min(0).max(100_000_000_000),
              }),
            )
            .min(1)
            .max(50),
          discount: z.number().int().min(0).max(100_000_000_000).optional(),
          shippingFee: z.number().int().min(0).max(100_000_000).optional(),
          note: z.string().trim().max(500).optional(),
        }),
        output: InvoiceDetail,
        handler: async ({ input, supabase, request }) => {
          const customer = await supabase.from("customers").select("id").eq("id", input.customerId).maybeSingle();
          if (customer.error) throw customer.error;
          if (!customer.data) throw apiError(404, "Customer not found");
          const subtotal = input.items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);
          if ((input.discount ?? 0) > subtotal) throw apiError(400, "Discount is larger than the items total");
          const made = await supabase.rpc("create_invoice", {
            p_customer_id: input.customerId,
            p_items: input.items.map((it) => ({ title: it.title, quantity: it.quantity, unit_price: it.unitPrice })),
            p_discount: input.discount ?? 0,
            p_shipping_fee: input.shippingFee ?? 0,
            p_note: input.note ?? "",
          });
          if (made.error) throw made.error;
          const { data, error } = await supabase.from("invoices").select(INVOICE_DETAIL_COLUMNS).eq("id", made.data).single();
          if (error) throw error;
          return toInvoiceDetail(data, siteUrlFor(request));
        },
      }),
    ),
  },
});
