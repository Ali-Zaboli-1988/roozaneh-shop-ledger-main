import { router } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, View } from "react-native";

import { Avatar, IconButton, LoadError, ScreenTitle, SkeletonRows, useTabPadding } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { listCustomers } from "@/lib/api.gen";
import { faDigits, faNumber } from "@/lib/fa";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

export default function CustomersScreen() {
  const pad = useTabPadding();
  const c = useThemeColors();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const { data, failed, loading, reload } = useApi(async () => (await listCustomers(query ? { q: query } : {})).customers, query);
  const customers = data ?? [];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        data={customers}
        keyExtractor={(customer) => customer.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, ...pad }}
        ListHeaderComponent={
          <View className="mb-item">
            <ScreenTitle
              trailing={<IconButton name="person.badge.plus" label="مشتری جدید" onPress={() => router.push("/customer/edit")} />}
            >
              مشتری‌ها
            </ScreenTitle>
            <Input
              accessibilityLabel="جستجوی مشتری"
              placeholder="نام، شماره موبایل یا آیدی اینستاگرام"
              value={text}
              onChangeText={setText}
              returnKeyType="search"
            />
            {loading && !data ? (
              <View className="mt-item">
                <SkeletonRows count={6} />
              </View>
            ) : null}
            {failed && !data ? (
              <View className="mt-item">
                <LoadError what="مشتری‌ها" onRetry={() => void reload()} />
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          data ? (
            <View className="items-center gap-item rounded-card bg-card p-margin">
              <Text className="text-center text-[17px] font-bold text-foreground">
                {query ? "مشتری‌ای با این مشخصات نیست" : "هنوز مشتری ثبت نکرده‌اید"}
              </Text>
              <Text className="text-center text-[15px] text-muted-foreground">
                نام، شماره و آدرس هر مشتری یک بار ثبت می‌شود و در فاکتورهای بعدی آماده است.
              </Text>
              <Button onPress={() => router.push("/customer/edit")}>مشتری جدید</Button>
            </View>
          ) : undefined
        }
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name}، ${faDigits(item.invoiceCount)} فاکتور`}
            onPress={() => router.push({ pathname: "/customer/[id]", params: { id: item.id } })}
            className={
              customers.length === 1
                ? "overflow-hidden rounded-card bg-card active:bg-secondary"
                : index === 0
                  ? "overflow-hidden rounded-t-card bg-card active:bg-secondary"
                  : index === customers.length - 1
                    ? "overflow-hidden rounded-b-card bg-card active:bg-secondary"
                    : "bg-card active:bg-secondary"
            }
          >
            <View className="min-h-[68px] flex-row items-center gap-item px-inset py-item">
              <Avatar name={item.name} />
              <View className="flex-1">
                <Text numberOfLines={1} className="text-[17px] font-bold text-foreground">
                  {item.name}
                </Text>
                <Text numberOfLines={1} className="mt-inline text-[13px] text-muted-foreground">
                  {item.city || (item.instagram ? `@${item.instagram}` : faDigits(item.phone)) || "بدون نشانی"}
                </Text>
              </View>
              <View className="items-end">
                <Text className="text-[17px] font-bold text-foreground">{faNumber(item.paidTotal)}</Text>
                <Text className="mt-inline text-[13px] text-muted-foreground">{faDigits(item.invoiceCount)} فاکتور</Text>
              </View>
            </View>
            {index === customers.length - 1 ? null : <View className="ms-[72px] h-hairline bg-border" />}
          </Pressable>
        )}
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
    </KeyboardAvoidingView>
  );
}
