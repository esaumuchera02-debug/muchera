import type { StudioService } from "./service-catalog";

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function matchesService(service: StudioService, query: string) {
  const text = normalize([service.name, service.slug, service.description, ...service.features].join(" "));
  return normalize(query).split(" ").filter(Boolean).every(word => text.includes(word));
}