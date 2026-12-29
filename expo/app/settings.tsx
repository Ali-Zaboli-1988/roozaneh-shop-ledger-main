import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AmountInput, ConfirmButton, Field, Icon, LoadError, SectionTitle, SkeletonRows } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteAccount, getShop, updateShop } from "@/lib/api.gen";
import { latinDigits } from "@/lib/fa";
import { readable } from "@/lib/layout";
import { signOut, useSession } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

const EMPTY = {
  shopName: "",
  instagram: "",
  phone: "",
  cardNumber: "",
  cardHolder: "",
  sheba: "",
  defaultShippingFee: 0,
  invoiceFooter: "",
};

function Link({ label, onPress, last }: { label: string; onPress: () => void; last?: boolean }) {
  const c = useThemeColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="active:bg-secondary">
      <View className="min-h-[52px] flex-row items-center px-inset">
        <Text className="flex-1 text-[17px] text-foreground">{label}</Text>
        <Icon name="chevron.left" size={18} color={c.mutedForeground} />
      </View>
      {last ? null : <View className="ms-inset h-hairline bg-border" />}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session } = useSession();
  const { data, failed, loading, reload } = useApi(getShop);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [armed, setArmed] = useState(false);
  const seeded = useRef(false);

  useEffect(() => {
    if (!data || seeded.current) return;
    seeded.current = true;
    setForm(data);
  }, [data]);

  const set = (key: Exclude<keyof typeof EMPTY, "defaultShippingFee">) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const cardDigits = latinDigits(form.cardNumber).replace(/\D/g, "");
  const cardWrong = cardDigits.length > 0 && cardDigits.length !== 16;

  const save = async () => {
    if (saving || cardWrong) return;
    setSaving(true);
    try {
      setForm(await updateShop(form));
      toast.show({ message: "تنظیمات فروشگاه ذخیره شد" });
    } catch {
      toast.show({ message: "ذخیره نشد. دوباره تلاش کنید." });
    } finally {
      setSaving(false);
    }
  };

  const removeAccount = async () => {
    try {
      await deleteAccount();
      await signOut();
    } catch {
      toast.show({ message: "حذف حساب انجام نشد. دوباره تلاش کنید." });
    }
  };

  if (!data) {
    return (
      <View className="flex-1 bg-background p-margin">
        {loading ? <SkeletonRows count={6} /> : null}
        {failed ? <LoadError what="تنظیمات" onRetry={() => void reload()} /> : null}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group }}
      >
        <Text className="mb-item text-[15px] font-bold text-muted-foreground">روی فاکتور مشتری</Text>
        <Field label="نام فروشگاه" value={form.shopName} onChangeText={set("shopName")} />
        <Field
          label="آیدی پیج اینستاگرام"
          value={form.instagram}
          onChangeText={set("instagram")}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="بدون @"
        />
        <Field label="شماره تماس فروشگاه" value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" />
        <Field
          label="متن پایین فاکتور"
          value={form.invoiceFooter}
          onChangeText={set("invoiceFooter")}
          multiline
          placeholder="مثلاً: ارسال ۲ تا ۴ روز کاری"
        />

        <SectionTitle>دریافت پول</SectionTitle>
        <Field
          label="شماره کارت"
          value={form.cardNumber}
          onChangeText={set("cardNumber")}
          keyboardType="number-pad"
          placeholder="۱۶ رقم"
          {...(cardWrong ? { hint: "شماره کارت باید ۱۶ رقم باشد." } : {})}
        />
        <Field label="نام صاحب کارت" value={form.cardHolder} onChangeText={set("cardHolder")} />
        <Field label="شماره شبا" value={form.sheba} onChangeText={set("sheba")} autoCapitalize="characters" placeholder="IR…" />
        <View className="mb-inset">
          <Text className="mb-stack text-[15px] font-medium text-foreground">هزینه ارسال پیش‌فرض (تومان)</Text>
          <AmountInput
            label="هزینه ارسال پیش‌فرض به تومان"
            value={form.defaultShippingFee}
            onChange={(defaultShippingFee) => setForm((prev) => ({ ...prev, defaultShippingFee }))}
          />
        </View>
        <Button disabled={saving || cardWrong} className={cardWrong ? "opacity-50" : ""} onPress={() => void save()}>
          {saving ? "در حال ذخیره…" : "ذخیره تنظیمات"}
        </Button>

        <SectionTitle>بیشتر</SectionTitle>
        <View className="overflow-hidden rounded-card bg-card">
          <Link label="محصولات و قیمت‌ها" onPress={() => router.push("/products")} />
          <Link label="حریم خصوصی" onPress={() => router.push("/privacy")} last />
        </View>

        <SectionTitle>حساب کاربری</SectionTitle>
        {session?.user.email ? <Text className="mb-item text-[15px] text-muted-foreground">{session.user.email}</Text> : null}
        <Button variant="tinted" onPress={() => void signOut()}>
          خروج از حساب
        </Button>
        <View className="mt-item">
          <ConfirmButton
            label="حذف حساب و همه اطلاعات"
            confirmLabel="همه چیز حذف شود"
            armed={armed}
            onArm={() => setArmed(true)}
            onCancel={() => setArmed(false)}
            onConfirm={() => void removeAccount()}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
