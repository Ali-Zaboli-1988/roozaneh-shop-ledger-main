import { router, Stack, useLocalSearchParams } from "expo-router";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar, Icon, InvoiceRow, LoadError, SectionTitle, SkeletonRows } from "@/components/app/parts";
import { HeaderActions } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getCustomer } from "@/lib/api.gen";
import { callPhone, instagramDirect, shareText, smsTo } from "@/lib/contact";
import { faDigits, faNumber } from "@/lib/fa";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

function Contact({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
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

export default function CustomerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, failed, loading, reload } = useApi(() => getCustomer({ id }), id);
  const customer = data?.customer;
  const invoices = data?.invoices ?? [];

  if (!customer) {
    return (
      <View className="flex-1 bg-background p-margin">
        {loading ? <SkeletonRows count={5} /> : null}
        {failed ? <LoadError what="مشتری" onRetry={() => void reload()} /> : null}
      </View>
    );
  }

  const address = [customer.city, customer.address].filter(Boolean).join("، ");
  const label = [
    customer.name,
    customer.phone ? faDigits(customer.phone) : "",
    address,
    customer.postalCode ? `کد پستی: ${faDigits(customer.postalCode)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const fail = (ok: boolean) => {
    if (!ok) toast.show({ message: "روی این دستگاه در دسترس نیست" });
  };

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title: customer.name }} />
      <HeaderActions
        actions={[
          { icon: "pencil", label: "ویرایش", onPress: () => router.push({ pathname: "/customer/edit", params: { id } }) },
        ]}
      />
      <FlatList
        data={invoices}
        keyExtractor={(invoice) => invoice.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group }}
        ListHeaderComponent={
          <View>
            <View className="flex-row items-center gap-item">
              <Avatar name={customer.name} />
              <View className="flex-1">
                <Text className="text-[22px] font-extrabold leading-[34px] text-foreground">{customer.name}</Text>
                {customer.instagram ? <Text className="text-[15px] text-muted-foreground">@{customer.instagram}</Text> : null}
              </View>
            </View>

            {customer.phone || customer.instagram ? (
              <View className="mt-inset flex-row gap-stack">
                {customer.phone ? <Contact icon="phone" label="تماس" onPress={() => void callPhone(customer.phone).then(fail)} /> : null}
                {customer.phone ? <Contact icon="message" label="پیامک" onPress={() => void smsTo(customer.phone).then(fail)} /> : null}
                {customer.instagram ? (
                  <Contact icon="paperplane" label="دایرکت" onPress={() => void instagramDirect(customer.instagram).then(fail)} />
                ) : null}
              </View>
            ) : null}

            <View className="mt-inset flex-row gap-item rounded-card bg-card p-inset">
              <Figure label="خرید پرداخت‌شده" value={faNumber(customer.paidTotal)} />
              <Figure label="بدهی" value={faNumber(customer.dueTotal)} />
              <Figure label="فاکتور" value={faDigits(customer.invoiceCount)} />
            </View>

            <SectionTitle>نشانی ارسال</SectionTitle>
            <View className="gap-item rounded-card bg-card p-inset">
              {address || customer.phone ? (
                <>
                  <Text selectable className="text-[17px] leading-[28px] text-foreground">
                    {label}
                  </Text>
                  <Button variant="tinted" onPress={() => void shareText(label).then(fail)}>
                    فرستادن برچسب نشانی
                  </Button>
                </>
              ) : (
                <>
                  <Text className="text-[15px] text-muted-foreground">نشانی این مشتری هنوز ثبت نشده است.</Text>
                  <Button variant="tinted" onPress={() => router.push({ pathname: "/customer/edit", params: { id } })}>
                    ثبت نشانی
                  </Button>
                </>
              )}
            </View>
            {customer.note ? <Text className="mt-item text-[15px] leading-[24px] text-muted-foreground">{customer.note}</Text> : null}

            <View className="mt-group">
              <Button onPress={() => router.push({ pathname: "/invoice/new", params: { customerId: id } })}>
                فاکتور جدید برای این مشتری
              </Button>
            </View>
            <SectionTitle>فاکتورها</SectionTitle>
          </View>
        }
        ListEmptyComponent={<Text className="text-[15px] text-muted-foreground">برای این مشتری هنوز فاکتوری صادر نشده است.</Text>}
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
      />
    </View>
  );
}
