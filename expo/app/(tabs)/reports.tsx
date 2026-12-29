import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";

import { LoadError, ScreenTitle, SectionTitle, SkeletonRows, useTabPadding } from "@/components/app/parts";
import { SegmentedControl } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { getReport } from "@/lib/api.gen";
import {
  JALALI_MONTHS,
  faCompact,
  faDayKey,
  faDigits,
  faNumber,
  jalaliMonthPeriod,
  jalaliYearPeriod,
  lastDaysPeriod,
  toJalali,
  type Period,
} from "@/lib/fa";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

type Range = "month" | "prev" | "week" | "year";
const RANGES: { label: string; value: Range }[] = [
  { label: "این ماه", value: "month" },
  { label: "ماه قبل", value: "prev" },
  { label: "۷ روز", value: "week" },
  { label: "امسال", value: "year" },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const TEHRAN_MS = 3.5 * 60 * 60 * 1000;

function periodFor(range: Range, now: Date): Period {
  if (range === "prev") return jalaliMonthPeriod(now, -1);
  if (range === "week") return lastDaysPeriod(now, 7);
  if (range === "year") return jalaliYearPeriod(now);
  return jalaliMonthPeriod(now);
}

interface Bar {
  key: string;
  label: string;
  tick: string;
  total: number;
}

/** One bar per day of the period, or per Shamsi month for a year. */
function barsFor(range: Range, period: Period, days: { day: string; total: number }[]): Bar[] {
  const totals = new Map(days.map((day) => [day.day, day.total]));
  if (range === "year") {
    const months = Array.from({ length: 12 }, (_, index) => ({
      key: String(index),
      label: JALALI_MONTHS[index] ?? "",
      tick: faDigits(index + 1),
      total: 0,
    }));
    for (const day of days) {
      const date = new Date(`${day.day}T00:00:00Z`);
      const [, jm] = toJalali(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
      const month = months[jm - 1];
      if (month) month.total += day.total;
    }
    return months;
  }
  const bars: Bar[] = [];
  for (let at = period.from.getTime(); at < period.to.getTime(); at += DAY_MS) {
    const key = new Date(at + TEHRAN_MS).toISOString().slice(0, 10);
    const day = faDayKey(key);
    bars.push({ key, label: day.label, tick: range === "week" ? day.letter : day.dayOfMonth, total: totals.get(key) ?? 0 });
  }
  return bars;
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1">
      <Text className="text-[13px] text-muted-foreground">{label}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit className="mt-inline text-[17px] font-bold text-foreground">
        {value}
      </Text>
    </View>
  );
}

export default function ReportsScreen() {
  const pad = useTabPadding();
  const c = useThemeColors();
  const [range, setRange] = useState<Range>("month");
  const [refreshing, setRefreshing] = useState(false);
  const period = useMemo(() => periodFor(range, new Date()), [range]);
  const { data, failed, loading, reload } = useApi(
    () => getReport({ from: period.from.toISOString(), to: period.to.toISOString() }),
    range,
  );
  const bars = data ? barsFor(range, period, data.days) : [];
  const max = Math.max(1, ...bars.map((bar) => bar.total));
  const every = bars.length > 12 ? 5 : 1;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, ...pad }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={c.primary}
          onRefresh={() => {
            setRefreshing(true);
            void reload().finally(() => setRefreshing(false));
          }}
        />
      }
    >
      <ScreenTitle>گزارش فروش</ScreenTitle>
      <SegmentedControl options={RANGES} value={range} onChange={setRange} />

      {loading && !data ? (
        <View className="mt-group">
          <SkeletonRows count={5} />
        </View>
      ) : null}
      {failed && !data ? (
        <View className="mt-group">
          <LoadError what="گزارش" onRetry={() => void reload()} />
        </View>
      ) : null}

      {data ? (
        <>
          <View className="mt-group">
            <Text className="text-[15px] font-medium text-muted-foreground">فروش {period.label}</Text>
            <View className="flex-row items-baseline gap-stack">
              <Text numberOfLines={1} adjustsFontSizeToFit className="text-[44px] font-extrabold leading-[62px] text-primary">
                {faNumber(data.total)}
              </Text>
              <Text className="text-[17px] text-muted-foreground">تومان</Text>
            </View>
          </View>

          <View className="mt-margin flex-row items-end" style={{ height: 150, gap: bars.length > 12 ? 2 : 6 }}>
            {bars.map((bar, index) => (
              <View
                key={bar.key}
                className="flex-1 items-center justify-end gap-inline"
                accessibilityLabel={`${bar.label}، ${faCompact(bar.total)} تومان`}
              >
                <View
                  className={bar.total > 0 ? "w-full rounded-t-[4px] bg-primary" : "w-full rounded-t-[4px] bg-muted"}
                  style={{ height: Math.max(3, Math.round((bar.total / max) * 120)) }}
                />
                <Text className="text-[11px] text-muted-foreground" style={{ height: 16 }}>
                  {index % every === 0 ? bar.tick : ""}
                </Text>
              </View>
            ))}
          </View>

          <View className="mt-group flex-row gap-item rounded-card bg-card p-inset">
            <Figure label="فاکتور پرداخت‌شده" value={faDigits(data.count)} />
            <Figure label="میانگین هر فاکتور" value={data.count > 0 ? faNumber(Math.round(data.total / data.count)) : "۰"} />
            <Figure label="مشتری" value={faDigits(data.customerCount)} />
          </View>
          <View className="mt-item flex-row gap-item rounded-card bg-card p-inset">
            <Figure label="طلب وصول‌نشده" value={faNumber(data.openTotal)} />
            <Figure label="هزینه ارسال" value={faNumber(data.shippingTotal)} />
            <Figure label="تخفیف" value={faNumber(data.discountTotal)} />
          </View>

          <SectionTitle>بهترین مشتری‌ها</SectionTitle>
          {data.topCustomers.length === 0 ? (
            <Text className="text-[15px] text-muted-foreground">در این بازه پرداختی ثبت نشده است.</Text>
          ) : (
            <View className="rounded-card bg-card">
              {data.topCustomers.map((customer, index) => (
                <View key={customer.name}>
                  <View className="min-h-[52px] flex-row items-center gap-item px-inset py-stack">
                    <Text className="w-[24px] text-[15px] font-bold text-muted-foreground">{faDigits(index + 1)}</Text>
                    <Text numberOfLines={1} className="flex-1 text-[17px] text-foreground">
                      {customer.name}
                    </Text>
                    <Text className="text-[17px] font-bold text-foreground">{faNumber(customer.total)}</Text>
                  </View>
                  {index === data.topCustomers.length - 1 ? null : <View className="ms-inset h-hairline bg-border" />}
                </View>
              ))}
            </View>
          )}

          <SectionTitle>پرفروش‌ترین محصول‌ها</SectionTitle>
          {data.topProducts.length === 0 ? (
            <Text className="text-[15px] text-muted-foreground">در این بازه فروشی ثبت نشده است.</Text>
          ) : (
            <View className="rounded-card bg-card">
              {data.topProducts.map((product, index) => (
                <View key={product.title}>
                  <View className="min-h-[52px] flex-row items-center gap-item px-inset py-stack">
                    <Text numberOfLines={1} className="flex-1 text-[17px] text-foreground">
                      {product.title}
                    </Text>
                    <Text className="text-[15px] text-muted-foreground">{faDigits(product.quantity)} عدد</Text>
                    <Text className="text-[17px] font-bold text-foreground">{faNumber(product.total)}</Text>
                  </View>
                  {index === data.topProducts.length - 1 ? null : <View className="ms-inset h-hairline bg-border" />}
                </View>
              ))}
            </View>
          )}
        </>
      ) : null}
    </ScrollView>
  );
}
