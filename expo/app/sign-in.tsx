import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Field } from "@/components/app/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { signIn, signUp } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

function messageFor(error: unknown): string {
  const text = error instanceof Error ? error.message.toLowerCase() : "";
  if (text.includes("invalid login")) return "ایمیل یا رمز عبور درست نیست.";
  if (text.includes("not confirmed")) return "ایمیل هنوز تأیید نشده است. لینک تأیید را در ایمیل خود باز کنید.";
  if (text.includes("already registered")) return "با این ایمیل قبلاً ثبت‌نام شده است. وارد شوید.";
  if (text.includes("password")) return "رمز عبور باید قوی‌تر باشد (حداقل ۶ نویسه).";
  if (text.includes("email")) return "ایمیل را درست وارد کنید.";
  return "انجام نشد. اینترنت را بررسی کنید و دوباره تلاش کنید.";
}

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "in") {
        await signIn(email.trim(), password);
      } else {
        await signUp(email.trim(), password);
        setNotice("لینک تأیید به ایمیل شما فرستاده شد. بعد از باز کردن آن، همین‌جا وارد شوید.");
        setMode("in");
      }
    } catch (caught) {
      setError(messageFor(caught));
    } finally {
      setBusy(false);
    }
  };

  const ready = email.includes("@") && password.length >= 6;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readable,
          flexGrow: 1,
          justifyContent: "center",
          paddingHorizontal: space.margin,
          paddingTop: insets.top + space.group,
          paddingBottom: insets.bottom + space.group,
        }}
      >
        <Text className="text-[44px] font-extrabold leading-[64px] text-primary">فروش‌یار</Text>
        <Text className="mb-group text-[17px] leading-[28px] text-muted-foreground">
          فاکتور، لینک پرداخت، کد رهگیری و مشتری‌های پیج شما در یک دفتر.
        </Text>

        <Field
          label="ایمیل"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="emailAddress"
          autoComplete="email"
        />
        <Field
          label="رمز عبور"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType={mode === "in" ? "password" : "newPassword"}
          autoComplete={mode === "in" ? "current-password" : "new-password"}
          {...(mode === "up" ? { hint: "حداقل ۶ نویسه" } : {})}
        />
        {error ? <Text className="mb-item text-[15px] text-destructive">{error}</Text> : null}
        {notice ? <Text className="mb-item text-[15px] leading-[24px] text-foreground">{notice}</Text> : null}

        <Button disabled={!ready || busy} className={ready ? "" : "opacity-50"} onPress={() => void submit()}>
          {busy ? "کمی صبر کنید…" : mode === "in" ? "ورود" : "ساخت حساب"}
        </Button>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setMode(mode === "in" ? "up" : "in");
            setError("");
          }}
          className="mt-stack min-h-[44px] items-center justify-center active:opacity-60"
        >
          <Text className="text-[17px] text-primary">{mode === "in" ? "حساب ندارم، ثبت‌نام" : "حساب دارم، ورود"}</Text>
        </Pressable>
        <View className="mt-group items-center">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/privacy")}
            className="min-h-[44px] justify-center active:opacity-60"
          >
            <Text className="text-[15px] text-muted-foreground">حریم خصوصی</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
