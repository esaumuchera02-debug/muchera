import documents from "@/assets/catalog-documents.jpg";
import stationery from "@/assets/catalog-stationery.jpg";
import marketing from "@/assets/catalog-marketing.jpg";
import accessories from "@/assets/catalog-accessories.jpg";
import { serviceCatalog } from "./service-catalog";

export const catalogGroups = ["Books & Publishing", "Bulk & Documents", "Stationery", "Marketing & Branding", "Stickers & Labels", "Phone Accessories", "Graphic Design", "Video & Motion"] as const;
export type CatalogGroup = typeof catalogGroups[number];
export function serviceGroup(service: typeof serviceCatalog[number]): CatalogGroup {
  if (service.department === "design") return "Graphic Design";
  if (service.department === "motion") return "Video & Motion";
  if (["book-printing-and-binding", "training-manuals", "church-hymn-books-printing", "coffee-table-books"].includes(service.slug)) return "Books & Publishing";
  if (service.slug === "phone-accessories") return "Phone Accessories";
  if (service.slug === "stickers-labels") return "Stickers & Labels";
  if (["business-card-printing", "envelopes", "certificates", "letterheads", "wedding-card-printing"].includes(service.slug)) return "Stationery";
  if (["roll-up-banner-printing", "flyer-printing", "poster-printing", "brochures", "campaign-printing", "corporate-branding", "custom-printing", "print-bundles-and-packages"].includes(service.slug)) return "Marketing & Branding";
  return "Bulk & Documents";
}
export const groupImages: Partial<Record<CatalogGroup, string>> = { "Books & Publishing": documents, "Bulk & Documents": documents, "Stationery": stationery, "Marketing & Branding": marketing, "Stickers & Labels": marketing, "Phone Accessories": accessories };
export const accessoryTypes = ["Phone Chargers", "Earbuds & Earphones", "Screen Protectors", "Phone Cases", "Charging Cables", "Oraimo Accessories", "Other Mobile Accessories"];