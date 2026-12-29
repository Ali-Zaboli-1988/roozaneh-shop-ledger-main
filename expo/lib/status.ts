import { useAppColorScheme, useThemeColors } from "./theme";

export type Tone = "amber" | "teal" | "green" | "ink" | "muted";

export interface InvoiceState {
  label: string;
  tone: Tone;
}

/** Where an invoice stands, in the seller's words: payment first, then the parcel. */
export function invoiceState(invoice: { status: string; shipStatus: string }): InvoiceState {
  switch (invoice.status) {
    case "unpaid":
      return { label: "منتظر پرداخت", tone: "amber" };
    case "claimed":
      return { label: "منتظر تأیید شما", tone: "teal" };
    case "cancelled":
      return { label: "لغو شده", tone: "muted" };
    case "paid":
      switch (invoice.shipStatus) {
        case "none":
          return { label: "آماده ارسال", tone: "ink" };
        case "preparing":
          return { label: "در حال بسته‌بندی", tone: "ink" };
        case "shipped":
          return { label: "ارسال شد", tone: "teal" };
        case "delivered":
          return { label: "تحویل شد", tone: "green" };
        default:
          return { label: "پرداخت شد", tone: "green" };
      }
    default:
      return { label: "نامشخص", tone: "muted" };
  }
}

/** Status hues at one lightness, from the stamp pads on a shop counter. */
export function useTones(): Record<Tone, string> {
  const dark = useAppColorScheme() === "dark";
  const c = useThemeColors();
  return dark
    ? { amber: "#f0b354", teal: "#5cc8d1", green: "#63d39a", ink: c.primary, muted: c.mutedForeground }
    : { amber: "#9a5b00", teal: "#0b6e78", green: "#1b7447", ink: c.primary, muted: c.mutedForeground };
}

export const CARRIERS = [
  { value: "post", label: "پست" },
  { value: "tipax", label: "تیپاکس" },
  { value: "chapar", label: "چاپار" },
  { value: "peyk", label: "پیک" },
  { value: "other", label: "سایر" },
] as const;

export function carrierLabel(value: string): string {
  return CARRIERS.find((carrier) => carrier.value === value)?.label ?? "";
}

export const INVOICE_FILTERS = [
  { value: "all", label: "همه" },
  { value: "claimed", label: "منتظر تأیید" },
  { value: "unpaid", label: "منتظر پرداخت" },
  { value: "toship", label: "آماده ارسال" },
  { value: "shipped", label: "در راه" },
  { value: "done", label: "تحویل‌شده" },
] as const;
