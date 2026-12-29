// Schemas and row mappers shared by the phone app's operations. No server imports here.
import { z } from "zod/v4";

export const PayStatus = z.enum(["unpaid", "claimed", "paid", "cancelled"]);
export const ShipStatus = z.enum(["none", "preparing", "shipped", "delivered"]);
const Stamp = z.iso.datetime({ offset: true });

export const iso = (value: string): string => new Date(value).toISOString();
export const isoOrNull = (value: string | null): string | null => (value ? iso(value) : null);

// Persian and Arabic digits typed on a phone keyboard are stored as Latin digits.
export function latinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export const Shop = z.object({
  shopName: z.string(),
  instagram: z.string(),
  phone: z.string(),
  cardNumber: z.string(),
  cardHolder: z.string(),
  sheba: z.string(),
  defaultShippingFee: z.number(),
  invoiceFooter: z.string(),
});

export const ShopInput = z.object({
  shopName: z.string().trim().max(80),
  instagram: z.string().trim().max(60),
  phone: z.string().trim().max(20),
  cardNumber: z.string().trim().max(24),
  cardHolder: z.string().trim().max(80),
  sheba: z.string().trim().max(34),
  defaultShippingFee: z.number().int().min(0).max(100_000_000),
  invoiceFooter: z.string().trim().max(300),
});

export interface ProfileRow {
  shop_name: string;
  instagram: string;
  phone: string;
  card_number: string;
  card_holder: string;
  sheba: string;
  default_shipping_fee: number;
  invoice_footer: string;
}
export const PROFILE_COLUMNS =
  "shop_name, instagram, phone, card_number, card_holder, sheba, default_shipping_fee, invoice_footer";

export const toShop = (row: ProfileRow) => ({
  shopName: row.shop_name,
  instagram: row.instagram,
  phone: row.phone,
  cardNumber: row.card_number,
  cardHolder: row.card_holder,
  sheba: row.sheba,
  defaultShippingFee: row.default_shipping_fee,
  invoiceFooter: row.invoice_footer,
});

export const Customer = z.object({
  id: z.uuid(),
  name: z.string(),
  phone: z.string(),
  instagram: z.string(),
  city: z.string(),
  address: z.string(),
  postalCode: z.string(),
  note: z.string(),
  isSample: z.boolean(),
  invoiceCount: z.number(),
  paidTotal: z.number(),
  dueTotal: z.number(),
  lastInvoiceAt: Stamp.nullable(),
});

export const CustomerInput = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(20).optional(),
  instagram: z.string().trim().max(60).optional(),
  city: z.string().trim().max(60).optional(),
  address: z.string().trim().max(300).optional(),
  postalCode: z.string().trim().max(12).optional(),
  note: z.string().trim().max(300).optional(),
});

export const CUSTOMER_COLUMNS =
  "id, name, phone, instagram, city, address, postal_code, note, is_sample, invoice_count, paid_total, due_total, last_invoice_at";

export interface CustomerStatsRow {
  id: string | null;
  name: string | null;
  phone: string | null;
  instagram: string | null;
  city: string | null;
  address: string | null;
  postal_code: string | null;
  note: string | null;
  is_sample: boolean | null;
  invoice_count: number | null;
  paid_total: number | null;
  due_total: number | null;
  last_invoice_at: string | null;
}

export const toCustomer = (row: CustomerStatsRow) => ({
  id: row.id ?? "",
  name: row.name ?? "",
  phone: row.phone ?? "",
  instagram: row.instagram ?? "",
  city: row.city ?? "",
  address: row.address ?? "",
  postalCode: row.postal_code ?? "",
  note: row.note ?? "",
  isSample: row.is_sample ?? false,
  invoiceCount: Number(row.invoice_count ?? 0),
  paidTotal: Number(row.paid_total ?? 0),
  dueTotal: Number(row.due_total ?? 0),
  lastInvoiceAt: isoOrNull(row.last_invoice_at),
});

export const customerColumns = (input: z.output<typeof CustomerInput>) => ({
  name: input.name,
  phone: input.phone === undefined ? undefined : latinDigits(input.phone).replace(/[\s-]/g, ""),
  instagram: input.instagram === undefined ? undefined : input.instagram.replace(/^@/, ""),
  city: input.city,
  address: input.address,
  postal_code: input.postalCode === undefined ? undefined : latinDigits(input.postalCode),
  note: input.note,
});

export const Product = z.object({ id: z.uuid(), name: z.string(), price: z.number(), isSample: z.boolean() });
export const ProductInput = z.object({
  name: z.string().trim().min(1).max(80),
  price: z.number().int().min(0).max(100_000_000_000),
});
export const PRODUCT_COLUMNS = "id, name, price, is_sample";
export const toProduct = (row: { id: string; name: string; price: number; is_sample: boolean }) => ({
  id: row.id,
  name: row.name,
  price: row.price,
  isSample: row.is_sample,
});

export const InvoiceSummary = z.object({
  id: z.uuid(),
  number: z.number(),
  customerId: z.uuid().nullable(),
  customerName: z.string(),
  status: PayStatus,
  total: z.number(),
  shipStatus: ShipStatus,
  carrier: z.string(),
  trackingCode: z.string(),
  createdAt: Stamp,
  isSample: z.boolean(),
});

export const INVOICE_SUMMARY_COLUMNS =
  "id, number, customer_id, customer_name, status, total, ship_status, carrier, tracking_code, created_at, is_sample";

