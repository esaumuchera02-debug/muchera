import { createFileRoute } from "@tanstack/react-router";
import { handleStkCallback } from "@/lib/mpesa.server";

const MAX_CALLBACK_BYTES = 64 * 1024;

async function readBoundedBody(request: Request): Promise<string> {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_CALLBACK_BYTES) throw new Error("Callback payload is too large");
  if (!request.body) throw new Error("Callback payload is empty");

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_CALLBACK_BYTES) {
        await reader.cancel();
        throw new Error("Callback payload is too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(body);
}

export const Route = createFileRoute("/api/mpesa/callback")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const raw = await readBoundedBody(request);
          if (!raw) return Response.json({ ResultCode: 1, ResultDesc: "Invalid callback payload" }, { status: 400 });
          let payload: unknown;
          try {
            payload = JSON.parse(raw);
          } catch {
            return Response.json({ ResultCode: 1, ResultDesc: "Invalid callback JSON" }, { status: 400 });
          }
          await handleStkCallback(payload);
          return Response.json({ ResultCode: 0, ResultDesc: "Callback received" });
        } catch (error) {
          const tooLarge = error instanceof Error && error.message === "Callback payload is too large";
          console.error("[M-PESA callback] Processing failed.", {
            errorType: error instanceof Error ? error.name : "unknown",
          });
          return Response.json(
            { ResultCode: 1, ResultDesc: tooLarge ? "Callback payload is too large" : "Callback processing failed" },
            { status: tooLarge ? 413 : 500 },
          );
        }
      },
    },
  },
});
