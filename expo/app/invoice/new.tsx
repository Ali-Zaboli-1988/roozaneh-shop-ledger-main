import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AmountInput, Avatar, Chip, IconButton, SectionTitle } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createCustomer, createInvoice, getCustomer, getShop, listCustomers, listProducts } from "@/lib/api.gen";
import { faDigits, faNumber } from "@/lib/fa";
import { tick } from "@/lib/haptics";
import { invoiceTotals } from "@/lib/invoice-math";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

interface Line {
  key: number;
  title: string;
  quantity: number;
  unitPrice: number;
}

export default function NewInvoiceScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const params = useLocalSearchParams<{ customerId?: string }>();
  const nextKey = useRef(1);
  const [customer, setCustomer] = useState<{ id: string; name: string } | null>(null);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [discount, setDiscount] = useState(0);
  const [shippingFee, setShippingFee] = useState(0);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const shippingSet = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const setup = useApi(async () => {
    const [shop, products, preset] = await Promise.all([
      getShop(),
      listProducts(),
      params.customerId ? getCustomer({ id: params.customerId }) : Promise.resolve(null),
    ]);
    return { shop, products: products.products, preset: preset?.customer ?? null };
  });

  useEffect(() => {
    if (!setup.data || shippingSet.current) return;
    shippingSet.current = true;
    setShippingFee(setup.data.shop.defaultShippingFee);
    if (setup.data.preset) setCustomer({ id: setup.data.preset.id, name: setup.data.preset.name });
  }, [setup.data]);

  const matches = useApi(async () => (await listCustomers(query ? { q: query } : {})).customers.slice(0, 5), query);

  const addLine = (title = "", unitPrice = 0) => {
    tick();
    setLines((prev) => {
      const same = title ? prev.find((line) => line.title === title && line.unitPrice === unitPrice) : undefined;
      if (same) return prev.map((line) => (line === same ? { ...line, quantity: line.quantity + 1 } : line));
      return [...prev, { key: nextKey.current++, title, quantity: 1, unitPrice }];
    });
  };
  const change = (key: number, patch: Partial<Line>) =>
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const totals = invoiceTotals(lines, discount, shippingFee);
  const filled = lines.filter((line) => line.title.trim());
  const ready = !!customer && filled.length > 0 && filled.length === lines.length && !totals.discountTooLarge;

  const addCustomer = async () => {
    const name = text.trim();
    if (!name) return;
    try {
      const made = await createCustomer({ name });
      setCustomer({ id: made.id, name: made.name });
      setText("");
    } catch {
      toast.show({ message: "مشتری ثبت نشد. دوباره تلاش کنید." });
    }
  };

  const issue = async () => {
    if (!customer || !ready || saving) return;
    setSaving(true);
    try {
      const invoice = await createInvoice({
        customerId: customer.id,
        items: lines.map((line) => ({ title: line.title.trim(), quantity: line.quantity, unitPrice: line.unitPrice })),
        discount,
        shippingFee,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      router.replace({ pathname: "/invoice/[id]", params: { id: invoice.id, fresh: "1" } });
    } catch {
      toast.show({ message: "فاکتور صادر نشد. دوباره تلاش کنید." });
      setSaving(false);
    }
  };

  const exact = matches.data?.some((item) => item.name === text.trim());

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group }}
      >
        <Text className="mb-item text-[15px] font-bold text-muted-foreground">مشتری</Text>
        {customer ? (
          <View className="min-h-[64px] flex-row items-center gap-item rounded-card bg-card px-inset">
            <Avatar name={customer.name} />
            <Text numberOfLines={1} className="flex-1 text-[17px] font-bold text-foreground">
              {customer.name}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setCustomer(null)}
              className="min-h-[44px] justify-center px-stack active:opacity-60"
            >
              <Text className="text-[15px] font-bold text-primary">تغییر</Text>
            </Pressable>
          </View>
        ) : (
          <View>
            <Input
              accessibilityLabel="جستجو یا نام مشتری جدید"
              placeholder="نام مشتری را بنویسید"
              value={text}
              onChangeText={setText}
            />
            <View className="mt-stack overflow-hidden rounded-card bg-card">
              {(matches.data ?? []).map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setCustomer({ id: item.id, name: item.name });
                    setText("");
                  }}
                  className="active:bg-secondary"
                >
                  <View className="min-h-[52px] flex-row items-center gap-item px-inset">
                    <Text numberOfLines={1} className="flex-1 text-[17px] text-foreground">
                      {item.name}
                    </Text>
                    <Text className="text-[13px] text-muted-foreground">{item.city || faDigits(item.phone)}</Text>
                  </View>
                  <View className="ms-inset h-hairline bg-border" />
                </Pressable>
              ))}
              {text.trim() && !exact ? (
                <Pressable accessibilityRole="button" onPress={() => void addCustomer()} className="active:bg-secondary">
                  <View className="min-h-[52px] justify-center px-inset">
                    <Text className="text-[17px] font-bold text-primary">افزودن «{text.trim()}» به مشتری‌ها</Text>
                  </View>
                </Pressable>
              ) : null}
              {!text.trim() && matches.data?.length === 0 ? (
                <View className="min-h-[52px] justify-center px-inset">
                  <Text className="text-[15px] text-muted-foreground">نام اولین مشتری را بنویسید تا ثبت شود.</Text>
                </View>
              ) : null}
            </View>
          </View>
        )}

        <SectionTitle>اقلام</SectionTitle>
        {setup.data && setup.data.products.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={{ marginHorizontal: -space.margin }}
            contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack, paddingBottom: space.item }}
          >
            {setup.data.products.map((product) => (
              <Chip key={product.id} label={product.name} onPress={() => addLine(product.name, product.price)} />
            ))}
          </ScrollView>
        ) : null}

        <View className="gap-item">
          {lines.map((line) => (
            <View key={line.key} className="rounded-card bg-card p-inset">
              <View className="flex-row items-center gap-stack">
                <Input
                  accessibilityLabel="نام کالا"
                  placeholder="نام کالا"
                  value={line.title}
                  onChangeText={(title) => change(line.key, { title })}
                  className="flex-1"
                />
                <IconButton
                  name="trash"
                  label="حذف این قلم"
                  color={c.mutedForeground}
                  onPress={() => setLines((prev) => prev.filter((item) => item.key !== line.key))}
                />
              </View>
              <View className="mt-item flex-row items-center gap-item">
                <View className="flex-row items-center rounded-control bg-input">
                  <IconButton
                    name="minus"
                    label="یکی کمتر"
                    onPress={() => change(line.key, { quantity: Math.max(1, line.quantity - 1) })}
                  />
                  <Text className="min-w-[28px] text-center text-[17px] font-bold text-foreground">{faDigits(line.quantity)}</Text>
                  <IconButton name="plus" label="یکی بیشتر" onPress={() => change(line.key, { quantity: line.quantity + 1 })} />
                </View>
                <AmountInput
                  label="قیمت واحد به تومان"
                  value={line.unitPrice}
                  onChange={(unitPrice) => change(line.key, { unitPrice })}
                  className="flex-1"
                />
                <Text className="text-[15px] text-muted-foreground">تومان</Text>
              </View>
            </View>
          ))}
          <Button variant="tinted" onPress={() => addLine()}>
            افزودن قلم
          </Button>
        </View>

        <SectionTitle>هزینه‌ها</SectionTitle>
        <View className="gap-item rounded-card bg-card p-inset">
          <View className="flex-row items-center gap-item">
            <Text className="w-[96px] text-[17px] text-foreground">هزینه ارسال</Text>
            <AmountInput label="هزینه ارسال به تومان" value={shippingFee} onChange={setShippingFee} className="flex-1" />
          </View>
          <View className="flex-row items-center gap-item">
            <Text className="w-[96px] text-[17px] text-foreground">تخفیف</Text>
            <AmountInput label="تخفیف به تومان" value={discount} onChange={setDiscount} className="flex-1" />
          </View>
          {totals.discountTooLarge ? (
            <Text className="text-[13px] text-destructive">تخفیف نمی‌تواند از جمع اقلام بیشتر باشد.</Text>
          ) : null}
          <Input
            accessibilityLabel="یادداشت روی فاکتور"
            placeholder="یادداشت برای مشتری (اختیاری)"
            value={note}
            onChangeText={setNote}
            multiline
          />
        </View>
      </ScrollView>

      <View
        className="border-t-hairline border-border bg-card px-margin pt-item"
        style={{ paddingBottom: insets.bottom + space.item }}
      >
        <View className="mb-item flex-row items-baseline justify-between">
          <Text className="text-[15px] text-muted-foreground">مبلغ قابل پرداخت</Text>
          <View className="flex-row items-baseline gap-inline">
            <Text className="text-[22px] font-extrabold text-foreground">{faNumber(Math.max(0, totals.total))}</Text>
            <Text className="text-[13px] text-muted-foreground">تومان</Text>
          </View>
        </View>
        <Button disabled={!ready || saving} className={ready && !saving ? "" : "opacity-50"} onPress={() => void issue()}>
          {saving ? "در حال صدور…" : "صدور فاکتور"}
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}
