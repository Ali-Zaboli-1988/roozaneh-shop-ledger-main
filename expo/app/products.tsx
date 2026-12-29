import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AmountInput, IconButton, LoadError, SkeletonRows } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createProduct, deleteProduct, listProducts, updateProduct } from "@/lib/api.gen";
import { faNumber } from "@/lib/fa";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

export default function ProductsScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { data, failed, loading, reload } = useApi(async () => (await listProducts()).products);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState(0);
  const [saving, setSaving] = useState(false);
  const products = data ?? [];

  const reset = () => {
    setEditing(null);
    setName("");
    setPrice(0);
  };

  const save = async () => {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      if (editing) await updateProduct({ id: editing, name: name.trim(), price });
      else await createProduct({ name: name.trim(), price });
      reset();
      await reload();
    } catch {
      toast.show({ message: "ذخیره نشد. دوباره تلاش کنید." });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (product: { id: string; name: string; price: number }) => {
    try {
      await deleteProduct({ id: product.id });
      if (editing === product.id) reset();
      await reload();
      toast.show({
        message: `«${product.name}» حذف شد`,
        action: {
          label: "برگرداندن",
          onPress: () => void createProduct({ name: product.name, price: product.price }).then(reload),
        },
      });
    } catch {
      toast.show({ message: "حذف نشد. دوباره تلاش کنید." });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        data={products}
        keyExtractor={(product) => product.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group }}
        ListHeaderComponent={
          <View className="mb-group gap-item rounded-card bg-card p-inset">
            <Text className="text-[15px] font-bold text-muted-foreground">{editing ? "ویرایش محصول" : "محصول جدید"}</Text>
            <Input accessibilityLabel="نام محصول" placeholder="نام محصول" value={name} onChangeText={setName} />
            <View className="flex-row items-center gap-item">
              <AmountInput label="قیمت به تومان" value={price} onChange={setPrice} className="flex-1" />
              <Text className="text-[15px] text-muted-foreground">تومان</Text>
            </View>
            <Button disabled={!name.trim() || saving} className={name.trim() ? "" : "opacity-50"} onPress={() => void save()}>
              {editing ? "ذخیره تغییر" : "افزودن محصول"}
            </Button>
            {editing ? (
              <Button variant="ghost" onPress={reset}>
                انصراف
              </Button>
            ) : null}
            {loading && !data ? <SkeletonRows count={3} /> : null}
            {failed && !data ? <LoadError what="محصولات" onRetry={() => void reload()} /> : null}
          </View>
        }
        ListEmptyComponent={
          data ? (
            <Text className="text-center text-[15px] leading-[24px] text-muted-foreground">
              محصول‌های پرفروش را اینجا ثبت کنید تا موقع صدور فاکتور با یک لمس اضافه شوند.
            </Text>
          ) : undefined
        }
        renderItem={({ item, index }) => (
          <View
            className={
              products.length === 1
                ? "overflow-hidden rounded-card bg-card"
                : index === 0
                  ? "overflow-hidden rounded-t-card bg-card"
                  : index === products.length - 1
                    ? "overflow-hidden rounded-b-card bg-card"
                    : "bg-card"
            }
          >
            <View className="min-h-[60px] flex-row items-center">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`ویرایش ${item.name}`}
                onPress={() => {
                  setEditing(item.id);
                  setName(item.name);
                  setPrice(item.price);
                }}
                className="min-h-[60px] flex-1 flex-row items-center gap-item ps-inset active:opacity-60"
              >
                <Text numberOfLines={1} className="flex-1 text-[17px] text-foreground">
                  {item.name}
                </Text>
                <Text className="text-[17px] font-bold text-foreground">{faNumber(item.price)}</Text>
              </Pressable>
              <IconButton name="trash" label={`حذف ${item.name}`} color={c.mutedForeground} onPress={() => void remove(item)} />
            </View>
            {index === products.length - 1 ? null : <View className="ms-inset h-hairline bg-border" />}
          </View>
        )}
      />
    </KeyboardAvoidingView>
  );
}
