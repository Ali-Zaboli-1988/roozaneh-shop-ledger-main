import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, PackageCheck, Truck } from "lucide-react";
import { useState } from "react";

import { faDate, faDigits, faNumber } from "@/lib/jalali";
import { claimInvoicePayment, getPublicInvoice } from "@/lib/public-invoice.functions";

const invoiceQuery = (token: string) =>
  queryOptions({
    queryKey: ["public-invoice", token],
    queryFn: async () => {
      const invoice = await getPublicInvoice({ data: { token } });
      if (!invoice) throw notFound();
      return invoice;
    },
  });

export const Route = createFileRoute("/i/$token")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(invoiceQuery(params.token)),
  head: ({ loaderData }) => {
    const title = loaderData
      ? `فاکتور ${faDigits(loaderData.number)} | ${loaderData.shop_name || "فروش‌یار"}`
      : "فاکتور | فروش‌یار";
    return {
      meta: [
        { title },
        { name: "description", content: "مشاهده فاکتور، پرداخت و پیگیری مرسوله" },
        { property: "og:title", content: title },
        { property: "og:description", content: "مشاهده فاکتور، پرداخت و پیگیری مرسوله" },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  component: InvoicePage,
  notFoundComponent: () => (
    <Shell>
      <h1 className="text-xl font-bold">این فاکتور پیدا نشد</h1>
      <p className="text-muted-foreground mt-2 leading-7">لینک را دوباره از فروشنده بگیرید.</p>
    </Shell>
  ),
  errorComponent: InvoiceError,
});

function InvoiceError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <Shell>
      <h1 className="text-xl font-bold">فاکتور باز نشد</h1>
      <p className="text-muted-foreground mt-2 leading-7">اینترنت خود را بررسی کنید و دوباره تلاش کنید.</p>
      <button
        className="bg-primary text-primary-foreground mt-6 min-h-11 rounded-xl px-6 font-bold"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        تلاش دوباره
      </button>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="bg-muted/60 min-h-screen px-4 py-10">
      <div className="bg-card mx-auto max-w-md rounded-3xl p-6 text-center shadow-sm">{children}</div>
    </main>
  );
}

const CARRIERS: Record<string, { label: string; track?: string }> = {
  post: { label: "پست", track: "https://tracking.post.ir/" },
  tipax: { label: "تیپاکس", track: "https://tipaxco.com/tracking" },
  chapar: { label: "چاپار" },
  peyk: { label: "پیک" },
  other: { label: "سایر" },
};

const STATUS: Record<string, { label: string; tone: string }> = {
  unpaid: { label: "در انتظار پرداخت", tone: "text-amber-700 border-amber-600" },
  claimed: { label: "در انتظار تأیید فروشنده", tone: "text-sky-700 border-sky-600" },
  paid: { label: "پرداخت شد", tone: "text-emerald-700 border-emerald-600" },
  cancelled: { label: "لغو شده", tone: "text-muted-foreground border-muted-foreground" },
};

function groupCard(card: string): string {
  return faDigits(card.replace(/(\d{4})(?=\d)/g, "$1 "));
}

function CopyRow({ label, value, shown }: { label: string; value: string; shown: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs">{label}</p>
        <p className="mt-1 truncate text-lg font-bold tabular-nums" dir="ltr">
          {shown}
        </p>
      </div>
      <button
        type="button"
        aria-label={`کپی ${label}`}
        className="bg-primary/10 text-primary flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold"
        onClick={() => {
          void navigator.clipboard.writeText(value).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          });
        }}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "کپی شد" : "کپی"}
      </button>
    </div>
  );
}

