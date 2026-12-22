import { createFileRoute } from "@tanstack/react-router";
import { handleStkCallback } from "@/lib/mpesa.server";

export const Route = createFileRoute("/api/mpesa/callback")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const declaredLength = Number(request.headers.get("content-length") || 0);
          if (declaredLength > 65536) {
            return Response.json({ ResultCode: 1, ResultDesc: "Callback payload is too large" }, { status: 413 });
          }
          const raw = await request.text();
          if (!raw || raw.length > 65536) {
            return Response.json({ ResultCode: 1, ResultDesc: "Invalid callback payload" }, { status: 400 });
          }
          let payload: unknown;
          try {
            payload = JSON.parse(raw);
          } catch {
            return Response.json({ ResultCode: 1, ResultDesc: "Invalid callback JSON" }, { status: 400 });
          }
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
