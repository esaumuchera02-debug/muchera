import { createServerFn } from "@tanstack/react-start";
import { getRequest, getRequestIP } from "@tanstack/react-start/server";
import { isVerifiedSupabaseUser } from "./verified-supabase-user";
import { z } from "zod";
import { orderEstimate, type PrintOrder } from "./print-order";
import { printConfigs } from "./print-configs";
import { FREE_NAIROBI_DELIVERY_THRESHOLD, MATATU_DELIVERY_FEE_KES, isNairobiDeliveryZone } from "./print-delivery";
import { assertPhonePromptAllowance } from "./payment-prompt-limit.server";
import { kenyanPhoneSchema } from "./project-schemas";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateOrderAccessToken, hashOrderAccessToken, verifyOrderAccessToken } from "./print-order-access";
import { shouldReconcilePendingPayment, isOverdue, OVERDUE_PAYMENT_MESSAGE } from "./print-payment-status";

const artworkFileSchema = z.object({ path:z.string().regex(/^customer-artwork\/[a-f0-9-]{36}\//), reservationToken:z.string().uuid(), name:z.string().max(255), size:z.number().int().positive().max(52428800), type:z.string().max(120) });
const itemSchema = z.object({
  artworkFiles: z.array(artworkFileSchema).min(1, "Upload at least one print-ready file for each online print job.").max(10),
  slug: z.string().min(1).max(120), name: z.string().min(1).max(180),
  quantity: z.number().int().min(1).max(100000), unit: z.string().max(40),
  selections: z.record(z.string(), z.string().max(200)), laminate: z.boolean(),
  speed: z.string().max(30), delivery: z.string().max(100), artwork: z.string().max(100),
  notes: z.string().max(3000), width: z.string().max(30), height: z.string().max(30),
  bulkDetails: z.object({ job: z.object({ documents: z.array(z.object({ pages:z.number().int().min(1).max(100000), copies:z.number().int().min(1).max(100000) })).min(1).max(30), colour:z.enum(["bw","colour"]), paper:z.enum(["white80","cream80","white100","glossy150"]), binding:z.enum(["none","tape","thread","spiral"]), size:z.enum(["A4","A3"]).optional(), notes:z.string().max(3000).optional() }), sides:z.union([z.literal(1),z.literal(2)]) }).optional(),
});
export const checkoutSchema = z.object({
  name: z.string().trim().min(2).max(160), email: z.string().trim().email().max(254),
  privacyAcknowledged: z.literal(true), ageConfirmation: z.literal(true),
  phone: kenyanPhoneSchema, offers: z.boolean().default(false), claimDiscount: z.boolean().default(false), discountSessionToken: z.string().uuid().optional(),
  company: z.string().max(160).optional(), kraPin: z.string().max(20).optional(), etims: z.boolean().default(false),
  fulfilment: z.enum(["delivery","pickup","matatu"]), address: z.string().max(500).optional(),
  zone: z.string().max(160).optional(), deliveryNotes: z.string().max(1000).optional(),
  matatuDestination: z.string().trim().max(160).optional(), matatuRoute: z.string().trim().max(160).optional(),
  matatuRecipient: z.string().trim().max(160).optional(), matatuRecipientPhone: z.string().trim().max(20).optional(),
  speed: z.enum(["Standard","Rush"]), preferredDate: z.string().optional(),
  items: z.array(itemSchema).min(1).max(30),
  artworkFiles: z.array(artworkFileSchema).max(10).default([]),
}).superRefine((data, ctx) => {
  if (data.claimDiscount && !data.discountSessionToken) ctx.addIssue({ code: "custom", path: ["discountSessionToken"], message: "Verify the email again before applying the discount." });
  if (data.etims) {
    if (!data.company?.trim()) ctx.addIssue({ code: "custom", path: ["company"], message: "Enter the company name for the eTIMS invoice." });
    if (!data.kraPin?.trim()) ctx.addIssue({ code: "custom", path: ["kraPin"], message: "Enter the KRA PIN for the eTIMS invoice." });
  }
  if (data.fulfilment === "delivery" && (!data.address?.trim() || !data.zone?.trim())) {
    ctx.addIssue({ code: "custom", path: ["address"], message: "Enter your delivery address and area." });
  }
  if (data.fulfilment === "matatu") {
    if (!data.matatuDestination?.trim()) ctx.addIssue({ code: "custom", path: ["matatuDestination"], message: "Enter the destination town or area." });
    if (!data.matatuRoute?.trim()) ctx.addIssue({ code: "custom", path: ["matatuRoute"], message: "Enter the matatu route or parcel stage." });
    if (!data.matatuRecipient?.trim()) ctx.addIssue({ code: "custom", path: ["matatuRecipient"], message: "Enter the recipient's full name." });
    if (!data.matatuRecipientPhone?.trim()) ctx.addIssue({ code: "custom", path: ["matatuRecipientPhone"], message: "Enter the recipient's phone number." });
  }
  const itemFilePaths = data.items.flatMap(item => item.artworkFiles.map(file => file.path));
  const submittedFilePaths = data.artworkFiles.map(file => file.path);
  if (new Set(itemFilePaths).size !== itemFilePaths.length || itemFilePaths.length !== submittedFilePaths.length || itemFilePaths.some(path => !submittedFilePaths.includes(path))) {
    ctx.addIssue({ code: "custom", path: ["artworkFiles"], message: "Every print job must have its own uploaded file attached. Please return to the service page and upload the file again." });
  }
  if (data.items.some(item => item.bulkDetails?.job.size === "A3")) ctx.addIssue({ code: "custom", path: ["items"], message: "A3 bulk jobs require a manual quote and cannot be paid online yet." });
  const artworkBytes = data.artworkFiles.reduce((sum, file) => sum + file.size, 0);
  if (artworkBytes > 100 * 1024 * 1024) {
    ctx.addIssue({ code: "custom", path: ["artworkFiles"], message: "Artwork uploads for one order cannot exceed 100 MB in total." });
  }
});
const uploadSchema = z.object({ fileName:z.string().min(1).max(255), contentType:z.string().min(1).max(120), size:z.number().int().positive().max(52428800) });

async function hashArtworkReservationToken(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

const DELIVERY_ORIGIN = "Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara, Nairobi, Kenya";
const DELIVERY_BASE_FEE_KES = 150;
const DELIVERY_PER_KM_KES = 30;
async function reservePrintDeliveryQuote() {
  const ip = getRequestIP({ xForwardedFor: true });
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!ip || !secret) {
    throw new Error("Delivery quotes are temporarily unavailable. Please contact Muchera for a quote.");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode("muchera-print-delivery-quote-v1:" + ip.trim().toLowerCase()),
  );
  const clientKey = Array.from(new Uint8Array(signature), value => value.toString(16).padStart(2, "0")).join("");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).rpc("consume_print_delivery_rate_limit", {
    p_client_key: clientKey,
  });
  if (error || data !== true) {
    if (error) console.error("[PRINT DELIVERY] Rate-limit reservation failed", { code: error.code });
    throw new Error("Too many delivery quote requests. Please wait a minute and try again.");
  }
}

async function calculatePrintDelivery(address: string, zone: string) {
  if (!isNairobiDeliveryZone(zone)) {
    throw new Error("Online delivery distance quotes are currently limited to supported Nairobi metropolitan areas.");
  }
  const apiKey = process.env["GOOGLE_MAPS_API_KEY"];
  if (!apiKey) throw new Error("Delivery pricing is not yet activated. Please contact Muchera on WhatsApp.");
  const destination = [address.trim(), zone.trim(), "Kenya"].filter(Boolean).join(", ");
  const cacheSecret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!cacheSecret) throw new Error("Delivery quotes are temporarily unavailable. Please contact Muchera for a quote.");
  const cacheHmacKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(cacheSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const cacheDigest = await crypto.subtle.sign("HMAC", cacheHmacKey, new TextEncoder().encode("muchera-print-delivery-cache-v1:" + destination.toLowerCase().replace(/\s+/g, " ").trim()));
  const cacheKey = Array.from(new Uint8Array(cacheDigest), byte => byte.toString(16).padStart(2, "0")).join("");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { data: cachedQuote, error: cacheReadError } = await db.from("print_delivery_quote_cache")
    .select("distance_km,delivery_fee,is_nairobi_county")
    .eq("destination_hash", cacheKey).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (cacheReadError) console.warn("[PRINT DELIVERY] Quote cache lookup failed.", { code: cacheReadError.code ?? "unknown" });
  if (cachedQuote) return {
    distanceKm: Number(cachedQuote.distance_km),
    deliveryFee: Number(cachedQuote.delivery_fee),
    isNairobiCounty: cachedQuote.is_nairobi_county === true,
  };
  await reservePrintDeliveryQuote();
  const response = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": "routes.distanceMeters,routes.legs.endLocation.latLng" },
    body: JSON.stringify({
      origin: { address: DELIVERY_ORIGIN },
      destination: { address: destination },
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_UNAWARE",
    }),
    redirect: "manual",
  });
  if (!response.ok) {
    console.error("[PRINT DELIVERY] Google Routes API failed", { status: response.status });
    throw new Error("We couldn't calculate the road distance. Check the address and area, then try again.");
  }
  const result = await response.json() as { routes?: Array<{ distanceMeters?: number; legs?: Array<{ endLocation?: { latLng?: { latitude?: number; longitude?: number } } }> }> };
  const route = result.routes?.[0];
  const meters = route?.distanceMeters;
  const destinationPoint = route?.legs?.at(-1)?.endLocation?.latLng;
  const latitude = destinationPoint?.latitude;
  const longitude = destinationPoint?.longitude;
  // This coordinate is returned by Google Routes; the customer-entered zone label is not proof of location.
  const isNairobiCounty = typeof latitude === "number" && typeof longitude === "number" && latitude >= -1.4441 && latitude <= -1.1601 && longitude >= 36.6599 && longitude <= 37.1046;
  if (typeof meters !== "number" || !Number.isFinite(meters) || meters <= 0) {
    throw new Error("We couldn't find that delivery location. Enter a more specific building, road or estate.");
  }
  // Preserve a positive route as at least 0.1 km; the database rejects 0.0 for delivery orders.
  const distanceKm = Math.max(0.1, Math.round((meters / 1000) * 10) / 10);
  const deliveryFee = DELIVERY_BASE_FEE_KES + Math.ceil(distanceKm) * DELIVERY_PER_KM_KES;
  if (!Number.isSafeInteger(deliveryFee) || deliveryFee > 20000) {
    throw new Error("That delivery location is outside our current online delivery range. Please contact Muchera on WhatsApp.");
  }
  const quote = { distanceKm, deliveryFee, isNairobiCounty };
  const { error: cacheWriteError } = await db.from("print_delivery_quote_cache").upsert({
    destination_hash: cacheKey,
    distance_km: distanceKm,
    delivery_fee: deliveryFee,
    is_nairobi_county: isNairobiCounty,
    expires_at: new Date(Date.now() + 2 * 60_000).toISOString(),
  }, { onConflict: "destination_hash" });
  if (cacheWriteError) console.warn("[PRINT DELIVERY] Quote cache write failed.", { code: cacheWriteError.code ?? "unknown" });
  const { error: cacheCleanupError } = await db.from("print_delivery_quote_cache")
    .delete().lt("expires_at", new Date().toISOString());
  if (cacheCleanupError) console.warn("[PRINT DELIVERY] Expired quote cache cleanup failed.", { code: cacheCleanupError.code ?? "unknown" });
  return quote;
}

