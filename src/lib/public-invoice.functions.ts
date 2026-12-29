import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { claimPublicInvoice, fetchPublicInvoice } from "./public-invoice.server";

export const getPublicInvoice = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ token: z.string().max(64) }).parse(d))
  .handler(async ({ data }) => fetchPublicInvoice(data.token));

export const claimInvoicePayment = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().max(64), ref: z.string().trim().max(40) }).parse(d))
  .handler(async ({ data }) => ({ recorded: await claimPublicInvoice(data.token, data.ref) }));
