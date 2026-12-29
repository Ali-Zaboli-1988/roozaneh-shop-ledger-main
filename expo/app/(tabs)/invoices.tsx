import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from "react-native";

import { Chip, InvoiceRow, LoadError, ScreenTitle, SkeletonRows, useTabPadding } from "@/components/app/parts";
import { TabActionFab } from "@/components/tab-action";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { listInvoices, type ListInvoicesOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { INVOICE_FILTERS } from "@/lib/status";
import { tabAction } from "@/lib/tabs";
import { space, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

type Invoice = ListInvoicesOutput["invoices"][number];

export default function InvoicesScreen() {
  const pad = useTabPadding();
  const c = useThemeColors();
  const params = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState<string>(params.filter ?? "all");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [more, setMore] = useState<Invoice[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const generation = useRef(0);

  useEffect(() => {
    if (params.filter) setFilter(params.filter);
  }, [params.filter]);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const { data, failed, loading, reload } = useApi(async () => {
    const id = ++generation.current;
    const page = await listInvoices({ filter, ...(query ? { q: query } : {}) });
    if (id === generation.current) {
      setMore([]);
      setHasMore(page.hasMore);
    }
    return page.invoices;
  }, `${filter}|${query}`);

  const invoices = [...(data ?? []), ...more];

  const loadMore = async () => {
    if (!hasMore || loadingMore) return;
    const id = generation.current;
    setLoadingMore(true);
    try {
      const page = await listInvoices({ filter, offset: invoices.length, ...(query ? { q: query } : {}) });
      if (id === generation.current) {
        setMore((prev) => [...prev, ...page.invoices]);
        setHasMore(page.hasMore);
      }
    } catch {
      // The footer keeps the list as it is; scrolling again retries.
    } finally {
      setLoadingMore(false);
    }
  };

  const header = (
    <View>
      <ScreenTitle>فاکتورها</ScreenTitle>
      <Input
        accessibilityLabel="جستجوی فاکتور"
        placeholder="نام مشتری، شماره فاکتور یا کد رهگیری"
        value={text}
        onChangeText={setText}
        returnKeyType="search"
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={{ marginHorizontal: -space.margin }}
        contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack, paddingVertical: space.item }}
      >
        {INVOICE_FILTERS.map((option) => (
          <Chip key={option.value} label={option.label} selected={filter === option.value} onPress={() => setFilter(option.value)} />
        ))}
      </ScrollView>
      {loading && !data ? <SkeletonRows count={6} /> : null}
      {failed && !data ? <LoadError what="فاکتورها" onRetry={() => void reload()} /> : null}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        data={invoices}
        keyExtractor={(invoice) => invoice.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, ...pad }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          data ? (
            <View className="items-center gap-stack rounded-card bg-card p-margin">
              <Text className="text-center text-[17px] font-bold text-foreground">
                {query || filter !== "all" ? "فاکتوری با این مشخصات نیست" : "هنوز فاکتوری صادر نشده"}
              </Text>
              <Text className="text-center text-[15px] text-muted-foreground">
                {query || filter !== "all" ? "جستجو یا دسته را عوض کنید." : "با دکمه فاکتور جدید، اولین فاکتور را بسازید."}
              </Text>
            </View>
          ) : undefined
        }
        ListFooterComponent={loadingMore ? <ActivityIndicator color={c.primary} style={{ marginTop: space.inset }} /> : undefined}
        renderItem={({ item, index }) => (
          <View
            className={
              invoices.length === 1
                ? "overflow-hidden rounded-card bg-card"
                : index === 0
                  ? "overflow-hidden rounded-t-card bg-card"
                  : index === invoices.length - 1
                    ? "overflow-hidden rounded-b-card bg-card"
                    : "bg-card"
            }
          >
            <InvoiceRow invoice={item} last={index === invoices.length - 1} />
          </View>
        )}
        onEndReachedThreshold={0.4}
        onEndReached={() => void loadMore()}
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
    </KeyboardAvoidingView>
  );
}
