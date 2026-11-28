import { z } from "zod";
import { serviceCatalog } from "./service-catalog";

export const briefInput = z.object({ description: z.string().trim().min(15).max(2000) });
export const briefOutput = z.object({
  service: z.string(), reason: z.string().min(1), title: z.string().min(1), summary: z.string().min(1),
  goals: z.array(z.string()).max(10), deliverables: z.array(z.string()).max(10), questions: z.array(z.string()).max(10),
});

export function resolveBrief(input: unknown) {
  const parsed = briefOutput.parse(input);
  const service = serviceCatalog.find(s => `${s.department}/${s.slug}` === parsed.service && s.slug !== "phone-accessories");
  if (!service) throw new Error("Unknown recommended service");
  return { ...parsed, department: service.department, slug: service.slug, serviceName: service.name };
}

export type ProjectBrief = ReturnType<typeof resolveBrief>;
export function briefMessage(brief: ProjectBrief) {
  return `Hi Muchera, here's my project brief.\n\nService: ${brief.serviceName}\n${brief.title}\n${brief.summary}\n\nGoals:\n- ${brief.goals.join("\n- ")}\n\nDeliverables:\n- ${brief.deliverables.join("\n- ")}\n\nQuestions to confirm:\n- ${brief.questions.join("\n- ")}`;
}