export const getPrintDeliveryQuote = createServerFn({ method:"POST" })
  .inputValidator((input:unknown)=>z.object({address:z.string().trim().min(5).max(500),zone:z.string().trim().min(2).max(160)}).parse(input))
  .handler(async ({data})=>calculatePrintDelivery(data.address,data.zone));


// Per-connection burst limit. Reuses the existing limiter with its own key namespace.
async function reserveBurstLimit(namespace: "discount-request" | "discount-verify" | "mpesa-prompt") {
  const ip = getRequestIP({ xForwardedFor: true });
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!ip || !secret) throw new Error("This action is temporarily unavailable. Please contact Muchera on WhatsApp.");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("muchera-" + namespace + "-v1:" + ip.trim().toLowerCase()));
  const clientKey = Array.from(new Uint8Array(signature), value => value.toString(16).padStart(2, "0")).join("");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).rpc("consume_print_delivery_rate_limit", { p_client_key: clientKey });
  if (error || data !== true) throw new Error("Too many attempts. Please wait a minute and try again.");
}

const discountEmailSchema = z.object({ email: z.string().trim().email().max(254) });
const discountVerifySchema = z.object({ email: z.string().trim().email().max(254), code: z.string().regex(/^\d{6}$/), sessionToken: z.string().uuid() });

function exactEmailPattern(email: string) { return email.replace(/[\\%_]/g, "\\$&"); }

async function hashPrintDiscountSessionToken(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function hashPrintDiscountCode(email: string, code: string) {
  const secret = process.env["LOVABLE_API_KEY"];
  if (!secret) throw new Error("Email verification is not configured. Please contact Muchera on WhatsApp.");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`muchera-print-discount:${email}:${code}`));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function assertPrintDiscountAvailable(db: any, email: string) {
  const { data: priorPaidOrder, error: priorOrderError } = await db.from("print_orders")
    .select("id").ilike("customer_email", exactEmailPattern(email)).in("status", ["paid", "processing", "ready", "completed"]).limit(1).maybeSingle();
  if (priorOrderError) throw new Error("We couldn't check welcome-offer eligibility. Please try again.");
  if (priorPaidOrder) throw new Error("We could not verify welcome-offer eligibility for this email. Check the details or contact Muchera for help.");
  const { data: redemption, error } = await db.from("print_discount_redemptions")
    .select("email,order_id,reserved_until,redeemed_at").eq("email", email).maybeSingle();
  if (error) throw new Error("We couldn't check welcome-offer eligibility. Please try again.");
  if (!redemption) return;
  const { data: order } = await db.from("print_orders").select("status").eq("id", redemption.order_id).maybeSingle();
  const alreadyPaid = redemption.redeemed_at || ["paid", "processing", "ready", "completed"].includes(String(order?.status ?? ""));
  if (alreadyPaid) {
    if (!redemption.redeemed_at) await db.from("print_discount_redemptions").update({ redeemed_at: new Date().toISOString() }).eq("email", email);
    throw new Error("We could not verify welcome-offer eligibility for this email. Check the details or contact Muchera for help.");
  }
  if (new Date(redemption.reserved_until).getTime() > Date.now()) {
    throw new Error("We could not verify welcome-offer eligibility for this email. Check the details or contact Muchera for help.");
  }
  await db.from("print_discount_redemptions").delete().eq("email", email);
}

