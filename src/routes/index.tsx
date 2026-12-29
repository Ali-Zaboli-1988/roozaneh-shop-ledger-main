import { createFileRoute } from "@tanstack/react-router";

// No og:image here: serve-time hosting injects the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "فروش‌یار | ابزار فروش پیج‌های اینستاگرامی" },
      { name: "description", content: "صدور فاکتور و لینک پرداخت، پیگیری مرسوله، لیست مشتری‌ها و گزارش فروش در یک اپ." },
      { property: "og:title", content: "فروش‌یار | ابزار فروش پیج‌های اینستاگرامی" },
      { property: "og:description", content: "صدور فاکتور و لینک پرداخت، پیگیری مرسوله، لیست مشتری‌ها و گزارش فروش در یک اپ." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

// The seller works in the phone app; this site only serves the invoice links customers open.
function Index() {
  return (
    <main className="bg-background flex min-h-screen items-center justify-center px-6">
      <div className="max-w-md text-center">
        <p className="text-primary text-4xl font-extrabold">فروش‌یار</p>
        <h1 className="text-foreground mt-4 text-xl font-bold">ابزار فروش پیج‌های اینستاگرامی</h1>
        <p className="text-muted-foreground mt-3 leading-7">
          فروشنده‌ها فاکتور را در اپ فروش‌یار می‌سازند و لینک آن را برای مشتری می‌فرستند. اگر لینک فاکتور دارید، همان را
          باز کنید.
        </p>
      </div>
    </main>
  );
}
