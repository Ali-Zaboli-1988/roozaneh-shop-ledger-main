import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

const SECTIONS = [
  {
    title: "چه اطلاعاتی نگه می‌داریم",
    body: "ایمیل حساب شما، مشخصات فروشگاه (نام، آیدی پیج، شماره کارت و شبا) و آنچه خودتان ثبت می‌کنید: مشتری‌ها با شماره و نشانی، محصولات، فاکتورها و کدهای رهگیری.",
  },
  {
    title: "چه کسی آن را می‌بیند",
    body: "فقط خود شما به اطلاعات فروشگاهتان دسترسی دارید. مشتری با لینک اختصاصی هر فاکتور فقط همان فاکتور، شماره کارت شما برای پرداخت و وضعیت ارسال را می‌بیند.",
  },
  {
    title: "برای چه استفاده می‌شود",
    body: "فقط برای صدور فاکتور، پیگیری پرداخت و ارسال، و ساختن گزارش فروش خودتان. اطلاعات شما فروخته یا برای تبلیغ استفاده نمی‌شود.",
  },
  {
    title: "حذف اطلاعات",
    body: "از تنظیمات فروشگاه می‌توانید حساب خود را حذف کنید. با حذف حساب، فروشگاه، مشتری‌ها و همه فاکتورها برای همیشه پاک می‌شود.",
  },
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group }}
    >
      {SECTIONS.map((section) => (
        <Text key={section.title} className="mb-margin text-[17px] leading-[30px] text-foreground">
          <Text className="text-[17px] font-bold text-foreground">{section.title}{"\n"}</Text>
          {section.body}
        </Text>
      ))}
    </ScrollView>
  );
}