export const requestPrintDiscountCode = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => discountEmailSchema.parse(input))
  .handler(async ({ data }) => {
    await reserveBurstLimit("discount-request");
    const email = data.email.trim().toLowerCase();
    const sessionToken = crypto.randomUUID();
    const sessionTokenHash = await hashPrintDiscountSessionToken(sessionToken);
    let verificationCodeHash: string | null = null;
    let db: any = null;
    let failureStage = "load_database_client";

    // Keep the public response identical for eligible and ineligible addresses.
    // Never claim delivery unless the email provider confirms the send.
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      db = supabaseAdmin as any;
      failureStage = "check_offer_eligibility";
      await assertPrintDiscountAvailable(db, email);
      failureStage = "check_existing_verification";
      const { data: previous, error: previousError } = await db.from("print_discount_verifications")
        .select("expires_at").eq("email", email).maybeSingle();
      if (previousError) throw previousError;
      // An email address alone does not prove ownership of the active checkout session.
      if (previous?.expires_at && new Date(previous.expires_at).getTime() > Date.now()) {
        return {
          sent: false,
          expiresInMinutes: Math.max(1, Math.ceil((new Date(previous.expires_at).getTime() - Date.now()) / 60_000)),
          sessionToken: null,
          alreadyActive: true,
        };
      }

      failureStage = "generate_verification_code";
      const randomValues = crypto.getRandomValues(new Uint32Array(1));
      const code = String(randomValues[0]! % 1_000_000).padStart(6, "0");
      failureStage = "hash_verification_code";
      verificationCodeHash = await hashPrintDiscountCode(email, code);
      const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();
      failureStage = "save_verification_record";
      const { error } = await db.from("print_discount_verifications").upsert({
        email, code_hash: verificationCodeHash, session_token_hash: sessionTokenHash, expires_at: expiresAt,
        verified_at: null, consumed_at: null, attempts: 0, created_at: new Date().toISOString(),
      }, { onConflict: "email" });
      if (error) throw error;

      failureStage = "load_email_sender";
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      const emailResult = await sendTemplateEmail("print-discount-verification", email, {
        templateData: { code, expiresInMinutes: 10 },
        idempotencyKey: "print-discount-verification:" + email + ":" + verificationCodeHash,
      });
      if (!emailResult.sent) {
        console.warn("[PRINT DISCOUNT] Verification email was suppressed by the provider.", { stage: "provider_suppressed" });
        await db.from("print_discount_verifications").delete().eq("email", email).eq("code_hash", verificationCodeHash);
        return { sent: false, expiresInMinutes: 10, sessionToken: null, alreadyActive: false };
      }

      return { sent: true, expiresInMinutes: 10, sessionToken, alreadyActive: false };
    } catch (error) {
      // A failed provider request must not leave an unusable active OTP row behind.
      if (db && verificationCodeHash) {
        try {
          await db.from("print_discount_verifications").delete().eq("email", email).eq("code_hash", verificationCodeHash);
        } catch {
          // Preserve the generic public response; server logs below retain diagnostics.
        }
      }
      console.warn("[PRINT DISCOUNT] Verification email was not confirmed.", {
        stage: failureStage,
        errorType: error instanceof Error ? error.name : "unknown",
        errorCode: typeof error === "object" && error !== null && "code" in error ? String((error as { code?: unknown }).code ?? "") : undefined,
        errorStatus: typeof error === "object" && error !== null && "status" in error ? Number((error as { status?: unknown }).status) || undefined : undefined,
      });
      return { sent: false, expiresInMinutes: 10, sessionToken: null, alreadyActive: false };
    }
  });
export const verifyPrintDiscountCode = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => discountVerifySchema.parse(input))
  .handler(async ({ data }) => {
    await reserveBurstLimit("discount-verify");
    const email = data.email.trim().toLowerCase();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const sessionTokenHash = await hashPrintDiscountSessionToken(data.sessionToken);
    const { data: verification, error } = await db.from("print_discount_verifications")
      .select("code_hash,expires_at,verified_at,consumed_at,attempts")
      .eq("email", email).eq("session_token_hash", sessionTokenHash).maybeSingle();
    if (error || !verification || verification.consumed_at) throw new Error("We could not verify this discount request. Request a new code and try again.");
    // Eligibility is only checked for the checkout session that requested the code.
    await assertPrintDiscountAvailable(db, email);
    if (verification.verified_at && new Date(verification.expires_at).getTime() > Date.now()) return { verified: true, sessionToken: data.sessionToken };
    if (new Date(verification.expires_at).getTime() <= Date.now()) throw new Error("We could not verify this discount request. Request a new code or contact Muchera for help.");
    if (Number(verification.attempts) >= 5) throw new Error("We could not verify this discount request. Request a new code or contact Muchera for help.");
    const candidate = await hashPrintDiscountCode(email, data.code);
    if (candidate !== verification.code_hash) {
      const { error: attemptUpdateError } = await db.from("print_discount_verifications")
        .update({ attempts: Number(verification.attempts) + 1 })
        .eq("email", email)
        .eq("session_token_hash", sessionTokenHash)
        .is("consumed_at", null);
      if (attemptUpdateError) throw new Error("We could not verify this discount request. Request a new code or contact Muchera for help.");
      throw new Error("We could not verify this discount request. Request a new code or contact Muchera for help.");
    }
    const { data: verifiedRow, error: updateError } = await db.from("print_discount_verifications")
      .update({ verified_at: new Date().toISOString() })
      .eq("email", email)
      .eq("session_token_hash", sessionTokenHash)
      .is("consumed_at", null)
      .gt("expires_at", new Date().toISOString())
      .select("email")
      .maybeSingle();
    if (updateError || !verifiedRow) throw new Error("We could not verify this discount request. Request a new code or contact Muchera for help.");
    return { verified: true, sessionToken: data.sessionToken };
  });

async function reservePrintArtworkUpload(bytes: number) {
  // Authenticated customers receive an individual quota across devices.
  // Guests remain protected by a pseudonymous, HMAC-hashed network identifier.
  const customerUserId = await getVerifiedPrintOrderCustomerId();
  const ip = customerUserId ? null : getRequestIP({ xForwardedFor: true });
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if ((!customerUserId && !ip) || !secret) {
    throw new Error("Secure artwork uploads are temporarily unavailable. Please contact Muchera on WhatsApp.");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const identity = customerUserId ? `customer:${customerUserId}` : `guest:${ip!.trim().toLowerCase()}`;
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode("muchera-print-artwork-upload-v1:" + identity),
  );
  const identifierHash = Array.from(new Uint8Array(signature), value => value.toString(16).padStart(2, "0")).join("");
  const fileLimit = customerUserId ? 20 : 10;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).rpc("reserve_print_artwork_upload", {
    p_identifier_hash: identifierHash,
    p_file_bytes: bytes,
    p_file_limit: fileLimit,
  });
  const reservation = Array.isArray(data) ? data[0] : data;
  if (error || reservation?.allowed !== true) {
    if (error) console.error("[PRINT ARTWORK] Quota reservation failed", { code: error.code });
    throw new Error(
      error
        ? "Secure artwork uploads are temporarily unavailable. Please try again later."
        : "Your secure upload allowance has been reached for the last 24 hours. You can continue your order through WhatsApp or try again after your limit resets.",
    );
  }
}