export interface InvoiceSummaryRow {
  id: string;
  number: number;
  customer_id: string | null;
  customer_name: string;
  status: string;
  total: number | null;
  ship_status: string;
  carrier: string;
  tracking_code: string;
  created_at: string;
  is_sample: boolean;
}

export const toInvoiceSummary = (row: InvoiceSummaryRow) => ({
  id: row.id,
  number: row.number,
  customerId: row.customer_id,
  customerName: row.customer_name,
  status: PayStatus.parse(row.status),
  total: row.total ?? 0,
  shipStatus: ShipStatus.parse(row.ship_status),
  carrier: row.carrier,
  trackingCode: row.tracking_code,
  createdAt: iso(row.created_at),
  isSample: row.is_sample,
});

export const InvoiceItem = z.object({ title: z.string(), quantity: z.number(), unitPrice: z.number() });

export const InvoiceDetail = InvoiceSummary.extend({
  subtotal: z.number(),
  discount: z.number(),
  shippingFee: z.number(),
  note: z.string(),
  paymentRef: z.string(),
  claimedAt: Stamp.nullable(),
  paidAt: Stamp.nullable(),
  shippedAt: Stamp.nullable(),
  deliveredAt: Stamp.nullable(),
  items: z.array(InvoiceItem),
  publicUrl: z.string(),
  customer: z
    .object({ phone: z.string(), instagram: z.string(), city: z.string(), address: z.string(), postalCode: z.string() })
    .nullable(),
});

export const INVOICE_DETAIL_COLUMNS = `${INVOICE_SUMMARY_COLUMNS}, subtotal, discount, shipping_fee, note, payment_ref, claimed_at, paid_at, shipped_at, delivered_at, public_token, invoice_items(title, quantity, unit_price, position), customers(phone, instagram, city, address, postal_code)`;

export interface InvoiceDetailRow extends InvoiceSummaryRow {
  subtotal: number;
  discount: number;
  shipping_fee: number;
  note: string;
  payment_ref: string;
  claimed_at: string | null;
  paid_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  public_token: string;
  invoice_items: { title: string; quantity: number; unit_price: number; position: number }[];
  customers: { phone: string; instagram: string; city: string; address: string; postal_code: string } | null;
}

export const toInvoiceDetail = (row: InvoiceDetailRow, siteUrl: string) => ({
  ...toInvoiceSummary(row),
  subtotal: row.subtotal,
  discount: row.discount,
  shippingFee: row.shipping_fee,
  note: row.note,
  paymentRef: row.payment_ref,
  claimedAt: isoOrNull(row.claimed_at),
  paidAt: isoOrNull(row.paid_at),
  shippedAt: isoOrNull(row.shipped_at),
  deliveredAt: isoOrNull(row.delivered_at),
  items: [...row.invoice_items]
    .sort((x, y) => x.position - y.position)
    .map((it) => ({ title: it.title, quantity: it.quantity, unitPrice: it.unit_price })),
  publicUrl: `${siteUrl.replace(/\/+$/, "")}/i/${row.public_token}`,
  customer: row.customers
    ? {
        phone: row.customers.phone,
        instagram: row.customers.instagram,
        city: row.customers.city,
        address: row.customers.address,
        postalCode: row.customers.postal_code,
      }
    : null,
});

// The web address customers open: the published site, or the request's own host before the first publish.
export function siteUrlFor(request: Request): string {
  return process.env["LOVABLE_SITE_URL"] ?? new URL(request.url).origin;
}

export const Dashboard = z.object({
  todayTotal: z.number(),
  todayCount: z.number(),
  unpaidCount: z.number(),
  unpaidTotal: z.number(),
  claimedCount: z.number(),
  claimedTotal: z.number(),
  toShipCount: z.number(),
  inTransitCount: z.number(),
  hasSample: z.boolean(),
  invoiceTotalCount: z.number(),
  week: z.array(z.object({ day: z.string(), total: z.number() })),
});

export const DashboardRow = z.object({
  today_total: z.coerce.number(),
  today_count: z.coerce.number(),
  unpaid_count: z.coerce.number(),
  unpaid_total: z.coerce.number(),
  claimed_count: z.coerce.number(),
  claimed_total: z.coerce.number(),
  to_ship_count: z.coerce.number(),
  in_transit_count: z.coerce.number(),
  has_sample: z.boolean(),
  invoice_total_count: z.coerce.number(),
  week: z.array(z.object({ day: z.string(), total: z.coerce.number() })),
});

export const Report = z.object({
  total: z.number(),
  count: z.number(),
  shippingTotal: z.number(),
  discountTotal: z.number(),
  customerCount: z.number(),
  openTotal: z.number(),
  days: z.array(z.object({ day: z.string(), total: z.number() })),
  topCustomers: z.array(z.object({ name: z.string(), total: z.number(), count: z.number() })),
  topProducts: z.array(z.object({ title: z.string(), quantity: z.number(), total: z.number() })),
});

export const ReportRow = z.object({
  total: z.coerce.number(),
  count: z.coerce.number(),
  shipping_total: z.coerce.number(),
  discount_total: z.coerce.number(),
  customer_count: z.coerce.number(),
  open_total: z.coerce.number(),
  days: z.array(z.object({ day: z.string(), total: z.coerce.number() })),
  top_customers: z.array(z.object({ name: z.string(), total: z.coerce.number(), count: z.coerce.number() })),
  top_products: z.array(z.object({ title: z.string(), quantity: z.coerce.number(), total: z.coerce.number() })),
});
