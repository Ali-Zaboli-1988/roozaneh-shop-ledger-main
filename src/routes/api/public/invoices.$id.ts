import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import {
  INVOICE_DETAIL_COLUMNS,
  InvoiceDetail,
  PayStatus,
  ShipStatus,
  latinDigits,
  siteUrlFor,
  toInvoiceDetail,
} from "@/lib/api-schemas/shop";

export const Route = createFileRoute("/api/public/invoices/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getInvoice",
        input: z.object({ id: z.uuid() }),
        output: InvoiceDetail,
        handler: async ({ input, supabase, request }) => {
          const { data, error } = await supabase
            .from("invoices")
            .select(INVOICE_DETAIL_COLUMNS)
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Invoice not found");
          return toInvoiceDetail(data, siteUrlFor(request));
        },
      }),
      apiPatch({
        name: "updateInvoice",
        input: z.object({
          id: z.uuid(),
          status: PayStatus.optional(),
          shipStatus: ShipStatus.optional(),
          carrier: z.string().trim().max(30).optional(),
          trackingCode: z.string().trim().max(40).optional(),
          note: z.string().trim().max(500).optional(),
        }),
        output: InvoiceDetail,
        handler: async ({ input, supabase, request }) => {
          const now = new Date().toISOString();
          const current = await supabase
            .from("invoices")
            .select("status, ship_status, paid_at, shipped_at, delivered_at")
            .eq("id", input.id)
            .maybeSingle();
          if (current.error) throw current.error;
          if (!current.data) throw apiError(404, "Invoice not found");
          const status = input.status ?? current.data.status;
          const shipStatus = input.shipStatus ?? current.data.ship_status;
          // A parcel is only sent for an invoice that has been paid.
          if (input.shipStatus && input.shipStatus !== "none" && status !== "paid")
            throw apiError(400, "Only a paid invoice can be shipped");
          const changes: {
            status?: string;
            paid_at?: string | null;
            ship_status?: string;
            shipped_at?: string | null;
            delivered_at?: string | null;
            carrier?: string;
            tracking_code?: string;
            note?: string;
          } = {};
          if (input.status) {
            changes.status = input.status;
            changes.paid_at = input.status === "paid" ? (current.data.paid_at ?? now) : null;
            if (input.status !== "paid" && !input.shipStatus) {
              changes.ship_status = "none";
              changes.shipped_at = null;
              changes.delivered_at = null;
            }
          }
          if (input.shipStatus) {
            changes.ship_status = shipStatus;
            const sent = shipStatus === "shipped" || shipStatus === "delivered";
            changes.shipped_at = sent ? (current.data.shipped_at ?? now) : null;
            changes.delivered_at = shipStatus === "delivered" ? (current.data.delivered_at ?? now) : null;
          }
          if (input.carrier !== undefined) changes.carrier = input.carrier;
          if (input.trackingCode !== undefined) changes.tracking_code = latinDigits(input.trackingCode).replace(/\s/g, "");
          if (input.note !== undefined) changes.note = input.note;
          const { data, error } = await supabase
            .from("invoices")
            .update(changes)
            .eq("id", input.id)
            .select(INVOICE_DETAIL_COLUMNS)
            .single();
          if (error) throw error;
          return toInvoiceDetail(data, siteUrlFor(request));
        },
      }),
      apiDelete({
        name: "deleteInvoice",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.from("invoices").delete().eq("id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
