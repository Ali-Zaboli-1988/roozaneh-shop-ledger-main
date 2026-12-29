import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Platform, Pressable, View, type TextInputProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { faDate, faDigits, faNumber, parseAmount } from "@/lib/fa";
import { invoiceState, useTones, type InvoiceState } from "@/lib/status";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Padding for a tab screen's scroll content: under the status bar, clear of the tab bar and the create button. */
export function useTabPadding() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return {
    paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
    paddingBottom: clearance + (Platform.OS === "android" ? 96 : space.group),
  };
}

export function ScreenTitle({ children, trailing }: { children: string; trailing?: ReactNode }) {
  return (
    <View className="mb-item flex-row items-center justify-between">
      <Text accessibilityRole="header" className="flex-1 text-[28px] font-extrabold leading-[40px] text-foreground">
        {children}
      </Text>
      {trailing}
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="mb-item mt-group text-[15px] font-bold text-muted-foreground">
      {children}
    </Text>
  );
}

export function Icon({ name, size = 22, color }: { name: string; size?: number; color?: string }) {
  const c = useThemeColors();
  return <SymbolView {...symbolProps(name as Parameters<typeof symbolProps>[0])} size={size} tintColor={color ?? c.foreground} />;
}

export function IconButton({ name, label, onPress, color }: { name: string; label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control active:bg-secondary"
    >
      <Icon name={name} color={color} />
    </Pressable>
  );
}

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View className="mb-inset">
      <Text className="mb-stack text-[15px] font-medium text-foreground">{label}</Text>
      <Input accessibilityLabel={label} {...props} />
      {hint ? <Text className="mt-inline text-[13px] text-muted-foreground">{hint}</Text> : null}
    </View>
  );
}

/** An amount in Tomans, shown with Persian digits and separators while it is typed. */
export function AmountInput({
  value,
  onChange,
  label,
  className,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  className?: string;
}) {
  return (
    <Input
      accessibilityLabel={label}
      keyboardType="number-pad"
      placeholder="۰"
      value={value ? faNumber(value) : ""}
      onChangeText={(text) => onChange(parseAmount(text))}
      className={className}
    />
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      className={cn(
        "min-h-[44px] items-center justify-center rounded-full px-inset active:opacity-70",
        selected ? "bg-primary" : "bg-secondary",
      )}
    >
      <Text className={cn("text-[15px]", selected ? "font-bold text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

/** The app's mark: an invoice's state as a tilted rubber stamp. */
export function Stamp({ state, large }: { state: InvoiceState; large?: boolean }) {
  const tones = useTones();
  const color = tones[state.tone];
  return (
    <View
      accessibilityLabel={state.label}
      style={{
        borderColor: color,
        borderWidth: large ? 2.5 : 2,
        borderRadius: 8,
        paddingHorizontal: large ? 14 : 10,
        paddingVertical: large ? 6 : 3,
        transform: [{ rotate: "-6deg" }],
      }}
    >
      <Text className={cn("font-extrabold", large ? "text-[17px]" : "text-[13px]")} style={{ color }}>
        {state.label}
      </Text>
    </View>
  );
}

export interface InvoiceRowData {
  id: string;
  number: number;
  customerName: string;
  status: string;
  shipStatus: string;
  total: number;
  createdAt: string;
}

export function InvoiceRow({ invoice, last }: { invoice: InvoiceRowData; last?: boolean }) {
  const tones = useTones();
  const state = invoiceState(invoice);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`فاکتور ${faDigits(invoice.number)}، ${invoice.customerName}، ${faNumber(invoice.total)} تومان، ${state.label}`}
      onPress={() => router.push({ pathname: "/invoice/[id]", params: { id: invoice.id } })}
      className="active:bg-secondary"
    >
      <View className="min-h-[68px] flex-row items-center gap-item px-inset py-item">
        <View className="flex-1">
          <Text numberOfLines={1} className="text-[17px] font-bold text-foreground">
            {invoice.customerName}
          </Text>
          <Text className="mt-inline text-[13px] text-muted-foreground">
            شماره {faDigits(invoice.number)} · {faDate(invoice.createdAt, true)}
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-[17px] font-bold text-foreground">{faNumber(invoice.total)}</Text>
          <Text className="mt-inline text-[13px] font-bold" style={{ color: tones[state.tone] }}>
            {state.label}
          </Text>
        </View>
      </View>
      {last ? null : <View className="ms-inset h-hairline bg-border" />}
    </Pressable>
  );
}

export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <View className="gap-item" accessibilityLabel="در حال بارگذاری">
      {Array.from({ length: count }, (_, index) => (
        <View key={index} className="h-[68px] rounded-card bg-muted" />
      ))}
    </View>
  );
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-center gap-item rounded-card bg-card p-margin">
      <Text className="text-center text-[17px] font-bold text-foreground">{what} بارگذاری نشد</Text>
      <Text className="text-center text-[15px] text-muted-foreground">اینترنت را بررسی کنید و دوباره تلاش کنید.</Text>
      <Button variant="tinted" onPress={onRetry}>
        تلاش دوباره
      </Button>
    </View>
  );
}

/** A destructive action that asks once more in place before it runs. */
export function ConfirmButton({
  label,
  confirmLabel,
  armed,
  onArm,
  onCancel,
  onConfirm,
}: {
  label: string;
  confirmLabel: string;
  armed: boolean;
  onArm: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!armed) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onArm}
        className="min-h-[44px] items-center justify-center rounded-control active:bg-secondary"
      >
        <Text className="text-[17px] text-destructive">{label}</Text>
      </Pressable>
    );
  }
  return (
    <View className="flex-row gap-item">
      <Pressable
        accessibilityRole="button"
        onPress={onCancel}
        className="min-h-[44px] flex-1 items-center justify-center rounded-control bg-secondary active:opacity-70"
      >
        <Text className="text-[17px] text-foreground">انصراف</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={onConfirm}
        className="min-h-[44px] flex-1 items-center justify-center rounded-control bg-destructive active:opacity-80"
      >
        <Text className="text-[17px] font-bold text-destructive-foreground">{confirmLabel}</Text>
      </Pressable>
    </View>
  );
}

export function Avatar({ name }: { name: string }) {
  return (
    <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary/15">
      <Text className="text-[17px] font-bold text-primary">{name.trim().charAt(0) || "؟"}</Text>
    </View>
  );
}
