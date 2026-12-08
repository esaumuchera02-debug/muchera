import { createFileRoute } from "@tanstack/react-router";
import { handleStkCallback } from "@/lib/mpesa.server";

export const Route = createFileRoute("/api/mpesa/callback")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const payload = await request.json();
          await handleStkCallback(payload);
          return Response.json({ ResultCode: 0, ResultDesc: "Callback received" });
        } catch (error) {
          console.error("[M-PESA callback] Processing failed:", error);
          return Response.json({ ResultCode: 1, ResultDesc: "Callback processing failed" }, { status: 500 });
        }
      },
    },
  },
});