function InvoicePage() {
  const { token } = Route.useParams();
  const { data: invoice } = useSuspenseQuery(invoiceQuery(token));
  const queryClient = useQueryClient();
  const claim = useServerFn(claimInvoicePayment);
  const [ref, setRef] = useState("");
  const send = useMutation({
    mutationFn: () => claim({ data: { token, ref } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["public-invoice", token] }),
  });
  const status = STATUS[invoice.status] ?? { label: invoice.status, tone: "text-muted-foreground border-muted-foreground" };
  const carrier = CARRIERS[invoice.carrier];
  const sent = invoice.ship_status === "shipped" || invoice.ship_status === "delivered";

  return (
    <main className="bg-muted/60 min-h-screen px-4 py-8">
      <div className="mx-auto max-w-md">
        <header className="mb-5 text-center">
          <h1 className="text-2xl font-extrabold">{invoice.shop_name || "فاکتور فروش"}</h1>
          {invoice.instagram ? (
            <a
              className="text-muted-foreground mt-1 inline-block text-sm"
              dir="ltr"
              href={`https://instagram.com/${invoice.instagram}`}
            >
              @{invoice.instagram}
            </a>
          ) : null}
        </header>

        <section className="bg-card rounded-3xl p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-muted-foreground text-sm">فاکتور شماره</p>
              <p className="text-3xl font-extrabold tabular-nums">{faDigits(invoice.number)}</p>
              <p className="text-muted-foreground mt-1 text-sm">{faDate(invoice.created_at)}</p>
            </div>
            <span className={`-rotate-6 rounded-lg border-2 px-3 py-1.5 text-sm font-extrabold ${status.tone}`}>
              {status.label}
            </span>
          </div>
          <p className="mt-4 text-sm">
            <span className="text-muted-foreground">خریدار: </span>
            <span className="font-bold">{invoice.customer_name}</span>
          </p>

          <ul className="border-border mt-5 divide-y border-y border-dashed">
            {invoice.items.map((item, index) => (
              <li key={index} className="flex items-baseline justify-between gap-3 py-3">
                <span className="min-w-0">
                  <span className="font-medium">{item.title}</span>
                  {item.quantity > 1 ? (
                    <span className="text-muted-foreground text-sm"> × {faDigits(item.quantity)}</span>
                  ) : null}
                </span>
                <span className="shrink-0 tabular-nums">{faNumber(item.quantity * item.unit_price)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 text-sm">
            {invoice.discount > 0 ? (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">تخفیف</dt>
                <dd className="tabular-nums">{faNumber(invoice.discount)}−</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-muted-foreground">هزینه ارسال</dt>
              <dd className="tabular-nums">{invoice.shipping_fee > 0 ? faNumber(invoice.shipping_fee) : "رایگان"}</dd>
            </div>
            <div className="flex items-baseline justify-between pt-2">
              <dt className="font-bold">مبلغ قابل پرداخت</dt>
              <dd>
                <span className="text-primary text-2xl font-extrabold tabular-nums">{faNumber(invoice.total)}</span>
                <span className="text-muted-foreground mr-1 text-sm">تومان</span>
              </dd>
            </div>
          </dl>
          {invoice.note ? <p className="text-muted-foreground mt-4 text-sm leading-6">{invoice.note}</p> : null}
        </section>

        {invoice.status === "unpaid" ? (
          <section className="bg-card mt-4 rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold">پرداخت کارت به کارت</h2>
            {invoice.card_number ? (
              <div className="divide-border mt-2 divide-y">
                <CopyRow label="شماره کارت" value={invoice.card_number} shown={groupCard(invoice.card_number)} />
                {invoice.sheba ? <CopyRow label="شماره شبا" value={invoice.sheba} shown={invoice.sheba} /> : null}
              </div>
            ) : (
              <p className="text-muted-foreground mt-2 text-sm leading-6">شماره کارت را از فروشنده بپرسید.</p>
            )}
            {invoice.card_holder ? (
              <p className="text-muted-foreground mt-1 text-sm">به نام {invoice.card_holder}</p>
            ) : null}
            <form
              className="mt-5"
              onSubmit={(event) => {
                event.preventDefault();
                send.mutate();
              }}
            >
              <label className="text-sm font-medium" htmlFor="ref">
                بعد از واریز، ۴ رقم آخر کارت خودتان یا شماره پیگیری را بنویسید
              </label>
              <input
                id="ref"
                inputMode="numeric"
                dir="ltr"
                maxLength={40}
                value={ref}
                onChange={(event) => setRef(event.target.value)}
                className="border-input bg-background mt-2 min-h-12 w-full rounded-xl border px-4 text-center text-lg tabular-nums"
              />
              <button
                type="submit"
                disabled={send.isPending}
                className="bg-primary text-primary-foreground mt-3 min-h-12 w-full rounded-xl text-base font-bold disabled:opacity-60"
              >
                {send.isPending ? "در حال ثبت…" : "پرداخت کردم"}
              </button>
              {send.isError ? (
                <p className="text-destructive mt-2 text-sm">ثبت نشد. دوباره تلاش کنید.</p>
              ) : null}
            </form>
          </section>
        ) : null}

        {invoice.status === "claimed" ? (
          <section className="bg-card mt-4 rounded-3xl p-6 text-center shadow-sm">
            <h2 className="font-bold">پرداخت شما ثبت شد</h2>
            <p className="text-muted-foreground mt-2 text-sm leading-6">
              فروشنده واریز را بررسی می‌کند و بعد از تأیید، سفارش آماده ارسال می‌شود.
            </p>
          </section>
        ) : null}

        {invoice.status === "paid" ? (
          <section className="bg-card mt-4 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-3">
              {invoice.ship_status === "delivered" ? (
                <PackageCheck className="text-primary size-6" />
              ) : (
                <Truck className="text-primary size-6" />
              )}
              <h2 className="font-bold">
                {invoice.ship_status === "delivered"
                  ? "مرسوله تحویل شد"
                  : invoice.ship_status === "shipped"
                    ? `مرسوله ارسال شد${carrier ? ` با ${carrier.label}` : ""}`
                    : "سفارش در حال آماده‌سازی است"}
              </h2>
            </div>
            {sent && invoice.tracking_code ? (
              <>
                <CopyRow label="کد رهگیری" value={invoice.tracking_code} shown={invoice.tracking_code} />
                {carrier?.track ? (
                  <a
                    href={carrier.track}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-primary text-primary-foreground mt-3 flex min-h-12 items-center justify-center rounded-xl font-bold"
                  >
                    پیگیری در سایت {carrier.label}
                  </a>
                ) : null}
              </>
            ) : null}
          </section>
        ) : null}

        {invoice.invoice_footer ? (
          <p className="text-muted-foreground mt-6 text-center text-sm leading-6">{invoice.invoice_footer}</p>
        ) : null}
      </div>
    </main>
  );
}
