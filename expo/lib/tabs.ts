import type { TabAction } from "@/components/tab-action-shared";

// The app's places, defined once for the phones' native tab bar and the web bar.
export const tabs = [
  { name: "index", title: "امروز", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  {
    name: "invoices",
    title: "فاکتورها",
    sf: { default: "doc.text", selected: "doc.text.fill" },
    md: "receipt_long",
    web: "receipt_long",
  },
  { name: "customers", title: "مشتری‌ها", sf: { default: "person.2", selected: "person.2.fill" }, md: "group", web: "group" },
  {
    name: "reports",
    title: "گزارش",
    sf: { default: "chart.bar", selected: "chart.bar.fill" },
    md: "bar_chart",
    web: "bar_chart",
  },
] as const;

export const tabAction: TabAction = {
  title: "فاکتور جدید",
  sf: "plus",
  md: "add",
  web: "add",
  href: "/invoice/new",
};
