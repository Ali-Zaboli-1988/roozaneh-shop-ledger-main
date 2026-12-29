import { Linking, Share } from "react-native";

import { faNumber, faDigits } from "./fa";
import { carrierLabel } from "./status";

interface MessageInvoice {
  number: number;
  customerName: string;
  total: number;
  publicUrl: string;
  carrier: string;
  trackingCode: string;
}

/** The message a seller sends with a new invoice. */
export function paymentMessage(invoice: MessageInvoice, shopName: string): string {
  return [
    `سلام ${invoice.customerName} عزیز`,
    `فاکتور شماره ${faDigits(invoice.number)} به مبلغ ${faNumber(invoice.total)} تومان صادر شد.`,
    "مشاهده فاکتور و پرداخت:",
    invoice.publicUrl,
    shopName,
  ]
    .filter(Boolean)
    .join("\n");
}

/** The message a seller sends once the parcel is posted. */
export function shippedMessage(invoice: MessageInvoice, shopName: string): string {
  const carrier = carrierLabel(invoice.carrier);
  return [
    `سلام ${invoice.customerName} عزیز`,
    `سفارش شما${carrier ? ` با ${carrier}` : ""} ارسال شد.`,
    invoice.trackingCode ? `کد رهگیری: ${invoice.trackingCode}` : "",
    "پیگیری مرسوله:",
    invoice.publicUrl,
    shopName,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Opens the phone's share sheet; false when this device has none. */
export async function shareText(message: string): Promise<boolean> {
  try {
    await Share.share({ message });
    return true;
  } catch {
    return false;
  }
}

async function open(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export const callPhone = (phone: string) => open(`tel:${phone}`);
export const smsTo = (phone: string, body = "") => open(`sms:${phone}${body ? `?body=${encodeURIComponent(body)}` : ""}`);
export const whatsappTo = (phone: string, body = "") =>
  open(`https://wa.me/98${phone.replace(/^(\+98|0098|98|0)/, "")}${body ? `?text=${encodeURIComponent(body)}` : ""}`);
export const instagramDirect = (handle: string) => open(`https://ig.me/m/${handle.replace(/^@/, "")}`);
