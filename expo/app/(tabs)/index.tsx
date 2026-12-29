import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";

import {
  Icon,
  IconButton,
  InvoiceRow,
  LoadError,
  SectionTitle,
  SkeletonRows,
  useTabPadding,
} from "@/components/app/parts";
import { TabActionFab } from "@/components/tab-action";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addSampleData, clearSampleData, getDashboard, getShop, listInvoices } from "@/lib/api.gen";
import { faCompact, faDayKey, faDigits, faNumber, faWeekdayDate } from "@/lib/fa";
import { readable } from "@/lib/layout";
import { tabAction } from "@/lib/tabs";
import { space, useThemeColors } from "@/lib/theme";
import { useTones, type Tone } from "@/lib/status";
import { useApi } from "@/lib/use-api";

async function loadToday() {
  const [dashboard, shop, recent] = await Promise.all([getDashboard(), getShop(), listInvoices({})]);
  return { dashboard, shop, recent: recent.invoices.slice(0, 6) };
}

function Queue({
  label,
  detail,
  count,
  tone,
  filter,
  last,
}: {
  label: string;
  detail: string;
  count: number;
  tone: Tone;
  filter: string;
  last?: boolean;
}) {
  const tones = useTones();
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}، ${faDigits(count)} فاکتور`}
      onPress={() => router.navigate({ pathname: "/(tabs)/invoices", params: { filter } })}
      className="active:bg-secondary"
    >
      <View className="min-h-[64px] flex-row items-center gap-item px-inset py-item">
        <Text
          className="w-[44px] text-center text-[28px] font-extrabold leading-[38px]"
          style={{ color: count > 0 ? tones[tone] : c.mutedForeground }}
        >
          {faDigits(count)}
        </Text>
        <View className="flex-1">
          <Text className="text-[17px] font-bold text-foreground">{label}</Text>
          <Text className="text-[13px] text-muted-foreground">{detail}</Text>
        </View>
        <Icon name="chevron.left" size={18} color={c.mutedForeground} />
      </View>
      {last ? null : <View className="ms-[72px] h-hairline bg-border" />}
    </Pressable>
  );
}

export default function TodayScreen() {
  const pad = useTabPadding();
  const c = useThemeColors();
  const toast = useToast();
  const { data, failed, loading, reload } = useApi(loadToday);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const runSamples = async (add: boolean) => {
    setBusy(true);
    try {
      await (add ? addSampleData() : clearSampleData());
      await reload();
      toast.show({ message: add ? "داده‌های نمونه اضافه شد" : "داده‌های نمونه پاک شد" });
    } catch {
      toast.show({ message: "انجام نشد. دوباره تلاش کنید." });
    } finally {
      setBusy(false);
    }
  };

  const dashboard = data?.dashboard;
  const max = Math.max(1, ...(dashboard?.week.map((day) => day.total) ?? []));
  const empty = !!dashboard && dashboard.invoiceTotalCount === 0;

  const header = (
    <View>
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-[15px] text-muted-foreground">{faWeekdayDate(new Date())}</Text>
          <Text numberOfLines={1} className="text-[22px] font-extrabold leading-[34px] text-foreground">
            {data?.shop.shopName || "فروش‌یار"}
          </Text>
        </View>
        <IconButton name="gearshape" label="تنظیمات فروشگاه" onPress={() => router.push("/settings")} />
      </View>

      {loading && !data ? (
        <View className="mt-group">
          <SkeletonRows count={5} />
        </View>
      ) : null}
      {failed && !data ? (
        <View className="mt-group">
          <LoadError what="اطلاعات امروز" onRetry={() => void reload()} />
        </View>
      ) : null}

      {dashboard ? (
        <>
          <View className="mt-group">
            <Text className="text-[15px] font-medium text-muted-foreground">فروش امروز</Text>
            <View className="flex-row items-baseline gap-stack">
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                className="text-[52px] font-extrabold leading-[72px] text-primary"
              >
                {faNumber(dashboard.todayTotal)}
              </Text>
              <Text className="text-[17px] text-muted-foreground">تومان</Text>
            </View>
            <Text className="text-[15px] text-muted-foreground">
              {dashboard.todayCount > 0 ? `از ${faDigits(dashboard.todayCount)} فاکتور پرداخت‌شده` : "هنوز پرداختی ثبت نشده"}
            </Text>
          </View>

          <View
            className="mt-margin flex-row items-end gap-stack"
            accessibilityLabel="فروش هفت روز اخیر"
            style={{ height: 96 }}
          >
            {dashboard.week.map((day, index) => {
              const today = index === dashboard.week.length - 1;
              const key = faDayKey(day.day);
              return (
                <View
                  key={day.day}
                  className="flex-1 items-center justify-end gap-inline"
                  accessibilityLabel={`${key.label}، ${faCompact(day.total)} تومان`}
                >
                  <View
                    className={today ? "w-full rounded-t-[6px] bg-primary" : "w-full rounded-t-[6px] bg-primary/25"}
                    style={{ height: Math.max(4, Math.round((day.total / max) * 68)) }}
                  />
                  <Text className={today ? "text-[13px] font-bold text-primary" : "text-[13px] text-muted-foreground"}>
                    {key.letter}
                  </Text>
                </View>
              );
            })}
          </View>

          {empty ? (
            <View className="mt-group gap-item rounded-card bg-card p-margin">
              <Text className="text-[17px] font-bold text-foreground">اولین فاکتور را صادر کنید</Text>
              <Text className="text-[15px] leading-[24px] text-muted-foreground">
                فاکتور را بسازید، لینک پرداخت را برای مشتری بفرستید و ارسال مرسوله را همین‌جا پیگیری کنید.
              </Text>
              <Button onPress={() => router.push("/invoice/new")}>فاکتور جدید</Button>
              <Button variant="tinted" disabled={busy} onPress={() => void runSamples(true)}>
                دیدن اپ با داده نمونه
              </Button>
            </View>
          ) : (
            <>
              <SectionTitle>کارهای امروز</SectionTitle>
              <View className="overflow-hidden rounded-card bg-card">
                <Queue
                  label="تأیید پرداخت"
                  detail={dashboard.claimedCount > 0 ? `${faNumber(dashboard.claimedTotal)} تومان اعلام‌شده` : "مشتری اعلام پرداخت نکرده"}
                  count={dashboard.claimedCount}
                  tone="teal"
                  filter="claimed"
                />
                <Queue
                  label="آماده ارسال"
                  detail="پرداخت‌شده و هنوز ارسال‌نشده"
                  count={dashboard.toShipCount}
                  tone="ink"
                  filter="toship"
                />
                <Queue
                  label="منتظر پرداخت"
                  detail={dashboard.unpaidCount > 0 ? `${faNumber(dashboard.unpaidTotal)} تومان طلب` : "طلبی ندارید"}
                  count={dashboard.unpaidCount}
                  tone="amber"
                  filter="unpaid"
                />
                <Queue label="در راه" detail="ارسال‌شده و هنوز تحویل‌نشده" count={dashboard.inTransitCount} tone="teal" filter="shipped" last />
              </View>
              <SectionTitle>آخرین فاکتورها</SectionTitle>
            </>
          )}
        </>
      ) : null}
    </View>
  );

  const footer = dashboard?.hasSample ? (
    <View className="mt-group flex-row items-center gap-item rounded-card bg-secondary px-inset py-stack">
      <Text className="flex-1 text-[15px] text-foreground">این‌ها داده نمونه‌اند.</Text>
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() => void runSamples(false)}
        className="min-h-[44px] justify-center px-stack active:opacity-60"
      >
        <Text className="text-[15px] font-bold text-primary">پاک کردن نمونه‌ها</Text>
      </Pressable>
    </View>
  ) : undefined;

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={empty ? [] : (data?.recent ?? [])}
        keyExtractor={(invoice) => invoice.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, ...pad }}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        renderItem={({ item, index }) => {
          const count = data?.recent.length ?? 0;
          return (
            <View
              className={
                index === 0 ? "overflow-hidden rounded-t-card bg-card" : index === count - 1 ? "overflow-hidden rounded-b-card bg-card" : "bg-card"
              }
            >
              <InvoiceRow invoice={item} last={index === count - 1} />
            </View>
          );
        }}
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
      />
      <TabActionFab action={tabAction} />
    </View>
  );
}
