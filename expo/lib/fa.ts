// Shamsi (Jalali) calendar, Persian digits and Toman amounts. Pure logic: tested in fa.test.ts.
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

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

// Indexed by Date#getUTCDay(): Sunday first.
export const WEEKDAYS = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"] as const;
export const WEEKDAY_LETTERS = ["ی", "د", "س", "چ", "پ", "ج", "ش"] as const;

export type JalaliDate = [year: number, month: number, day: number];

export function toJalali(gYear: number, gMonth: number, gDay: number): JalaliDate {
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

export function toGregorian(jYear: number, jMonth: number, jDay: number): [number, number, number] {
  let gy = jYear <= 979 ? 621 : 1600;
  const jy = jYear - (jYear <= 979 ? 0 : 979);
  let days =
    365 * jy +
    Math.floor(jy / 33) * 8 +
    Math.floor(((jy % 33) + 3) / 4) +
    78 +
    jDay +
    (jMonth < 7 ? (jMonth - 1) * 31 : (jMonth - 7) * 30 + 186);
  gy += 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    days -= 1;
    gy += 100 * Math.floor(days / 36524);
    days %= 36524;
    if (days >= 365) days += 1;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  while (gm < 12 && gd > (lengths[gm] ?? 31)) {
    gd -= lengths[gm] ?? 31;
    gm += 1;
  }
  return [gy, gm + 1, gd];
}

export function faDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d);
}

/** Persian and Arabic digits, as typed on a Persian keyboard, to Latin digits. */
export function latinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/** 1250000 -> "۱٬۲۵۰٬۰۰۰" */
export function faNumber(value: number): string {
  const digits = String(Math.round(Math.abs(value))).replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return faDigits(value < 0 ? `-${digits}` : digits);
}

/** An amount as the seller types it ("۱٬۲۵۰٬۰۰۰", "1250000 تومان", "450,000") to whole Tomans. */
export function parseAmount(text: string): number {
  const digits = latinDigits(text).replace(/\D/g, "");
  return digits ? Number(digits.slice(0, 12)) : 0;
}

/** Large amounts in the words people say: 1250000 -> "۱٫۲۵ میلیون". */
export function faCompact(value: number): string {
  if (value >= 1_000_000) {
    const millions = Math.round(value / 10_000) / 100;
    return `${faDigits(String(millions).replace(".", "٫"))} میلیون`;
  }
  if (value >= 1_000) return `${faNumber(Math.round(value / 1000))} هزار`;
  return faNumber(value);
}

/** The Shamsi date in Tehran of a moment. */
export function jalaliOf(date: Date): JalaliDate {
  const local = new Date(date.getTime() + TEHRAN_OFFSET_MS);
  return toJalali(local.getUTCFullYear(), local.getUTCMonth() + 1, local.getUTCDate());
}

/** "۶ دی ۱۴۰۵"; without the year when `short`. */
export function faDate(iso: string | Date, short = false): string {
  const [jy, jm, jd] = jalaliOf(typeof iso === "string" ? new Date(iso) : iso);
  const base = `${faDigits(jd)} ${JALALI_MONTHS[jm - 1] ?? ""}`;
  return short ? base : `${base} ${faDigits(jy)}`;
}

/** "شنبه ۶ دی" for a moment, in Tehran. */
export function faWeekdayDate(date: Date): string {
  const local = new Date(date.getTime() + TEHRAN_OFFSET_MS);
  return `${WEEKDAYS[local.getUTCDay()] ?? ""} ${faDate(date, true)}`;
}

/** "۱۴:۰۵" in Tehran. */
export function faTime(iso: string): string {
  const local = new Date(new Date(iso).getTime() + TEHRAN_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, "0");
  return faDigits(`${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`);
}

/** The moment a Shamsi day starts in Tehran. */
export function jalaliDayStart(jy: number, jm: number, jd: number): Date {
  const [gy, gm, gd] = toGregorian(jy, jm, jd);
  return new Date(Date.UTC(gy, gm - 1, gd) - TEHRAN_OFFSET_MS);
}

export interface Period {
  from: Date;
  to: Date;
  label: string;
}

/** A Shamsi month: 0 is the month `now` falls in, -1 the one before. */
export function jalaliMonthPeriod(now: Date, offset = 0): Period {
  const [jy, jm] = jalaliOf(now);
  const index = jy * 12 + (jm - 1) + offset;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  const next = index + 1;
  return {
    from: jalaliDayStart(year, month, 1),
    to: jalaliDayStart(Math.floor(next / 12), (next % 12) + 1, 1),
    label: `${JALALI_MONTHS[month - 1] ?? ""} ${faDigits(year)}`,
  };
}

/** The Shamsi year `now` falls in. */
export function jalaliYearPeriod(now: Date): Period {
  const [jy] = jalaliOf(now);
  return { from: jalaliDayStart(jy, 1, 1), to: jalaliDayStart(jy + 1, 1, 1), label: `سال ${faDigits(jy)}` };
}

/** The last `days` days, today included. */
export function lastDaysPeriod(now: Date, days: number): Period {
  const [jy, jm, jd] = jalaliOf(now);
  const todayStart = jalaliDayStart(jy, jm, jd);
  return {
    from: new Date(todayStart.getTime() - (days - 1) * DAY_MS),
    to: new Date(todayStart.getTime() + DAY_MS),
    label: `${faDigits(days)} روز اخیر`,
  };
}

/** A calendar day from the database ("2026-12-27") as "۶ دی" and its weekday letter. */
export function faDayKey(day: string): { label: string; letter: string; dayOfMonth: string } {
  const date = new Date(`${day}T00:00:00Z`);
  const [, jm, jd] = toJalali(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  return {
    label: `${faDigits(jd)} ${JALALI_MONTHS[jm - 1] ?? ""}`,
    letter: WEEKDAY_LETTERS[date.getUTCDay()] ?? "",
    dayOfMonth: faDigits(jd),
  };
}

/** "6037997512345678" -> "۶۰۳۷ ۹۹۷۵ ۱۲۳۴ ۵۶۷۸" */
export function faCard(card: string): string {
  return faDigits(card.replace(/(\d{4})(?=\d)/g, "$1 "));
}
