import { describe, expect, test } from "bun:test";

import { faCard, faDate, faNumber, jalaliMonthPeriod, parseAmount, toGregorian, toJalali } from "./fa";
import { invoiceTotals } from "./invoice-math";

describe("Shamsi calendar", () => {
  test("Gregorian to Shamsi", () => {
    expect(toJalali(2025, 3, 21)).toEqual([1404, 1, 1]);
    expect(toJalali(2025, 3, 20)).toEqual([1403, 12, 30]);
    expect(toJalali(2026, 12, 27)).toEqual([1405, 10, 6]);
  });
  test("Shamsi to Gregorian", () => {
    expect(toGregorian(1405, 1, 1)).toEqual([2026, 3, 21]);
    expect(toGregorian(1403, 12, 30)).toEqual([2025, 3, 20]);
    expect(toGregorian(1405, 10, 6)).toEqual([2026, 12, 27]);
  });
  test("dates are shown for the Tehran day", () => {
    expect(faDate("2026-12-27T21:00:00Z")).toBe("۷ دی ۱۴۰۵");
    expect(faDate("2026-12-27T10:00:00Z")).toBe("۶ دی ۱۴۰۵");
  });
  test("a report month runs from the first of the Shamsi month, Tehran time", () => {
    const period = jalaliMonthPeriod(new Date("2026-12-27T10:00:00Z"));
    expect(period.from.toISOString()).toBe("2026-12-21T20:30:00.000Z");
    expect(period.to.toISOString()).toBe("2027-01-20T20:30:00.000Z");
    expect(period.label).toBe("دی ۱۴۰۵");
    expect(jalaliMonthPeriod(new Date("2026-04-05T10:00:00Z"), -1).label).toBe("اسفند ۱۴۰۴");
  });
});

describe("Toman amounts", () => {
  test("prices use Persian digits and separators", () => {
    expect(faNumber(1250000)).toBe("۱٬۲۵۰٬۰۰۰");
    expect(faCard("6037997512345678")).toBe("۶۰۳۷ ۹۹۷۵ ۱۲۳۴ ۵۶۷۸");
  });
  test("amounts are read however they are typed", () => {
    expect(parseAmount("۱٬۲۵۰٬۰۰۰")).toBe(1250000);
    expect(parseAmount("450,000 تومان")).toBe(450000);
    expect(parseAmount("")).toBe(0);
  });
  test("invoice total is items minus discount plus shipping", () => {
    const totals = invoiceTotals(
      [
        { title: "شال", quantity: 2, unitPrice: 385000 },
        { title: "کیف", quantity: 1, unitPrice: 1450000 },
      ],
      20000,
      45000,
    );
    expect(totals.subtotal).toBe(2220000);
    expect(totals.total).toBe(2245000);
    expect(totals.discountTooLarge).toBe(false);
    expect(invoiceTotals([{ title: "شال", quantity: 1, unitPrice: 100000 }], 150000, 0).discountTooLarge).toBe(true);
  });
});
