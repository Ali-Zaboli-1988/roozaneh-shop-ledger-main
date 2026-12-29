import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ConfirmButton, Field, LoadError, SkeletonRows } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { createCustomer, deleteCustomer, getCustomer, updateCustomer } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

const EMPTY = { name: "", phone: "", instagram: "", city: "", address: "", postalCode: "", note: "" };

export default function CustomerEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [armed, setArmed] = useState(false);
  const seeded = useRef(false);
  const existing = useApi(async () => (id ? (await getCustomer({ id })).customer : null), id ?? "");

  useEffect(() => {
    const customer = existing.data;
    if (!customer || seeded.current) return;
    seeded.current = true;
    setForm({
      name: customer.name,
      phone: customer.phone,
      instagram: customer.instagram,
      city: customer.city,
      address: customer.address,
      postalCode: customer.postalCode,
      note: customer.note,
    });
  }, [existing.data]);

  const set = (key: keyof typeof EMPTY) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    if (!form.name.trim() || saving) return;
    setSaving(true);
    try {
      if (id) await updateCustomer({ id, ...form });
      else await createCustomer(form);
      router.back();
    } catch {
      toast.show({ message: "ذخیره نشد. دوباره تلاش کنید." });
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!id) return;
    try {
      await deleteCustomer({ id });
      router.dismissTo("/(tabs)/customers");
    } catch {
      toast.show({ message: "حذف نشد. دوباره تلاش کنید." });
    }
  };

  if (id && !existing.data) {
    return (
      <View className="flex-1 bg-background p-margin">
        {existing.loading ? <SkeletonRows count={5} /> : null}
        {existing.failed ? <LoadError what="مشتری" onRetry={() => void existing.reload()} /> : null}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <Stack.Screen options={{ title: id ? "ویرایش مشتری" : "مشتری جدید" }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group }}
      >
        <Field label="نام و نام خانوادگی" value={form.name} onChangeText={set("name")} autoFocus={!id} textContentType="name" />
        <Field
          label="شماره موبایل"
          value={form.phone}
          onChangeText={set("phone")}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          placeholder="۰۹۱۲…"
        />
        <Field
          label="آیدی اینستاگرام"
          value={form.instagram}
          onChangeText={set("instagram")}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="بدون @"
        />
        <Field label="شهر" value={form.city} onChangeText={set("city")} textContentType="addressCity" />
        <Field label="نشانی" value={form.address} onChangeText={set("address")} multiline textContentType="fullStreetAddress" />
        <Field
          label="کد پستی"
          value={form.postalCode}
          onChangeText={set("postalCode")}
          keyboardType="number-pad"
          textContentType="postalCode"
        />
        <Field label="یادداشت" value={form.note} onChangeText={set("note")} multiline hint="فقط شما این یادداشت را می‌بینید." />
        <Button disabled={!form.name.trim() || saving} className={form.name.trim() ? "" : "opacity-50"} onPress={() => void save()}>
          {saving ? "در حال ذخیره…" : "ذخیره"}
        </Button>
        {id ? (
          <View className="mt-group">
            <ConfirmButton
              label="حذف مشتری"
              confirmLabel="حذف شود"
              armed={armed}
              onArm={() => setArmed(true)}
              onCancel={() => setArmed(false)}
              onConfirm={() => void remove()}
            />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
