import { describe, expect, it } from "vitest";

import { faDate, faNumber, toJalali } from "@/lib/jalali";

describe("Shamsi dates", () => {
  it("converts Gregorian days to Shamsi", () => {
    expect(toJalali(2025, 3, 21)).toEqual([1404, 1, 1]);
    expect(toJalali(2025, 3, 20)).toEqual([1403, 12, 30]);
    expect(toJalali(2026, 3, 21)).toEqual([1405, 1, 1]);
    expect(toJalali(2026, 12, 27)).toEqual([1405, 10, 6]);
  });
  it("uses the Tehran day, not the UTC day", () => {
    expect(faDate("2026-12-27T21:00:00Z")).toBe("۷ دی ۱۴۰۵");
    expect(faDate("2026-12-27T10:00:00Z")).toBe("۶ دی ۱۴۰۵");
  });
  it("writes prices with Persian digits and separators", () => {
    expect(faNumber(1250000)).toBe("۱٬۲۵۰٬۰۰۰");
    expect(faNumber(0)).toBe("۰");
  });
});