export const createPrintArtworkUpload = createServerFn({ method:"POST" })
  .inputValidator((input:unknown)=>uploadSchema.parse(input))
  .handler(async ({data})=>{
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const db=supabaseAdmin as any;
    const extension = data.fileName.split(".").pop()?.toLowerCase() ?? "";
    const mimeByExtension: Record<string, string[]> = {
      pdf: ["application/pdf"],
      ai: ["application/postscript", "application/illustrator", "application/octet-stream"],
      psd: ["image/vnd.adobe.photoshop", "application/octet-stream"],
      jpg: ["image/jpeg"], jpeg: ["image/jpeg"],
      png: ["image/png"],
      tif: ["image/tiff"], tiff: ["image/tiff"],
    };
    if (!mimeByExtension[extension]?.includes(data.contentType)) throw new Error("Upload a supported artwork file with its matching file type.");
    await reservePrintArtworkUpload(data.size);
    const path = `customer-artwork/${crypto.randomUUID()}/${data.fileName.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
    const reservationToken = crypto.randomUUID();
    const reservationHash = await hashArtworkReservationToken(reservationToken);
    const expiresAt = new Date(Date.now() + 30 * 60_000).toISOString();
    const {data: signed,error} = await db.storage.from("print-artwork").createSignedUploadUrl(path);
    if(error || !signed) throw new Error("Could not prepare a secure artwork upload. Please try again.");
    const { error: reservationError } = await db.from("print_artwork_upload_reservations").insert({
      object_path: path, token_hash: reservationHash, expires_at: expiresAt,
    });
    if (reservationError) {
      console.error("[PRINT ARTWORK] Reservation creation failed", { code: reservationError.code });
      throw new Error("Could not reserve this artwork upload securely. Please try again.");
    }
    return {path,token:signed.token,reservationToken};
  });

async function getVerifiedPrintOrderCustomerId(): Promise<string | null> {
  const request = getRequest();
  const authorization = request?.headers.get("authorization");
  if (!authorization) return null;
  if (!authorization.startsWith("Bearer ")) {
    throw new Error("Your sign-in session is invalid. Sign in again or continue as a guest.");
  }

  const token = authorization.slice("Bearer ".length).trim();
  if (!token || token.split(".").length !== 3) {
    throw new Error("Your sign-in session is invalid. Sign in again or continue as a guest.");
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) {
    throw new Error("Your sign-in session has expired. Sign in again or continue as a guest.");
  }
  if (!isVerifiedSupabaseUser(data.user)) {
    throw new Error("Verify your account email before placing an order while signed in, or sign out to continue as a guest.");
  }

  return data.user.id;
}

export const createPrintOrder = createServerFn({ method:"POST" })
  .inputValidator((input:unknown)=>checkoutSchema.parse(input))
  .handler(async ({data})=>{
    const customerUserId = await getVerifiedPrintOrderCustomerId();
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const db=supabaseAdmin as any;
    const phone = kenyanPhoneSchema.parse(data.phone);
    if(data.fulfilment==="delivery" && (!data.address?.trim() || !data.zone?.trim())) throw new Error("Enter your delivery address and area.");
    if(data.fulfilment==="matatu" && (!data.matatuDestination?.trim() || !data.matatuRoute?.trim() || !data.matatuRecipient?.trim() || !data.matatuRecipientPhone?.trim())) throw new Error("Complete the matatu destination and recipient details.");
    const deliveryQuote = data.fulfilment==="delivery" ? await calculatePrintDelivery(data.address!,data.zone!) : {distanceKm:0,deliveryFee:data.fulfilment==="matatu"?MATATU_DELIVERY_FEE_KES:0,isNairobiCounty:false};
    if(data.preferredDate && !/^\d{4}-\d{2}-\d{2}$/.test(data.preferredDate)) throw new Error("Choose a valid preferred date.");
    const artworkReservationClaims: Array<{ path: string; token_hash: string }> = [];
    for(const file of data.artworkFiles){
      const tokenHash = await hashArtworkReservationToken(file.reservationToken);
      const { data: reservation, error: reservationError } = await db.from("print_artwork_upload_reservations")
        .select("object_path,token_hash,expires_at,consumed_at")
        .eq("object_path", file.path).maybeSingle();
      if (reservationError || !reservation || reservation.token_hash !== tokenHash ||
          reservation.consumed_at || new Date(reservation.expires_at).getTime() <= Date.now()) {
        throw new Error("An artwork upload has expired or is not reserved for this checkout. Please upload it again.");
      }
      artworkReservationClaims.push({ path: file.path, token_hash: tokenHash });
      const {data:object,error} = await db.storage.from("print-artwork").list(file.path.split("/").slice(0,2).join("/"));
      const entry = object?.find((candidate:any)=>candidate.name===file.path.split("/").pop());
      const actualSize = Number(entry?.metadata?.size ?? entry?.metadata?.contentLength);
      if(error || !entry || !Number.isSafeInteger(actualSize) || actualSize !== file.size || actualSize > 52428800) {
        throw new Error("An artwork file could not be verified or exceeds its declared size. Please upload it again.");
      }
    }
    const normalizedItems = data.items as PrintOrder[];
    if (normalizedItems.some(item => !item.artworkFiles?.length)) throw new Error("Every online print job must include at least one uploaded print-ready file.");
    const itemFilePaths = normalizedItems.flatMap(item => item.artworkFiles ?? []).map(file => file.path);
    const submittedFilePaths = data.artworkFiles.map(file => file.path);
    if (new Set(itemFilePaths).size !== itemFilePaths.length || itemFilePaths.length !== submittedFilePaths.length || itemFilePaths.some(path => !submittedFilePaths.includes(path))) throw new Error("The uploaded files are not correctly attached to each print job. Please review your cart.");
    // Validate every submitted option against the server-owned catalogue before calculating prices.
    for (const item of normalizedItems) {
      const config = printConfigs[item.slug];
      if (item.bulkDetails && !["bulk-printing","bulk-photocopying"].includes(item.slug)) throw new Error("Bulk pricing is only available for bulk print and photocopy services.");
      if (item.bulkDetails && item.bulkDetails.job.size === "A3") throw new Error("A3 bulk jobs require a manual quote.");
      if (config && !item.bulkDetails) {
        const allowedSelections = new Map(config.options.map(option => [option.label, option.values]));
        if (config.binding?.length) allowedSelections.set("Binding", config.binding);
        for (const option of config.options) {
          const selected = item.selections[option.label];
          if (!selected || !option.values.includes(selected)) throw new Error("Choose every required print option before checkout.");
        }
        for (const [label, value] of Object.entries(item.selections)) {
          const allowedValues = allowedSelections.get(label);
          if (!allowedValues || !allowedValues.includes(value)) throw new Error("One or more print options are invalid. Refresh the service page and review your selections.");
        }
      }
    }
    const estimates = normalizedItems.map(item => orderEstimate({ ...item, speed: "Standard" }));
    if (estimates.some(estimate => estimate.total === null)) throw new Error("One or more items need a custom quote. Please contact the studio before online payment.");
    if (estimates.some(estimate => !Number.isSafeInteger(estimate.subtotal) || (estimate.subtotal ?? 0) < 0)) throw new Error("We could not verify the catalogue price for one or more items. Please contact the studio.");
    const subtotal = estimates.reduce((sum,estimate)=>sum+(estimate.subtotal ?? 0),0);
    let discountAmount = 0;
    let discountSessionHash: string | null = null;
    const normalizedEmail = data.email.trim().toLowerCase();
    if (data.claimDiscount) {
      discountSessionHash = await hashPrintDiscountSessionToken(data.discountSessionToken!);
      const { data: verification, error: verificationError } = await db.from("print_discount_verifications")
        .select("verified_at,expires_at,consumed_at").eq("email", normalizedEmail)
        .eq("session_token_hash", discountSessionHash).maybeSingle();
      if (verificationError || !verification?.verified_at || verification.consumed_at || new Date(verification.expires_at).getTime() <= Date.now()) {
        throw new Error("Verify your email to claim the 5% first-order printing discount.");
      }
      discountAmount = Math.round(subtotal * 0.05);
    }
    const originalDeliveryFee = deliveryQuote.deliveryFee;
    const freeNairobiDelivery = data.fulfilment === "delivery" &&
      subtotal >= FREE_NAIROBI_DELIVERY_THRESHOLD && deliveryQuote.isNairobiCounty;
    const deliveryFee = data.fulfilment === "matatu" ? MATATU_DELIVERY_FEE_KES : freeNairobiDelivery ? 0 : originalDeliveryFee;
    const isNairobiArea = (value: string) => {
      const normalized = value.toLowerCase().replace(/[^a-z0-9 ]/g, " ");
      return ["nairobi", "other nairobi", "ngara", "parklands", "westlands", "kilimani", "kileleshwa", "lavington", "karen", "langata", "south b", "south c", "eastleigh", "kasarani", "roysambu", "zimmerman", "embakasi", "donholm", "umoja", "buruburu", "cbd"].some(area => normalized.includes(area));
    };
    if (data.speed === "Rush") {
      const rushDestination = data.fulfilment === "delivery" ? data.zone ?? "" : data.fulfilment === "matatu" ? data.matatuDestination ?? "" : "Ngara, Nairobi";
      if (!isNairobiArea(rushDestination)) throw new Error("Rush turnaround (within 4 hours) is available in Nairobi only. Choose Standard or contact the studio.");
    }
    const turnaroundFee = data.speed === "Rush" ? 300 : 0;
    const total = subtotal-discountAmount+deliveryFee+turnaroundFee;
    if(!Number.isSafeInteger(total) || total<1 || total>250000) throw new Error("The order total is outside the supported online payment range. Please contact the studio.");
    const orderNumber = "MOR-" + new Date().toISOString().slice(2,10).replace(/-/g,"") + "-" + crypto.randomUUID().slice(0,6).toUpperCase();
    const statusToken = generateOrderAccessToken();
    const statusTokenHash = await hashOrderAccessToken(statusToken);
    const safeArtworkFiles = data.artworkFiles.map(({ path, name, size, type }) => ({ path, name, size, type }));
    const safeItems = normalizedItems.map(item => ({
      ...item,
      artworkFiles: (item.artworkFiles ?? []).map(({ path, name, size, type }) => ({ path, name, size, type })),
    }));
    const consentRecordedAt = new Date().toISOString();
    const orderPayload = {
      order_number:orderNumber, status_token_hash:statusTokenHash, customer_user_id:customerUserId, customer_name:data.name, customer_email:normalizedEmail, customer_phone:phone,
      privacy_acknowledged_at:consentRecordedAt, terms_accepted_at:consentRecordedAt,
      age_or_guardian_confirmed_at:consentRecordedAt, privacy_notice_version:"2026-12-22", terms_version:"2026-12-22",
      offers_opt_in:data.offers, company_name:data.company || null, kra_pin:data.kraPin || null, etims_requested:data.etims,
      fulfilment_method:data.fulfilment, delivery_address:data.fulfilment==="delivery"?data.address:null,
      delivery_zone:data.fulfilment==="delivery"?data.zone:null, delivery_notes:data.deliveryNotes || null, delivery_distance_km:data.fulfilment==="delivery"?deliveryQuote.distanceKm:null,
      matatu_destination:data.fulfilment==="matatu"?data.matatuDestination:null, matatu_route:data.fulfilment==="matatu"?data.matatuRoute:null,
      matatu_recipient:data.fulfilment==="matatu"?data.matatuRecipient:null, matatu_recipient_phone:data.fulfilment==="matatu"?kenyanPhoneSchema.parse(data.matatuRecipientPhone):null,
      turnaround:data.speed, preferred_date:data.preferredDate || null, items:safeItems, artwork_files:safeArtworkFiles,
      subtotal, discount_email:data.claimDiscount?normalizedEmail:null, discount_amount:discountAmount, delivery_fee:deliveryFee, turnaround_fee:turnaroundFee, total_amount:total, payment_phone:phone,
    };
    const {data:row,error} = await db.rpc("finalize_print_order_checkout", {
      p_order: orderPayload,
      p_reservations: artworkReservationClaims.map(({ path, token_hash }) => ({ object_path: path, token_hash })),
      p_discount_session_hash: discountSessionHash,
    });
    if(error || !row?.id || !row?.order_number) {
      console.error("[PRINT ORDER] Atomic checkout finalization failed", {
        orderNumber,
        code: error?.code ?? null,
        message: error?.message ?? "Finalization returned no order",
      });
      throw new Error("Your order could not be saved securely. No payment has been requested. Please try again or contact Muchera.");
    }
    const emailData = {name:data.name,email:data.email,phone,orderNumber:row.order_number,items:normalizedItems.map(item=>({name:item.name,quantity:item.quantity,unit:item.unit})),amount:Number(row.total_amount),trackingUrl:"https://muchera.co.ke/track?order="+encodeURIComponent(row.id)+"&token="+encodeURIComponent(statusToken)};
    const adminEmail = process.env["ADMIN_NOTIFICATION_EMAIL"] || "mucheramodani@outlook.com";
    const {sendTemplateEmail}=await import("@/lib/email-templates/send-email");
    const emailResults = await Promise.allSettled([
      sendTemplateEmail("print-order-confirmation",data.email,{templateData:emailData,idempotencyKey:"print-order-confirmation:"+row.id}),
      sendTemplateEmail("print-order-admin",adminEmail,{templateData:emailData,idempotencyKey:"print-order-admin:"+row.id}),
    ]);
    emailResults.forEach((result,index)=>{if(result.status==="rejected")console.error("[PRINT ORDER EMAIL] Notification failed",{orderId:row.id,type:index===0?"customer_confirmation":"admin_notification",errorType:result.reason instanceof Error?result.reason.name:"unknown"});});
    return {orderId:row.id,statusToken,orderNumber:row.order_number,amount:Number(row.total_amount),phone,deliveryFee,originalDeliveryFee,distanceKm:deliveryQuote.distanceKm,isNairobiCounty:deliveryQuote.isNairobiCounty,discountAmount};
  });

export const requestPrintOrderPayment = createServerFn({ method:"POST" })
  .inputValidator((input:unknown)=>z.object({orderId:z.string().uuid(),statusToken:z.string().uuid()}).parse(input))
  .handler(async ({data})=>{
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const db=supabaseAdmin as any;
    const {data:order,error}=await db.from("print_orders").select("id,order_number,total_amount,status,payment_phone,customer_phone,status_token_hash").eq("id",data.orderId).maybeSingle();
    if(error || !order || !order.status_token_hash || !(await verifyOrderAccessToken(data.statusToken,order.status_token_hash))) throw new Error("Order not found.");
    const phone=kenyanPhoneSchema.parse(order.payment_phone || order.customer_phone);
    if(order.status==="paid" || order.status==="processing" || order.status==="completed") throw new Error("This order has already been paid.");
    if(!["awaiting_payment","payment_pending","payment_failed"].includes(String(order.status))) throw new Error("This order is not eligible for another M-Pesa payment attempt. Contact Muchera if you need help.");

    // An existing Safaricom prompt must be reconciled before we interact with
    // a previous PayPal order; otherwise two already-submitted provider requests
    // could both complete.
    const {data:pendingMpesa,error:pendingMpesaError}=await db.from("print_order_payments")
      .select("id").eq("order_id",order.id).eq("payment_method","mpesa").eq("status","pending")
      .order("created_at",{ascending:false}).limit(1).maybeSingle();
    if(pendingMpesaError) throw new Error("Could not verify an existing M-Pesa prompt. Check the order status before retrying.");
    if(pendingMpesa) throw new Error("An M-Pesa prompt is already pending. Check its status before switching payment methods.");

    // Before falling back to M-Pesa, reconcile any PayPal order that may still
    // be payable even if Muchera's local checkout timer has elapsed.
    const {data:paypalSession,error:paypalLookupError}=await db.from("paypal_payment_sessions")
      .select("*").eq("print_order_id",order.id).eq("flow_type","print_order")
      .in("status",["created","approved"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
    if(paypalLookupError) throw new Error("Could not verify the earlier PayPal checkout. Do not start another payment yet.");
    if(paypalSession){
      if(!paypalSession.paypal_order_id) throw new Error("The earlier PayPal checkout is still being prepared. Retry PayPal or contact Muchera; do not switch payment methods yet.");
      const {getPayPalOrder,capturePayPalOrder}=await import("@/lib/paypal.server");
      let providerOrder;
      try{providerOrder=await getPayPalOrder(paypalSession.paypal_order_id);}
      catch{throw new Error("Could not verify the earlier PayPal checkout with PayPal. Do not start another payment yet.");}
      const settleVerifiedCapture=async(providerResult:any)=>{
        const purchase=providerResult.purchase_units?.find((unit:any)=>unit.reference_id===paypalSession.id);
        const capture=purchase?.payments?.captures?.find((item:any)=>item.status==="COMPLETED");
        if(providerResult.status!=="COMPLETED" || !capture || capture.amount?.currency_code!=="USD" ||
          capture.amount.value!==Number(paypalSession.amount_usd).toFixed(2)){
          throw new Error("PayPal payment needs manual verification. Do not pay again or switch methods.");
        }
        const {error:settleError}=await db.rpc("settle_paypal_print_order",{
          p_session_id:paypalSession.id,
          p_capture_id:capture.id,
          p_amount_usd:Number(capture.amount.value),
        });
        if(settleError) throw new Error("PayPal confirmed payment, but order settlement needs reconciliation. Do not pay again.");
      };
      if(providerOrder.status==="COMPLETED"){
        await settleVerifiedCapture(providerOrder);
        throw new Error("Your PayPal payment is confirmed. Refresh the order status.");
      }
      if(providerOrder.status==="APPROVED"){
        const captured=await capturePayPalOrder(paypalSession.paypal_order_id);
        await settleVerifiedCapture(captured);
        throw new Error("Your PayPal payment is confirmed. Refresh the order status.");
      }
      if(providerOrder.status==="VOIDED"){
        const {error:voidError}=await db.from("paypal_payment_sessions")
          .update({status:"expired",updated_at:new Date().toISOString()})
          .eq("id",paypalSession.id).in("status",["created","approved"]);
        if(voidError) throw new Error("PayPal confirmed the earlier checkout was voided, but Muchera could not release its reservation. Contact the studio.");
      }else{
        throw new Error("A PayPal checkout is still active for this order. Resume it or contact Muchera to verify cancellation before switching to M-Pesa.");
      }
    }

    await reserveBurstLimit("mpesa-prompt");
    await assertPhonePromptAllowance(db, phone);
    const amount=Number(order.total_amount);
    const {data:paymentId,error:reservationError}=await db.rpc("reserve_print_order_mpesa_payment",{
      p_order_id:order.id,
      p_phone:phone,
    });
    if(reservationError || !paymentId) {
      const message=reservationError?.message || "Could not reserve this payment attempt.";
      throw new Error(["m-pesa","paypal","wait one minute"].some((part)=>message.toLowerCase().includes(part))
        ? message
        : "Could not reserve a payment attempt. Please contact the studio.");
    }
    const {sendStkPush,StkPushRequestError}=await import("./mpesa.server");
    try{
      const result=await sendStkPush({phone,amount,accountReference:order.id.slice(0,8),description:"Muchera print order"});
      const {error:updateError}=await db.from("print_order_payments").update({merchant_request_id:result.MerchantRequestID,checkout_request_id:result.CheckoutRequestID,updated_at:new Date().toISOString()}).eq("id",paymentId);
      if(updateError) throw new Error("STK was sent but could not be linked to the order. Do not retry; contact Muchera.");
      return {requested:true,orderNumber:order.order_number,amount};
    }catch(error){
      const retrySafe = error instanceof StkPushRequestError && error.retrySafe;
      const message = error instanceof Error ? error.message : "STK request status uncertain";
      await db.from("print_order_payments").update({
        ...(retrySafe ? {status:"failed"} : {}),
        result_description:message,
        updated_at:new Date().toISOString(),
      }).eq("id",paymentId).eq("status","pending");
      if(retrySafe){
        await db.from("print_orders").update({status:"payment_failed",updated_at:new Date().toISOString()}).eq("id",order.id).eq("status","payment_pending");
      }
      throw error;
    }
  });

export const getPrintOrderPaymentStatus = createServerFn({ method:"POST" })
  .inputValidator((input:unknown)=>z.object({orderId:z.string().uuid(),statusToken:z.string().uuid()}).parse(input))
  .handler(async ({data})=>{
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const db=supabaseAdmin as any;
    const {data:order,error}=await db.from("print_orders").select("status,order_number,status_token_hash").eq("id",data.orderId).maybeSingle();
    if(error || !order || !order.status_token_hash || !(await verifyOrderAccessToken(data.statusToken,order.status_token_hash))) throw new Error("Order status is unavailable.");

    const latestPayment = () => db.from("print_order_payments")
      .select("id,status,result_code,result_description,updated_at,created_at,checkout_request_id")
      .eq("order_id",data.orderId).order("created_at",{ascending:false}).limit(1).maybeSingle();
    let {data:payment,error:paymentError}=await latestPayment();
    if(paymentError) throw new Error("Payment status is temporarily unavailable.");
    if (payment && shouldReconcilePendingPayment(payment)) {
      const { reconcilePayment } = await import("./mpesa.server");
      await reconcilePayment("print", payment.id);
      ({ data: payment } = await latestPayment());
      const { data: fresh } = await db.from("print_orders").select("status").eq("id", data.orderId).maybeSingle();
      if (fresh) order.status = fresh.status;
    }
    if (payment?.status === "paid") {
      await db.from("print_discount_redemptions").update({ redeemed_at: new Date().toISOString() }).eq("order_id", data.orderId).is("redeemed_at", null);
    }

    let status=String(order.status);
    let message="";
    if(status!=="paid" && status!=="processing" && status!=="ready" && status!=="completed" && payment){
      if(payment.status==="pending"){
        status="payment_pending";
        message=isOverdue(payment)
          ? OVERDUE_PAYMENT_MESSAGE
          : "Your M-Pesa request is active. Check your phone and enter your PIN. We are checking for Safaricom's confirmation.";
      } else if(payment.status==="paid"){
        status="paid";
      } else if(payment.status==="failed"){
        const code=String(payment.result_code ?? "");
        const description=String(payment.result_description ?? "");
        const normalized=description.toLowerCase();
        if(code==="1032" || normalized.includes("cancel")){
          status="payment_cancelled";
          message="The M-Pesa request was cancelled. No new order is needed — you can try paying again below.";
        } else if(code==="1037" || normalized.includes("timeout") || normalized.includes("timed out") || normalized.includes("expired")){
          status="payment_timeout";
          message="Safaricom could not reach your phone for the M-Pesa prompt. Check that the SIM is active, the phone has signal and can receive M-Pesa pop-ups, then tap Retry M-Pesa. Your order is still saved; this attempt was not paid.";
        } else {
          status="payment_failed";
          message=description || "Safaricom could not complete the payment. You can retry on this same order.";
        }
      }
    }
    return {status,orderStatus:order.status,paymentStatus:payment?.status ?? null,paymentMessage:message,orderNumber:order.order_number,checkedAt:new Date().toISOString()};
  });


const printOrderTrackingSchema = z.object({
  orderId: z.string().uuid(),
  statusToken: z.string().uuid(),
});

export const getPrintOrderTracking = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => printOrderTrackingSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: order, error } = await db.from("print_orders")
      .select("id,order_number,status,created_at,total_amount,subtotal,discount_amount,delivery_fee,turnaround,preferred_date,fulfilment_method,items,artwork_files,status_token_hash")
      .eq("id", data.orderId)
      .maybeSingle();

    if (error || !order || !order.status_token_hash || !(await verifyOrderAccessToken(data.statusToken, order.status_token_hash))) {
      throw new Error("We couldn't find an order for this secure tracking link. Check the link or contact Muchera for help.");
    }

    const { data: openPayment } = await db.from("print_order_payments")
      .select("id").eq("order_id", order.id).eq("status", "pending").maybeSingle();
    if (openPayment) {
      const { reconcilePayment } = await import("./mpesa.server");
      await reconcilePayment("print", openPayment.id);
      const { data: fresh } = await db.from("print_orders").select("status").eq("id", order.id).maybeSingle();
      if (fresh) order.status = fresh.status;
    }

    const { data: latestPayment, error: paymentError } = await db.from("print_order_payments")
      .select("status,result_code,result_description,created_at")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (paymentError) throw new Error("Payment status is temporarily unavailable.");

    type PrintTrackingStatus = "awaiting_payment" | "payment_pending" | "payment_failed" | "payment_cancelled" | "payment_timeout" | "paid" | "processing" | "ready" | "completed" | "cancelled";
    let trackingStatus: PrintTrackingStatus = String(order.status) as PrintTrackingStatus;
    if (["awaiting_payment", "payment_pending", "payment_failed"].includes(trackingStatus) && latestPayment) {
      if (latestPayment.status === "paid") trackingStatus = "paid";
      else if (latestPayment.status === "pending") trackingStatus = "payment_pending";
      else if (latestPayment.status === "failed") {
        const code = String(latestPayment.result_code ?? "");
        const description = String(latestPayment.result_description ?? "").toLowerCase();
        if (code === "1032" || description.includes("cancel")) trackingStatus = "payment_cancelled";
        else if (code === "1037" || description.includes("timeout") || description.includes("timed out") || description.includes("expired")) trackingStatus = "payment_timeout";
        else trackingStatus = "payment_failed";
      }
    }

    const files = Array.isArray(order.artwork_files) ? order.artwork_files : [];
    const items = Array.isArray(order.items) ? order.items.map((item: any) => ({
      name: String(item?.name ?? "Print item").slice(0, 180),
      quantity: Number(item?.quantity ?? 0),
      unit: String(item?.unit ?? "items").slice(0, 40),
    })) : [];

    return {
      orderNumber: order.order_number,
      status: trackingStatus,
      createdAt: order.created_at,
      totalAmount: Number(order.total_amount ?? 0),
      subtotal: Number(order.subtotal ?? 0),
      discountAmount: Number(order.discount_amount ?? 0),
      deliveryFee: Number(order.delivery_fee ?? 0),
      turnaround: order.turnaround,
      preferredDate: order.preferred_date,
      fulfilmentMethod: order.fulfilment_method,
      items,
      artworkFileCount: files.length,
    };
  });

export const createPrintArtworkDownload = createServerFn({ method:"POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input:unknown)=>z.object({orderId:z.string().uuid(),path:z.string().min(1).max(500)}).parse(input))
  .handler(async ({data,context})=>{
    const role=await context.supabase.rpc("has_role",{_user_id:context.userId,_role:"admin"});
    if(role.error || !role.data) throw new Error("Only studio admins can access customer artwork.");
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const db=supabaseAdmin as any;
    const {data:order,error}=await db.from("print_orders").select("artwork_files").eq("id",data.orderId).maybeSingle();
    if(error || !order || !(order.artwork_files??[]).some((file:any)=>file.path===data.path)) throw new Error("This artwork file is not attached to the selected order.");
    const {data:signed,error:signedError}=await db.storage.from("print-artwork").createSignedUrl(data.path,120,{download:true});
    if(signedError || !signed?.signedUrl) throw new Error("Could not create a secure artwork download link.");
    return {url:signed.signedUrl};
  });


const updatePrintOrderStatusSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(["processing", "ready", "completed", "cancelled"]),
});

export const updatePrintOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => updatePrintOrderStatusSchema.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || role.data !== true) throw new Error("Only studio admins can update print order status.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: order, error } = await db.from("print_orders")
      .select("id,order_number,status,customer_name,customer_email,status_email_status")
      .eq("id", data.orderId).maybeSingle();
    if (error || !order) throw new Error("Print order not found.");
    const transitions: Record<string, string[]> = {
      awaiting_payment: ["cancelled"], payment_pending: [], payment_failed: ["cancelled"],
      paid: ["processing"], processing: ["ready"], ready: ["completed"], completed: [], cancelled: [],
    };
    const sameStatus = order.status === data.status;
    if (sameStatus && ["sent", "suppressed"].includes(order.status_email_status)) return { status: data.status, emailStatus: "unchanged" };
    if (!sameStatus && !(transitions[order.status] ?? []).includes(data.status)) {
      throw new Error("That status change is not allowed. Complete the payment or production steps in order.");
    }
    if (!sameStatus) {
      const { error: updateError } = await db.from("print_orders").update({
        status: data.status, updated_at: new Date().toISOString(), status_email_status: "pending", status_email_error: null,
      }).eq("id", order.id);
      if (updateError) throw new Error("The order status could not be updated.");
    }
    const messages: Record<string, string> = {
      processing: "Your payment has been confirmed and your print order is now being prepared.",
      ready: "Your print order is ready. The studio will coordinate collection or delivery with you.",
      completed: "Your print order has been marked as completed. Thank you for choosing Muchera Origin.",
      cancelled: "Your print order has been cancelled before production. Contact the studio if you need help.",
    };
    let emailStatus = "sent";
    try {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      const result = await sendTemplateEmail("print-order-status", order.customer_email, {
        templateData: { name: order.customer_name, orderNumber: order.order_number, message: messages[data.status] },
        idempotencyKey: `print-order-status:${order.id}:${data.status}`,
      });
      emailStatus = result.sent ? "sent" : "suppressed";
      await db.from("print_orders").update({ status_email_status: emailStatus, status_email_sent_at: result.sent ? new Date().toISOString() : null, status_email_error: null }).eq("id", order.id);
    } catch (emailError) {
      emailStatus = "failed";
      const message = emailError instanceof Error ? emailError.message.slice(0, 500) : "Email delivery failed";
      await db.from("print_orders").update({ status_email_status: "failed", status_email_error: message }).eq("id", order.id);
    }
    return { status: data.status, emailStatus };
  });


const paypalPrintOrderInput = z.object({ orderId: z.string().uuid(), statusToken: z.string().uuid() });

/** Creates or safely resumes a PayPal session for an existing saved print order. */
export const createPayPalPrintOrderCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => paypalPrintOrderInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: order, error } = await db.from("print_orders")
      .select("id,order_number,total_amount,status,customer_email,status_token_hash")
      .eq("id", data.orderId).maybeSingle();
    if (error || !order || !order.status_token_hash ||
        !(await verifyOrderAccessToken(data.statusToken, order.status_token_hash))) {
      throw new Error("Print order not found.");
    }
    if (!["awaiting_payment", "payment_failed"].includes(String(order.status))) {
      throw new Error("This print order is not eligible for a new PayPal checkout.");
    }
    const amountKes = Number(order.total_amount);
    if (!Number.isSafeInteger(amountKes) || amountKes < 1 || amountKes > 250000) {
      throw new Error("The saved print order has an invalid online payment amount.");
    }

    // Local expiry alone does not release the provider reservation: a PayPal order
    // can remain payable after our 30-minute browser session has elapsed.
    const { data: existing, error: existingError } = await db.from("paypal_payment_sessions")
      .select("*").eq("print_order_id", order.id).in("status", ["created", "approved"])
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (existingError) throw new Error("Could not verify an earlier PayPal checkout.");
    const { getPayPalOrder, createPayPalOrder, getKesUsdRate, convertKesToUsd, capturePayPalOrder } = await import("@/lib/paypal.server");
    const origin = "https://muchera.co.ke";
    const resumePayPalOrder = async (session: any) => {
      const paypalOrder = await createPayPalOrder({
        sessionId: session.id,
        amountUsd: Number(session.amount_usd).toFixed(2),
        description: "Muchera print order " + order.order_number,
        returnUrl: origin + "/checkout?paypal=return&order=" + order.id + "&session=" + session.id,
        cancelUrl: origin + "/checkout?paypal=cancel&order=" + order.id + "&session=" + session.id,
      });
      const approvalUrl = paypalOrder.links?.find(link => link.rel === "approve" || link.rel === "payer-action")?.href;
      if (!paypalOrder.id || !approvalUrl) throw new Error("PayPal checkout is still being prepared. Retry shortly; do not start another payment.");
      const { error: updateError } = await db.from("paypal_payment_sessions").update({
        paypal_order_id: paypalOrder.id,
        expires_at: new Date(Date.now() + 30 * 60_000).toISOString(),
        updated_at: new Date().toISOString(),
      }).eq("id", session.id).in("status", ["created", "approved"]);
      if (updateError) throw new Error("The PayPal order was created but could not be linked. Retry this same checkout; do not pay again.");
      return { sessionId: session.id, approvalUrl, amountKes, amountUsd: session.amount_usd };
    };
    if (existing) {
      if (!existing.paypal_order_id) {
        // PayPal-Request-Id is derived from sessionId in createPayPalOrder, so
        // repeating this request recovers the same provider order after a timeout.
        return await resumePayPalOrder(existing);
      }
      let prior;
      try { prior = await getPayPalOrder(existing.paypal_order_id); }
      catch { throw new Error("Could not verify the previous PayPal checkout. Do not start another payment yet."); }
      if (prior.status === "COMPLETED") {
        const purchase = prior.purchase_units?.find(unit => unit.reference_id === existing.id);
        const capture = purchase?.payments?.captures?.find(item => item.status === "COMPLETED");
        if (!capture || capture.amount?.currency_code !== "USD" || capture.amount.value !== Number(existing.amount_usd).toFixed(2)) {
          throw new Error("PayPal returned a completed payment that needs manual reconciliation. Do not pay again.");
        }
        const { error: settleError } = await db.rpc("settle_paypal_print_order", {
          p_session_id: existing.id, p_capture_id: capture.id, p_amount_usd: Number(capture.amount.value),
        });
        if (settleError) throw new Error("Payment confirmation is awaiting reconciliation. Do not pay again.");
        throw new Error("Your PayPal payment is confirmed. Refresh the order status.");
      }
      if (prior.status === "APPROVED") {
        const captured = await capturePayPalOrder(existing.paypal_order_id);
        const purchase = captured.purchase_units?.find(unit => unit.reference_id === existing.id);
        const capture = purchase?.payments?.captures?.find(item => item.status === "COMPLETED");
        if (!capture || captured.status !== "COMPLETED" || capture.amount?.currency_code !== "USD" || capture.amount.value !== Number(existing.amount_usd).toFixed(2)) {
          throw new Error("PayPal approval is awaiting capture verification. Do not pay again.");
        }
        const { error: settleError } = await db.rpc("settle_paypal_print_order", {
          p_session_id: existing.id, p_capture_id: capture.id, p_amount_usd: Number(capture.amount.value),
        });
        if (settleError) throw new Error("Payment confirmation is awaiting reconciliation. Do not pay again.");
        throw new Error("Your PayPal payment is confirmed. Refresh the order status.");
      }
      if (prior.status === "CREATED") {
        return await resumePayPalOrder(existing);
      }
      if (prior.status === "VOIDED") {
        const { error: voidError } = await db.from("paypal_payment_sessions")
          .update({ status: "expired", updated_at: new Date().toISOString() })
          .eq("id", existing.id).in("status", ["created", "approved"]);
        if (voidError) throw new Error("PayPal confirmed the old checkout is voided, but Muchera could not release its reservation. Contact the studio.");
      } else {
        throw new Error("The previous PayPal checkout is not in a confirmed terminal state. Do not switch payment methods yet.");
      }
    }
    const rate = await getKesUsdRate();
    const amountUsd = convertKesToUsd(amountKes, rate.usdPerKes);
    const sessionId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 60_000).toISOString();
    const { error: reservationError } = await db.rpc("reserve_paypal_print_order_session", {
      p_session_id: sessionId,
      p_order_id: order.id,
      p_customer_email: order.customer_email,
      p_amount_kes: amountKes,
      p_exchange_rate: rate.usdPerKes,
      p_amount_usd: amountUsd,
      p_idempotency_key: crypto.randomUUID(),
      p_expires_at: expiresAt,
      p_metadata: { order_number: order.order_number, rate_source: rate.source, rate_observed_at: rate.observedAt },
    });
    if (reservationError) {
      const message = reservationError.message || "Could not reserve a PayPal checkout session.";
      throw new Error(message.includes("M-PESA") || message.includes("PayPal") ? message : "Could not create a secure PayPal checkout session.");
    }
    try {
      const origin = "https://muchera.co.ke";
      const paypalOrder = await createPayPalOrder({
        sessionId, amountUsd, description: "Muchera print order " + order.order_number,
        returnUrl: origin + "/checkout?paypal=return&order=" + order.id + "&session=" + sessionId,
        cancelUrl: origin + "/checkout?paypal=cancel&order=" + order.id + "&session=" + sessionId,
      });
      const approvalUrl = paypalOrder.links?.find(link => link.rel === "approve" || link.rel === "payer-action")?.href;
      if (!paypalOrder.id || !approvalUrl) throw new Error("PayPal did not return a buyer approval link.");
      const { error: updateError } = await db.from("paypal_payment_sessions").update({
        paypal_order_id: paypalOrder.id, updated_at: new Date().toISOString(),
      }).eq("id", sessionId).eq("status", "created");
      if (updateError) throw new Error("Could not save the PayPal order reference.");
      return { sessionId, approvalUrl, amountKes, amountUsd };
    } catch (error) {
      // Keep the reservation on ambiguous provider errors. A retry uses the same
      // PayPal-Request-Id (sessionId) and can recover the original provider order.
      throw error instanceof Error ? error : new Error("Could not start PayPal checkout. Retry this same checkout; do not switch payment methods yet.");
    }
  });

/** Captures only the PayPal order attached to the authorized print-order session. */
export const capturePayPalPrintOrderCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => paypalPrintOrderInput.extend({ sessionId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: order, error: orderError } = await db.from("print_orders")
      .select("id,status,status_token_hash").eq("id", data.orderId).maybeSingle();
    if (orderError || !order || !order.status_token_hash ||
        !(await verifyOrderAccessToken(data.statusToken, order.status_token_hash))) {
      throw new Error("Print order not found.");
    }
    const { data: session, error: sessionError } = await db.from("paypal_payment_sessions")
      .select("*").eq("id", data.sessionId).eq("flow_type", "print_order").eq("print_order_id", order.id).maybeSingle();
    if (sessionError || !session) throw new Error("PayPal checkout session not found.");
    if (session.status === "completed") return { completed: true, amountKes: Number(session.amount_kes) };
    if (!["created", "approved"].includes(String(session.status))) throw new Error("This PayPal checkout is no longer active.");
    // Local browser expiry does not invalidate a still-live PayPal provider order.
    if (!session.paypal_order_id) throw new Error("PayPal order reference is missing.");

    const { capturePayPalOrder } = await import("@/lib/paypal.server");
    const capture = await capturePayPalOrder(session.paypal_order_id);
    const purchase = capture.purchase_units?.find(unit => unit.reference_id === session.id);
    const captureInfo = purchase?.payments?.captures?.find(item => item.status === "COMPLETED");
    if (capture.status !== "COMPLETED" || !captureInfo ||
        captureInfo.amount?.currency_code !== "USD" ||
        captureInfo.amount.value !== Number(session.amount_usd).toFixed(2)) {
      throw new Error("PayPal has not confirmed the exact amount for this print order.");
    }
    const { error: settleError } = await db.rpc("settle_paypal_print_order", {
      p_session_id: session.id,
      p_capture_id: captureInfo.id,
      p_amount_usd: Number(captureInfo.amount.value),
    });
    if (settleError) throw new Error("PayPal confirmed payment, but order settlement needs reconciliation. Do not pay again.");
    return { completed: true, amountKes: Number(session.amount_kes), amountUsd: session.amount_usd };
  });


const cancelMyPrintOrderSchema = z.object({ orderId: z.string().uuid() });

/**
 * Customers may cancel only their own unpaid orders, and only when no provider
 * checkout can still complete. Paid or production-stage orders require staff.
 */
export const cancelMyUnpaidPrintOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => cancelMyPrintOrderSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const { data: order, error } = await db.from("print_orders")
      .select("id,status,user_id,customer_user_id,order_number")
      .eq("id", data.orderId)
      .maybeSingle();
    if (error || !order || (order.user_id !== context.userId && order.customer_user_id !== context.userId)) {
      throw new Error("We couldn't find an order belonging to your signed-in account.");
    }
    const cancellable = ["awaiting_payment", "payment_failed", "payment_cancelled", "payment_timeout"];
    if (!cancellable.includes(order.status)) {
      throw new Error(order.status === "payment_pending"
        ? "A payment request is still being resolved. Refresh the payment status before cancelling."
        : "This order can no longer be cancelled online. Please contact Muchera for assistance.");
    }

    const { data: pendingMpesa, error: mpesaError } = await db.from("print_order_payments")
      .select("id").eq("order_id", order.id).eq("status", "pending").limit(1);
    if (mpesaError) throw new Error("We couldn't verify the payment status. Please try again.");
    if (pendingMpesa?.length) throw new Error("A payment is still pending with M-PESA. Please wait for confirmation before cancelling.");

    const { data: activePaypal, error: paypalError } = await db.from("paypal_payment_sessions")
      .select("id,status").eq("flow_type", "print_order").eq("print_order_id", order.id)
      .in("status", ["created", "approved"]).limit(1);
    if (paypalError) throw new Error("We couldn't verify the PayPal checkout status. Please try again.");
    if (activePaypal?.length) throw new Error("A PayPal checkout may still complete. Resume it or contact Muchera to verify cancellation before cancelling this order.");

    const { data: updated, error: updateError } = await db.from("print_orders")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
        status_email_status: "pending",
        status_email_error: null,
      })
      .eq("id", order.id)
      .eq("status", order.status)
      .select("id")
      .maybeSingle();
    if (updateError || !updated) throw new Error("The order changed while you were cancelling it. Refresh your order history and try again.");
    return { orderNumber: order.order_number, status: "cancelled" as const };
  });
