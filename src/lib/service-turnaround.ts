import { printConfigs } from "./print-configs";
import { bannerTerms, turnaround } from "./service-prices";

export function serviceTurnaround(department: string, slug: string) {
  if (department !== "printing") return undefined;
  if (slug === "roll-up-banner-printing" && bannerTerms.sameDayPrinting) {
    return { label: "Same-day printing", condition: "Rush orders at an extra fee" };
  }
  const config = printConfigs[slug];
  const rush = turnaround.find(option => option.name === "Rush");
  if (!config || config.simple || !rush) return undefined;
  return { label: `Rush ${rush.duration} available`, condition: "Nairobi only · extra fee" };
}