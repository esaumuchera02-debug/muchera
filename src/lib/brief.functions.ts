import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { serviceCatalog } from "./service-catalog";
import { briefInput, resolveBrief, type ProjectBrief } from "./project-brief";
import { isVerifiedSupabaseUser } from "./verified-supabase-user";

export type BriefResult = { ok: true; brief: ProjectBrief } | { ok: false; error: string };

export const draftBrief = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => briefInput.parse(d))
  .handler(async ({ data, context }): Promise<BriefResult> => {
    // The generated middleware validates this bearer JWT and creates a
    // stateless Supabase client. Pass the JWT explicitly: getUser() without
    // it would try to read a persisted session, which this client does not keep.
    const authorization = getRequest().headers.get("authorization");
    const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) throw new Error("Unauthorized");

    const { data: authData, error: authError } = await context.supabase.auth.getUser(token);
    if (authError || !isVerifiedSupabaseUser(authData.user)) {
      throw new Error("A verified account is required to use the brief assistant. Please confirm your email and sign in again.");
    }

    const services = serviceCatalog.filter(s => s.slug !== "phone-accessories");
    const list = services.map(s => `${s.department}/${s.slug}: ${s.name} — ${s.description}`).join("\\n");
    const str = { type: "string" } as const, arr = { type: "array", items: str } as const;
    try {
      const res = await generateResponse({
        model: "openai/gpt-6.1-sol",
        instructions: `You help prospective clients of MUCHERA ORIGIN, a Nairobi creative studio. Pick the single best service from this list (use the exact department/slug key) and write a concise project brief. Never invent prices, dates or facts the client did not give; put unknowns into questions.\\n${list}`,
        input: [{ role: "user", content: data.description }],
        text: { format: { type: "json_schema", name: "brief", strict: true, schema: { type: "object", additionalProperties: false, required: ["service", "reason", "title", "summary", "goals", "deliverables", "questions"], properties: { service: str, reason: str, title: str, summary: str, goals: arr, deliverables: arr, questions: arr } } } },
      });
      const text = res.output.flatMap(o => o.type === "message" ? o.content : []).map(c => c.type === "output_text" ? c.text : "").join("");
      return { ok: true, brief: resolveBrief(JSON.parse(text)) };
    } catch (e) {
      console.error("draftBrief failed", e instanceof GatewayError ? { code: e.code, ids: e.ids } : e);
      return { ok: false, error: "The brief assistant is unavailable right now. Please try again shortly or message us on WhatsApp." };
    }
  });
