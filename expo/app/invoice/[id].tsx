import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Chip, ConfirmButton, Icon, LoadError, SectionTitle, SkeletonRows, Stamp } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteInvoice, getInvoice, getShop, updateInvoice, type GetInvoiceOutput, type UpdateInvoiceInput } from "@/lib/api.gen";
import { instagramDirect, paymentMessage, shareText, shippedMessage, smsTo, whatsappTo } from "@/lib/contact";
import { faDate, faDigits, faNumber, faTime } from "@/lib/fa";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { CARRIERS, carrierLabel, invoiceState } from "@/lib/status";
import { space, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

function SendOption({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-[64px] flex-1 items-center justify-center gap-inline rounded-control bg-secondary active:opacity-70"
    >
      <Icon name={icon} size={20} color={c.primary} />
      <Text className="text-[13px] text-foreground">{label}</Text>
    </Pressable>
  );
}

export default function InvoiceScreen() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, failed, loading, reload, setData } = useApi(async () => {
    const [invoice, shop] = await Promise.all([getInvoice({ id }), getShop()]);
    return { invoice, shop };
  }, id);
  const [busy, setBusy] = useState(false);
  const [carrier, setCarrier] = useState("post");
  const [code, setCode] = useState("");
  const [armed, setArmed] = useState<"cancel" | "delete" | null>(null);
  const seeded = useRef(false);
  const greeted = useRef(false);

  const invoice = data?.invoice;
  useEffect(() => {
    if (!invoice || seeded.current) return;
    seeded.current = true;
    if (invoice.carrier) setCarrier(invoice.carrier);
    setCode(invoice.trackingCode);
  }, [invoice]);

  useEffect(() => {
    if (fresh && invoice && !greeted.current) {
      greeted.current = true;
      success();
      toast.show({ message: `فاکتور ${faDigits(invoice.number)} صادر شد` });
    }
  }, [fresh, invoice, toast]);

  const apply = async (patch: Omit<UpdateInvoiceInput, "id">, done: string, undo?: Omit<UpdateInvoiceInput, "id">) => {
    if (!data || busy) return;
    setBusy(true);
    try {
      const next = await updateInvoice({ id, ...patch });
      setData({ invoice: next, shop: data.shop });
      toast.show(
        undo
          ? { message: done, action: { label: "برگرداندن", onPress: () => void apply(undo, "برگردانده شد") } }
          : { message: done },
      );
    } catch {
      toast.show({ message: "ثبت نشد. دوباره تلاش کنید." });
    } finally {
      setBusy(false);
    }
  };

  const send = async (how: "share" | "sms" | "whatsapp" | "direct", current: GetInvoiceOutput) => {
    const shipped = current.shipStatus === "shipped" || current.shipStatus === "delivered";
    const message = shipped ? shippedMessage(current, data?.shop.shopName ?? "") : paymentMessage(current, data?.shop.shopName ?? "");
    const phone = current.customer?.phone ?? "";
    let ok = true;
    if (how === "share") ok = await shareText(message);
    else if (how === "sms") ok = await smsTo(phone, message);
    else if (how === "whatsapp") ok = await whatsappTo(phone, message);
    else {
      // Instagram cannot receive a prepared text, so the message goes to the share sheet first for copying.
      ok = await instagramDirect(current.customer?.instagram ?? "");
    }
    if (!ok) toast.show({ message: "این راه ارسال روی این دستگاه در دسترس نیست" });
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteInvoice({ id });
      router.back();
    } catch {
      toast.show({ message: "حذف نشد. دوباره تلاش کنید." });
      setBusy(false);
    }
  };

  if (!invoice) {
    return (
      <View className="flex-1 bg-background p-margin">
        {loading ? <SkeletonRows count={5} /> : null}
        {failed ? <LoadError what="فاکتور" onRetry={() => void reload()} /> : null}
      </View>
    );
  }

  const state = invoiceState(invoice);
  const sent = invoice.shipStatus === "shipped" || invoice.shipStatus === "delivered";
  const hasPhone = !!invoice.customer?.phone;
  const hasInstagram = !!invoice.customer?.instagram;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <Stack.Screen options={{ title: `فاکتور ${faDigits(invoice.number)}` }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group }}
      >
        <View className="rounded-card bg-card p-margin">
          <View className="flex-row items-start justify-between gap-item">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`مشتری: ${invoice.customerName}`}
              disabled={!invoice.customerId}
              onPress={() => invoice.customerId && router.push({ pathname: "/customer/[id]", params: { id: invoice.customerId } })}
              className="min-h-[44px] flex-1 active:opacity-60"
            >
              <Text numberOfLines={1} className="text-[22px] font-extrabold leading-[34px] text-foreground">
                {invoice.customerName}
              </Text>
              <Text className="text-[13px] text-muted-foreground">
                {faDate(invoice.createdAt)} · ساعت {faTime(invoice.createdAt)}
              </Text>
            </Pressable>
            <Stamp state={state} large />
          </View>

          <View className="mt-inset border-t-hairline border-border pt-stack">
            {invoice.items.map((item, index) => (
              <View key={index} className="min-h-[44px] flex-row items-center justify-between gap-item">
                <Text className="flex-1 text-[17px] text-foreground">
                  {item.title}
                  {item.quantity > 1 ? ` × ${faDigits(item.quantity)}` : ""}
                </Text>
                <Text className="text-[17px] text-foreground">{faNumber(item.quantity * item.unitPrice)}</Text>
              </View>
            ))}
          </View>
          <View className="mt-stack gap-stack border-t-hairline border-border pt-item">
            {invoice.discount > 0 ? (
              <View className="flex-row justify-between">
                <Text className="text-[15px] text-muted-foreground">تخفیف</Text>
                <Text className="text-[15px] text-foreground">{faNumber(invoice.discount)}−</Text>
              </View>
            ) : null}
            <View className="flex-row justify-between">
              <Text className="text-[15px] text-muted-foreground">هزینه ارسال</Text>
              <Text className="text-[15px] text-foreground">
                {invoice.shippingFee > 0 ? faNumber(invoice.shippingFee) : "رایگان"}
              </Text>
            </View>
            <View className="flex-row items-baseline justify-between">
              <Text className="text-[17px] font-bold text-foreground">مبلغ قابل پرداخت</Text>
              <View className="flex-row items-baseline gap-inline">
                <Text className="text-[28px] font-extrabold leading-[40px] text-primary">{faNumber(invoice.total)}</Text>
                <Text className="text-[13px] text-muted-foreground">تومان</Text>
              </View>
            </View>
          </View>
          {invoice.note ? <Text className="mt-item text-[15px] leading-[24px] text-muted-foreground">{invoice.note}</Text> : null}
        </View>

        {invoice.status === "claimed" ? (
          <View className="mt-item gap-item rounded-card bg-card p-margin">
            <Text className="text-[17px] font-bold text-foreground">مشتری اعلام پرداخت کرده است</Text>
            <Text className="text-[15px] leading-[24px] text-muted-foreground">
              {invoice.paymentRef ? `پیگیری یا ۴ رقم آخر کارت: ${faDigits(invoice.paymentRef)}. ` : ""}
              حساب خود را بررسی کنید و بعد تأیید کنید.
            </Text>
            <Button disabled={busy} onPress={() => void apply({ status: "paid" }, "پرداخت تأیید شد", { status: "claimed" })}>
              واریز را دیدم، تأیید پرداخت
            </Button>
            <Button variant="ghost" disabled={busy} onPress={() => void apply({ status: "unpaid" }, "به منتظر پرداخت برگشت")}>
              واریزی نیامده
            </Button>
          </View>
        ) : null}

        {invoice.status === "unpaid" ? (
          <View className="mt-item">
            <Button variant="tinted" disabled={busy} onPress={() => void apply({ status: "paid" }, "پرداخت ثبت شد", { status: "unpaid" })}>
              پرداخت شد
            </Button>
          </View>
        ) : null}

        {invoice.status === "paid" ? (
          <>
            <SectionTitle>ارسال مرسوله</SectionTitle>
            <View className="gap-item rounded-card bg-card p-margin">
              {sent ? (
                <View className="gap-inline">
                  <Text className="text-[17px] font-bold text-foreground">
                    {invoice.shipStatus === "delivered" ? "تحویل شد" : "ارسال شد"}
                    {carrierLabel(invoice.carrier) ? ` با ${carrierLabel(invoice.carrier)}` : ""}
                  </Text>
                  {invoice.shippedAt ? (
                    <Text className="text-[13px] text-muted-foreground">تاریخ ارسال: {faDate(invoice.shippedAt)}</Text>
                  ) : null}
                </View>
              ) : (
                <Text className="text-[15px] text-muted-foreground">روش ارسال و کد رهگیری را ثبت کنید.</Text>
              )}
              <View className="flex-row flex-wrap gap-stack">
                {CARRIERS.map((option) => (
                  <Chip key={option.value} label={option.label} selected={carrier === option.value} onPress={() => setCarrier(option.value)} />
                ))}
              </View>
              <Input
                accessibilityLabel="کد رهگیری"
                placeholder="کد رهگیری مرسوله"
                keyboardType="number-pad"
                value={code}
                onChangeText={setCode}
              />
              {invoice.shipStatus === "delivered" ? null : (
                <Button
                  disabled={busy}
                  onPress={() =>
                    void apply(
                      { shipStatus: "shipped", carrier, trackingCode: code },
                      sent ? "اطلاعات ارسال به‌روز شد" : "ارسال ثبت شد. حالا به مشتری خبر بدهید.",
                    )
                  }
                >
                  {sent ? "به‌روزرسانی کد رهگیری" : "ثبت ارسال"}
                </Button>
              )}
              {invoice.shipStatus === "shipped" ? (
                <Button
                  variant="tinted"
                  disabled={busy}
                  onPress={() => void apply({ shipStatus: "delivered" }, "تحویل ثبت شد", { shipStatus: "shipped" })}
                >
                  به دست مشتری رسید
                </Button>
              ) : null}
            </View>
          </>
        ) : null}

        {invoice.status !== "cancelled" ? (
          <>
            <SectionTitle>{sent ? "اطلاع‌رسانی کد رهگیری به مشتری" : "ارسال لینک فاکتور و پرداخت"}</SectionTitle>
            <View className="rounded-card bg-card p-margin">
              <Text selectable numberOfLines={1} className="mb-item text-[13px] text-muted-foreground">
                {invoice.publicUrl}
              </Text>
              <Button onPress={() => void send("share", invoice)}>{sent ? "فرستادن پیام ارسال" : "فرستادن لینک پرداخت"}</Button>
              {hasPhone || hasInstagram ? (
                <View className="mt-item flex-row gap-stack">
                  {hasPhone ? <SendOption icon="message" label="پیامک" onPress={() => void send("sms", invoice)} /> : null}
                  {hasPhone ? <SendOption icon="phone" label="واتساپ" onPress={() => void send("whatsapp", invoice)} /> : null}
                  {hasInstagram ? <SendOption icon="paperplane" label="دایرکت" onPress={() => void send("direct", invoice)} /> : null}
                </View>
              ) : null}
            </View>
          </>
        ) : null}

        <View className="mt-group gap-stack">
          {invoice.status === "paid" && !sent ? (
            <Button variant="ghost" disabled={busy} onPress={() => void apply({ status: "unpaid" }, "به منتظر پرداخت برگشت")}>
              برگرداندن به منتظر پرداخت
            </Button>
          ) : null}
          {invoice.status === "cancelled" ? (
            <Button variant="tinted" disabled={busy} onPress={() => void apply({ status: "unpaid" }, "فاکتور دوباره فعال شد")}>
              فعال کردن دوباره فاکتور
            </Button>
          ) : (
            <ConfirmButton
              label="لغو فاکتور"
              confirmLabel="لغو شود"
              armed={armed === "cancel"}
              onArm={() => setArmed("cancel")}
              onCancel={() => setArmed(null)}
              onConfirm={() => {
                setArmed(null);
                void apply({ status: "cancelled" }, "فاکتور لغو شد", { status: "unpaid" });
              }}
            />
          )}
          <ConfirmButton
            label="حذف فاکتور"
            confirmLabel="برای همیشه حذف شود"
            armed={armed === "delete"}
            onArm={() => setArmed("delete")}
            onCancel={() => setArmed(null)}
            onConfirm={() => void remove()}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
