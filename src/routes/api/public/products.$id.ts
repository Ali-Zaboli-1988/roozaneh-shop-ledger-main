import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { PRODUCT_COLUMNS, Product, ProductInput, toProduct } from "@/lib/api-schemas/shop";

export const Route = createFileRoute("/api/public/products/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateProduct",
        input: ProductInput.partial().extend({ id: z.uuid() }),
        output: Product,
        handler: async ({ input, supabase }) => {
          const { id, ...rest } = input;
          const { data, error } = await supabase
            .from("products")
            .update(withoutUndefined(rest))
            .eq("id", id)
            .select(PRODUCT_COLUMNS)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Product not found");
          return toProduct(data);
        },
      }),
      apiDelete({
        name: "deleteProduct",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.from("products").delete().eq("id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
