import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PRODUCT_COLUMNS, Product, ProductInput, toProduct } from "@/lib/api-schemas/shop";

export const Route = createFileRoute("/api/public/products")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProducts",
        output: z.object({ products: z.array(Product) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("products")
            .select(PRODUCT_COLUMNS)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(300);
          if (error) throw error;
          return { products: data.map(toProduct) };
        },
      }),
      apiPost({
        name: "createProduct",
        input: ProductInput,
        output: Product,
        handler: async ({ input, supabase, userId }) => {
          const ensured = await supabase.from("profiles").upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });
          if (ensured.error) throw ensured.error;
          const { data, error } = await supabase.from("products").insert(input).select(PRODUCT_COLUMNS).single();
          if (error) throw error;
          return toProduct(data);
        },
      }),
    ),
  },
});
