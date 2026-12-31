import { describe, expect, it } from "vitest";
import { enquirySchema, validateFiles, whatsappEnquiry } from "@/lib/enquiry-schema";
import { serviceCatalog } from "@/lib/service-catalog";
const base = { name: "Client", email: "client@example.com", phone: "+254769938095" };
const printing = { ...base, department: "printing", serviceSlug: "flyer-printing", details: { product: "Flyers", quantity: 200, size: "A5", finishing: "Matte", fulfilment: "collection" } };
describe("Service enquiries", () => {
  it("keeps the original services and full reference catalogue uniquely accessible", () => {
    expect(serviceCatalog).toHaveLength(46);
    expect(new Set(serviceCatalog.map(s => `${s.department}/${s.slug}`)).size).toBe(46);
    for (const slug of ["roll-up-banner-printing", "book-printing-and-binding", "training-manuals", "church-hymn-books-printing", "coffee-table-books", "bulk-printing", "bulk-photocopying", "photocopying", "a3-printing", "photo-printing", "envelopes", "certificates", "letterheads", "brochures", "campaign-printing", "corporate-branding", "stickers-labels", "phone-accessories"]) {
      expect(serviceCatalog.some(s => s.department === "printing" && s.slug === slug)).toBe(true);
    }
  });
  it("includes UGC Video Content in the motion enquiry flow", () => {
    expect(serviceCatalog.some(s => s.department === "motion" && s.slug === "ugc-video-content")).toBe(true);
    const value = { ...base, department: "motion", serviceSlug: "ugc-video-content", details: { videoType: "Product demonstration", duration: "30–60 seconds", platform: "TikTok and Instagram Reels", requirements: "On-camera creator, strong opening hook and captions", deadline: "2027-01-15", rawFootageLink: "https://drive.google.com/file" } };
    const parsed = enquirySchema.safeParse(value);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      const message = new URL(whatsappEnquiry(parsed.data, [], "ugc-reference")).searchParams.get("text") ?? "";
      expect(message).toContain("UGC Video Content");
      expect(message).toContain("Product demonstration");
      expect(message).toContain("Raw footage link: https://drive.google.com/file");
    }
  });
  it("validates printing specifications without requiring a fixed price", () => {
    expect(enquirySchema.safeParse(printing).success).toBe(true);
    expect(enquirySchema.safeParse({ ...printing, details: { ...printing.details, quantity: "" } }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...printing, details: { ...printing.details, size: "" } }).success).toBe(false);
  });
  it("requires a delivery location only for delivery", () => {
    expect(enquirySchema.safeParse({ ...printing, details: { ...printing.details, fulfilment: "delivery" } }).success).toBe(false);
  });
  it("requires design project details and deadline", () => {
    const value = { ...base, department: "design", serviceSlug: "logo-design", details: { category: "Logo", description: "A new studio logo", style: "Minimal", deadline: "2026-12-01" } };
    expect(enquirySchema.safeParse(value).success).toBe(true);
    expect(enquirySchema.safeParse({ ...value, details: { ...value.details, description: "" } }).success).toBe(false);
  });
  it("requires motion platform, duration and editing requirements", () => {
    const value = { ...base, department: "motion", serviceSlug: "reels-editing", details: { videoType: "Reel", duration: "30 seconds", platform: "Instagram", requirements: "Captions", deadline: "2026-12-01" } };
    expect(enquirySchema.safeParse(value).success).toBe(true);
    expect(enquirySchema.safeParse({ ...value, details: { ...value.details, platform: "" } }).success).toBe(false);
  });
  it("accepts the expanded design package, turnaround, deliverables and asset links", () => {
    const value = { ...base, department: "design", serviceSlug: "logo-design", details: { category: "Logo", description: "A new studio logo", style: "Minimal & modern", deadline: "2026-12-01", packageType: "multi_asset_pack", turnaround: "urgent", designDeliverables: ["print_ready", "editable_sources"], projectLinks: "https://drive.google.com/file", brandAssetsLink: "https://figma.com/file" } };
    const parsed = enquirySchema.safeParse(value);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.details).toMatchObject({ packageType: "multi_asset_pack", turnaround: "urgent", designDeliverables: ["print_ready", "editable_sources"] });
  });
  it("validates a dedicated Web Development brief without requiring graphic-design fields", () => {
    const value = { ...base, department: "design", serviceSlug: "website-design-development", details: { website: { websiteType: "Business website", scope: "new", pages: "Home, About, Services, Contact", features: ["contact_form", "booking", "seo_analytics"], designDirection: "Use my existing brand", contentStatus: "partial", domainHosting: "need", targetLaunchDate: "2027-01-15" }, packageType: "multi_asset_pack", turnaround: "standard", references: "https://example.com", projectLinks: "https://drive.google.com/file" } };
    const parsed = enquirySchema.safeParse(value);
    expect(parsed.success).toBe(true);
    if (parsed.success && "website" in parsed.data.details) {
      expect(parsed.data.details.website).toMatchObject({ websiteType: "Business website", scope: "new", features: ["contact_form", "booking", "seo_analytics"], targetLaunchDate: "2027-01-15" });
      const message = new URL(whatsappEnquiry(parsed.data, [], "web-reference")).searchParams.get("text") ?? "";
      expect(message).toContain("Website type: Business website");
      expect(message).toContain("Website features: contact_form, booking, seo_analytics");
      expect(message).toContain("Target launch date: 2027-01-15");
    }
  });
  it("requires the dedicated website brief only for the Web Development service", () => {
    const incomplete = { ...base, department: "design", serviceSlug: "website-design-development", details: { packageType: "single_project", turnaround: "standard" } };
    expect(enquirySchema.safeParse(incomplete).success).toBe(false);
    const design = { ...base, department: "design", serviceSlug: "logo-design", details: { category: "Logo", description: "A new studio logo", style: "Minimal", deadline: "2027-01-15" } };
    expect(enquirySchema.safeParse(design).success).toBe(true);
  });
  it("accepts motion duration, format, add-ons and large footage links", () => {
    const value = { ...base, department: "motion", serviceSlug: "reels-editing", details: { videoType: "Reel", duration: "30–60s", format: "9:16", platform: "Instagram", requirements: "Captions", deadline: "2026-12-01", packageType: "ongoing_monthly", turnaround: "standard", addOns: ["captions", "colour_grading"], rawFootageLink: "https://drive.google.com/file", projectLinks: "https://frame.io/project" } };
    const parsed = enquirySchema.safeParse(value);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.details).toMatchObject({ format: "9:16", addOns: ["captions", "colour_grading"], packageType: "ongoing_monthly" });
  });
  it("rejects invalid contact details and unsafe reference links", () => {
    expect(enquirySchema.safeParse({ ...printing, email: "invalid" }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...base, department: "design", serviceSlug: "logo-design", details: { category: "Logo", description: "Brief", style: "Minimal", deadline: "2026-12-01", references: "javascript:alert(1)" } }).success).toBe(false);
  });
  it("puts service details and enquiry reference in the WhatsApp message", () => {
    const url = new URL(whatsappEnquiry(enquirySchema.parse(printing), ["artwork.pdf"], "test-reference"));
    expect(url.pathname).toBe("/254769938095");
    const message = url.searchParams.get("text");
    expect(message).toContain("Flyer Printing");
    expect(message).toContain("Quantity: 200");
    expect(message).toContain("Size: A5");
    expect(message).toContain("test-reference");
    expect(message).toContain("artwork.pdf");
  });
  it("rejects unsupported and oversized attachments", () => {
    expect(validateFiles([{ size: 20, type: "text/html" }])).not.toBeNull();
    expect(validateFiles([{ size: 11 * 1024 * 1024, type: "application/pdf" }])).not.toBeNull();
    expect(validateFiles([{ size: 20, type: "application/pdf" }])).toBeNull();
  });
});