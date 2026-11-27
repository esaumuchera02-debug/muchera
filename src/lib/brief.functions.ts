import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { serviceCatalog } from "./service-catalog";

export type BriefResult = { ok: true; brief: { department: string; slug: string; serviceName: string; reason: string; title: string; summary: string; goals: string[]; deliverables: string[]; questions: string[] } } | { ok: false; error: string };

export const draftBrief = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ description: z.string().trim().min(15).max(2000) }).parse(d))
  .handler(async ({ data }): Promise<BriefResult> => {
    const services = serviceCatalog.filter(s => s.slug !== "phone-accessories");
    const list = services.map(s => `${s.department}/${s.slug}: ${s.name} — ${s.description}`).join("\n");
    const str = { type: "string" } as const, arr = { type: "array", items: str } as const;
    try {
      const res = await generateResponse({
        model: "openai/gpt-6.1-sol",
        instructions: `You help prospective clients of MUCHERA ORIGIN, a Nairobi creative studio. Pick the single best service from this list (use the exact department/slug key) and write a concise project brief. Never invent prices, dates or facts the client did not give; put unknowns into questions.\n${list}`,
        input: [{ role: "user", content: data.description }],
        text: { format: { type: "json_schema", name: "brief", strict: true, schema: { type: "object", additionalProperties: false, required: ["service", "reason", "title", "summary", "goals", "deliverables", "questions"], properties: { service: str, reason: str, title: str, summary: str, goals: arr, deliverables: arr, questions: arr } } } },
      });
      const text = res.output.flatMap(o => o.type === "message" ? o.content : []).map(c => c.type === "output_text" ? c.text : "").join("");
      const p = JSON.parse(text) as { service: string; reason: string; title: string; summary: string; goals: string[]; deliverables: string[]; questions: string[] };
      const [dep, slug] = p.service.split("/");
      const svc = services.find(s => s.department === dep && s.slug === slug);
      if (!svc) return { ok: false, error: "We couldn't match a service. Please add a little more detail." };
      return { ok: true, brief: { department: svc.department, slug: svc.slug, serviceName: svc.name, reason: p.reason, title: p.title, summary: p.summary, goals: p.goals, deliverables: p.deliverables, questions: p.questions } };
    } catch (e) {
      console.error("draftBrief failed", e instanceof GatewayError ? { code: e.code, ids: e.ids } : e);
      return { ok: false, error: "The brief assistant is unavailable right now. Please try again shortly or message us on WhatsApp." };
    }
  });
