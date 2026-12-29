import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers, apiPost } from "@/lib/api-route";

const Done = z.object({ ok: z.boolean() });

export const Route = createFileRoute("/api/public/samples")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addSampleData",
        output: Done,
        handler: async ({ supabase }) => {
          const { error } = await supabase.rpc("add_sample_data");
          if (error) throw error;
          return { ok: true };
        },
      }),
      apiDelete({
        name: "clearSampleData",
        output: Done,
        handler: async ({ supabase }) => {
          const { error } = await supabase.rpc("clear_sample_data");
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
