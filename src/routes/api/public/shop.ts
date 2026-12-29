import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers, apiPut } from "@/lib/api-route";
import { PROFILE_COLUMNS, Shop, ShopInput, latinDigits, toShop } from "@/lib/api-schemas/shop";

export const Route = createFileRoute("/api/public/shop")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getShop",
        output: Shop,
        handler: async ({ supabase, userId }) => {
          const found = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", userId).maybeSingle();
          if (found.error) throw found.error;
          if (found.data) return toShop(found.data);
          // A seller's first visit: their shop starts empty and is filled in from Settings.
          const made = await supabase.from("profiles").insert({ id: userId }).select(PROFILE_COLUMNS).single();
          if (made.error) throw made.error;
          return toShop(made.data);
        },
      }),
      apiPut({
        name: "updateShop",
        input: ShopInput,
        output: Shop,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .upsert({
              id: userId,
              shop_name: input.shopName,
              instagram: input.instagram.replace(/^@/, ""),
              phone: latinDigits(input.phone),
              card_number: latinDigits(input.cardNumber).replace(/\D/g, ""),
              card_holder: input.cardHolder,
              sheba: latinDigits(input.sheba).replace(/\s/g, "").toUpperCase(),
              default_shipping_fee: input.defaultShippingFee,
              invoice_footer: input.invoiceFooter,
            })
            .select(PROFILE_COLUMNS)
            .single();
          if (error) throw error;
          return toShop(data);
        },
      }),
    ),
  },
});
