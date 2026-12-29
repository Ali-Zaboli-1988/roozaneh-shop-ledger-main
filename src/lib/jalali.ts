// Shamsi (Jalali) calendar and Persian number formatting for pages customers open.
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;

export const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
] as const;

export function toJalali(gYear: number, gMonth: number, gDay: number): [number, number, number] {
  const cumulative = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gYear <= 1600 ? 0 : 979;
  const gy = gYear - (gYear <= 1600 ? 621 : 1600);
  const gy2 = gMonth > 2 ? gy + 1 : gy;
  let days =
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) -
    80 +
    gDay +
    (cumulative[gMonth - 1] ?? 0);
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return [jy, jm, jd];
}

export function faDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d);
}

/** 1250000 -> "۱٬۲۵۰٬۰۰۰" */
export function faNumber(value: number): string {
  const digits = String(Math.round(Math.abs(value))).replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return faDigits(value < 0 ? `-${digits}` : digits);
}

/** The Shamsi date in Tehran of a moment, such as "۶ دی ۱۴۰۵". */
export function faDate(iso: string): string {
  const local = new Date(new Date(iso).getTime() + TEHRAN_OFFSET_MS);
  const [jy, jm, jd] = toJalali(local.getUTCFullYear(), local.getUTCMonth() + 1, local.getUTCDate());
  return `${faDigits(jd)} ${JALALI_MONTHS[jm - 1] ?? ""} ${faDigits(jy)}`;
}
