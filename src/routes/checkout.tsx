import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, CircleAlert, LoaderCircle, MapPin, PackageCheck, Store, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { capturePayPalPrintOrderCheckout, createPayPalPrintOrderCheckout, createPrintOrder, getPrintDeliveryQuote, getPrintOrderPaymentStatus, requestPrintOrderPayment, requestPrintDiscountCode, verifyPrintDiscountCode } from "@/lib/print-checkout.functions";
import { usePrintCart } from "@/components/site/PrintCart";
import { cartEstimate, hasValidArtworkReservations } from "@/lib/print-cart";
import { FREE_NAIROBI_DELIVERY_THRESHOLD, MATATU_DELIVERY_FEE_KES } from "@/lib/print-delivery";
import { orderEstimate } from "@/lib/print-order";
import { downloadBrandedDocument } from "@/lib/branded-document";
import { supabase } from "@/integrations/supabase/client";
import { contact } from "@/lib/site";

type Fulfilment = "delivery" | "pickup" | "matatu";
type Speed = "Standard" | "Rush";
const money = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;
const isNairobiRushArea = (value: string) => {
  const normalized = value.toLowerCase().replace(/[^a-z0-9 ]/g, " ");
  return ["nairobi", "ngara", "parklands", "westlands", "kilimani", "kileleshwa", "lavington", "karen", "langata", "south b", "south c", "eastleigh", "kasarani", "roysambu", "zimmerman", "embakasi", "donholm", "umoja", "buruburu", "cbd"].some(area => normalized.includes(area));
};
const fieldClass = "h-12 rounded-xl border-line bg-paper px-4 text-sm shadow-none placeholder:text-muted-foreground/65 focus-visible:border-service-accent focus-visible:ring-2 focus-visible:ring-service-accent/15";
const labelClass = "text-xs font-semibold text-ink";
const stepLabels = ["Contact", "Delivery", "Pay"] as const;
const checkoutAttemptKey = "muchera-checkout-attempt";

/** Local part of a Kenyan mobile number: 9 digits, with +254, 254 and a leading 0 stripped. */
function localPhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("254")) digits = digits.slice(3);
  else if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 9);
}
const toKenyanPhone = (value: string) => { const local = localPhone(value); return local ? `+254${local}` : ""; };
const phoneError = (value: string) => /^[71]\d{8}$/.test(localPhone(value)) ? "" : "Enter a valid number, e.g. 712 345 678";

function FieldError({ id, message }: { id: string; message: string }) {
  return message ? <p id={id} role="alert" className="text-xs font-medium text-destructive">{message}</p> : null;
}

function PhoneField({ id, label, value, onChange, onBlur, error }: { id: string; label: string; value: string; onChange: (value: string) => void; onBlur: () => void; error: string }) {
  const local = localPhone(value);
  const shown = [local.slice(0, 3), local.slice(3, 6), local.slice(6, 9)].filter(Boolean).join(" ");
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className={labelClass}>{label}</Label>
      <div className={`flex h-12 items-center rounded-xl border bg-paper transition focus-within:ring-2 ${error ? "border-destructive focus-within:ring-destructive/15" : "border-line focus-within:border-service-accent focus-within:ring-service-accent/15"}`}>
        <span aria-hidden="true" className="flex h-full select-none items-center border-r border-line px-3 text-sm font-medium text-muted-foreground">+254</span>
        <input id={id} type="tel" inputMode="numeric" autoComplete="tel-national" value={shown} onChange={event => onChange(toKenyanPhone(event.target.value))} onBlur={onBlur} placeholder="712 345 678" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground/65" />
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export const Route = createFileRoute("/checkout")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Checkout — MUCHERA ORIGIN" },
      { name: "description", content: "Review your Muchera Origin print order and provide your fulfilment details." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { items, ready, clear } = usePrintCart();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [claimDiscount, setClaimDiscount] = useState(false);
  const [discountCode, setDiscountCode] = useState("");
  const [discountCodeSent, setDiscountCodeSent] = useState(false);
  const [discountVerified, setDiscountVerified] = useState(false);
  const [discountSessionToken, setDiscountSessionToken] = useState("");
  const [discountBusy, setDiscountBusy] = useState(false);
  const [discountMessage, setDiscountMessage] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [createdOrderNumber, setCreatedOrderNumber] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState("");
  const [createdOrderToken, setCreatedOrderToken] = useState("");
  const [completedItems, setCompletedItems] = useState<typeof items>([]);
  const [completedAmount, setCompletedAmount] = useState(0);
  const [savedAttemptMismatch, setSavedAttemptMismatch] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"mpesa" | "paypal">("mpesa");
  const [company, setCompany] = useState("");
  const [kraPin, setKraPin] = useState("");
  const [needEtims, setNeedEtims] = useState(false);
  const [fulfilment, setFulfilment] = useState<Fulfilment>("pickup");
  const [address, setAddress] = useState("");
  const [zone, setZone] = useState("");
  useEffect(() => { try { const destination = localStorage.getItem("muchera-cart-destination"); if (destination && !zone) setZone(destination); } catch { /* Destination is optional; checkout remains editable. */ } }, []);
  const [deliveryQuote, setDeliveryQuote] = useState<{distanceKm:number;deliveryFee:number;isNairobiCounty:boolean}|null>(null);
  const [quotingDelivery, setQuotingDelivery] = useState(false);
  const [deliveryQuoteError, setDeliveryQuoteError] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [matatuDestination, setMatatuDestination] = useState("");
  const [matatuRoute, setMatatuRoute] = useState("");
  const [matatuRecipient, setMatatuRecipient] = useState("");
  const [matatuRecipientPhone, setMatatuRecipientPhone] = useState("");
  const [speed, setSpeed] = useState<Speed>("Standard");
  const [preferredDate, setPreferredDate] = useState("");
  const [businessOpen, setBusinessOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [ageConfirmation, setAgeConfirmation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [attemptedContact, setAttemptedContact] = useState(false);
  const [slowPending, setSlowPending] = useState(false);
  const paypalReturnHandledRef = useRef(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!active || !data.user) return;
      const user = data.user;
      setEmail(user.email ?? "");
      const metadataName = user.user_metadata?.["full_name"] ?? user.user_metadata?.["name"] ?? "";
      setName(typeof metadataName === "string" ? metadataName : "");
      const metadataPhone = toKenyanPhone(String(user.user_metadata?.["phone"] ?? ""));
      setPhone(metadataPhone);
      setAddress(String(user.user_metadata?.["delivery_address"] ?? ""));
      setZone(String(user.user_metadata?.["delivery_zone"] ?? ""));
    });
    return () => { active = false; };
  }, []);

  const cartSnapshotRef = useRef(JSON.stringify(items));
  cartSnapshotRef.current = JSON.stringify(items);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    try {
      const raw = sessionStorage.getItem(checkoutAttemptKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as Record<string, unknown>;
      const isUuid = (value: unknown) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
      const validAttempt =
        isUuid(saved["orderId"]) &&
        isUuid(saved["statusToken"]) &&
        typeof saved["orderNumber"] === "string" &&
        Array.isArray(saved["completedItems"]) &&
        typeof saved["amount"] === "number" &&
        Number.isFinite(saved["amount"]);
      if (!validAttempt) {
        sessionStorage.removeItem(checkoutAttemptKey);
        setPaymentMessage("An incomplete saved checkout was cleared. Review your current cart before paying.");
        return;
      }

      // Keep the saved order attached to its own immutable snapshot. If the cart
      // has changed, show the saved order (not the live cart) and require the
      // customer to discard it before starting a new checkout.
      const cartMatchesSavedOrder = JSON.stringify(saved["completedItems"]) === cartSnapshotRef.current;
      setSavedAttemptMismatch(!cartMatchesSavedOrder);

      const orderId = saved["orderId"] as string;
      const statusToken = saved["statusToken"] as string;
      setSubmitting(true);
      setActiveStep(2);
      setCreatedOrderId(orderId);
      setCreatedOrderToken(statusToken);
      setCreatedOrderNumber(saved["orderNumber"] as string);
      setCompletedItems(saved["completedItems"] as typeof items);
      setCompletedAmount(saved["amount"] as number);
      if (typeof saved["name"] === "string") setName(saved["name"]);
      if (typeof saved["email"] === "string") setEmail(saved["email"]);
      if (saved["claimDiscount"] === true) { setClaimDiscount(true); setDiscountVerified(true); }
      if (saved["paymentMethod"] === "paypal" || saved["paymentMethod"] === "mpesa") setPaymentMethod(saved["paymentMethod"]);
      if (typeof saved["phone"] === "string") setPhone(saved["phone"]);
      if (typeof saved["fulfilment"] === "string" && ["pickup", "delivery", "matatu"].includes(saved["fulfilment"])) setFulfilment(saved["fulfilment"] as Fulfilment);
      if (typeof saved["address"] === "string") setAddress(saved["address"]);
      if (typeof saved["zone"] === "string") setZone(saved["zone"]);
      if (typeof saved["matatuDestination"] === "string") setMatatuDestination(saved["matatuDestination"]);
      if (typeof saved["matatuRoute"] === "string") setMatatuRoute(saved["matatuRoute"]);
      if (typeof saved["matatuRecipient"] === "string") setMatatuRecipient(saved["matatuRecipient"]);
      if (typeof saved["matatuRecipientPhone"] === "string") setMatatuRecipientPhone(saved["matatuRecipientPhone"]);
      if (saved["speed"] === "Rush" || saved["speed"] === "Standard") setSpeed(saved["speed"]); else if (saved["speed"] === "Express") setSpeed("Standard");
      if (typeof saved["preferredDate"] === "string") setPreferredDate(saved["preferredDate"]);
      if (saved["deliveryQuote"] && typeof saved["deliveryQuote"] === "object") { const quote = saved["deliveryQuote"] as {distanceKm:number;deliveryFee:number;isNairobiCounty?:boolean}; setDeliveryQuote({...quote,isNairobiCounty:quote.isNairobiCounty===true}); }
      void getPrintOrderPaymentStatus({data:{orderId,statusToken}}).then(result => {
        if (!active) return;
        setPaymentStatus(result.status);
        if (result.status === "paid") {
          setPaymentMessage("Payment confirmed. Your order is now confirmed.");
          clear();
        } else if (result.status === "payment_pending") {
          setPaymentMessage("Your existing payment request is still being processed. Check the payment provider before retrying.");
        } else if (result.status === "payment_failed") {
          setPaymentMessage("Your previous payment attempt failed. You can retry payment on this same order.");
        } else {
          setPaymentMessage("Your order was saved. Continue to send or retry your selected payment method.");
        }
        if (!cartMatchesSavedOrder) setPaymentMessage(current => "Your current cart differs from this saved order. The items and amount shown below are the earlier order. " + current);
      }).catch(() => {
        if (active) setPaymentMessage((cartMatchesSavedOrder ? "" : "Your current cart differs from this saved order. The items and amount shown below are the earlier order. ") + "We found an earlier checkout attempt but couldn't verify its payment status. Please contact Muchera before placing another order.");
      }).finally(() => { if (active) setSubmitting(false); });
    } catch {
      sessionStorage.removeItem(checkoutAttemptKey);
      setPaymentMessage("The saved checkout could not be read and has been cleared. Review your current cart before paying.");
    }
    return () => { active = false; };
  }, [ready, clear]);


  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(window.location.search);
    const paypalState = params.get("paypal");
    if (paypalState !== "return" && paypalState !== "cancel") return;
    if (paypalReturnHandledRef.current) return;
    paypalReturnHandledRef.current = true;
    const orderId = params.get("order");
    const sessionId = params.get("session");
    const cleanUrl = () => {
      params.delete("paypal"); params.delete("order"); params.delete("session");
      const query = params.toString();
      window.history.replaceState({}, "", window.location.pathname + (query ? "?" + query : "") + window.location.hash);
    };
    let active = true;
    const restore = async () => {
      try {
        const raw = sessionStorage.getItem(checkoutAttemptKey);
        if (!raw) throw new Error("Your saved checkout could not be found. Contact Muchera before making another payment.");
        const saved = JSON.parse(raw) as Record<string, unknown>;
        if (!orderId || saved["orderId"] !== orderId || typeof saved["statusToken"] !== "string" || !sessionId) {
          throw new Error("This PayPal return does not match the saved order. Contact Muchera before retrying.");
        }
        const statusToken = saved["statusToken"];
        setCreatedOrderId(orderId);
        setCreatedOrderToken(statusToken);
        setCreatedOrderNumber(String(saved["orderNumber"] ?? ""));
        setCompletedItems(Array.isArray(saved["completedItems"]) ? saved["completedItems"] as typeof items : []);
        setCompletedAmount(Number(saved["amount"] ?? 0));
        setName(String(saved["name"] ?? ""));
        setEmail(String(saved["email"] ?? ""));
        setPhone(String(saved["phone"] ?? ""));
        setPaymentMethod("paypal");
        setActiveStep(2);
        if (paypalState === "cancel") {
          setPaymentMessage("PayPal checkout was cancelled. No payment is confirmed, but the PayPal order may still be active. Retry PayPal to resume the same checkout, or contact Muchera to verify cancellation before switching to M-Pesa.");
          return;
        }
        setSubmitting(true);
        setPaymentMessage("Confirming your PayPal payment securely…");
        await capturePayPalPrintOrderCheckout({ data: { orderId, statusToken, sessionId } });
        const status = await getPrintOrderPaymentStatus({ data: { orderId, statusToken } });
        if (!active) return;
        setPaymentStatus(status.status);
        if (status.status === "paid") {
          setPaymentMessage("PayPal payment confirmed. Your order is now confirmed.");
          clear();
        } else {
          setPaymentMessage("PayPal has returned you to Muchera. We are checking the payment confirmation; do not pay again.");
        }
      } catch (error) {
        if (active) setPaymentMessage(error instanceof Error ? error.message : "We could not verify the PayPal return. Do not pay again until the order status is checked.");
      } finally {
        if (active) setSubmitting(false);
        cleanUrl();
      }
    };
    void restore();
    return () => { active = false; };
  }, [ready, clear]);

  useEffect(() => {
    if (paymentStatus === "paid") {
      try { sessionStorage.removeItem(checkoutAttemptKey); } catch { /* Storage may be unavailable. */ }
    }
  }, [paymentStatus]);

  useEffect(() => {
    if (!createdOrderId || paymentStatus !== "payment_pending") return;
    let active = true;
    const poll = async () => {
      try {
        const result = await getPrintOrderPaymentStatus({ data: { orderId: createdOrderId, statusToken: createdOrderToken } });
        if (!active) return;
        setPaymentStatus(result.status);
        if (result.status === "paid") {
          setPaymentMessage("Payment confirmed by Safaricom. Your order is now confirmed.");
          clear();
        } else if (result.paymentMessage) {
          setPaymentMessage(result.paymentMessage);
        }
      } catch { /* Keep waiting if the status endpoint is briefly unavailable. */ }
    };
    void poll();
    const interval = window.setInterval(() => { void poll(); }, 4000);
    return () => { active = false; window.clearInterval(interval); };
  }, [createdOrderId, createdOrderToken, paymentStatus, clear]);

  const estimate = useMemo(() => cartEstimate(items.map(item => ({ ...item, speed: "Standard" }))), [items]);
  // Once an order exists, use its immutable item snapshot for eligibility too.
  const displayItems = createdOrderId ? completedItems : items;
  const displayEstimate = useMemo(() => cartEstimate(displayItems.map(item => ({ ...item, speed: "Standard" }))), [displayItems]);
  const freeNairobiDelivery = fulfilment === "delivery" && displayEstimate.knownTotal >= FREE_NAIROBI_DELIVERY_THRESHOLD && deliveryQuote?.isNairobiCounty === true;
  const deliveryFee = fulfilment === "matatu"
    ? MATATU_DELIVERY_FEE_KES
    : fulfilment === "delivery"
      ? freeNairobiDelivery ? 0 : deliveryQuote?.deliveryFee ?? 0
      : 0;
  const deliverySummary = fulfilment === "pickup"
    ? "Free pickup"
    : fulfilment === "matatu"
      ? money(MATATU_DELIVERY_FEE_KES) + " · Flat-rate matatu delivery"
      : !deliveryQuote
      ? "Calculate first"
      : freeNairobiDelivery
        ? <span className="inline-flex flex-wrap items-center justify-end gap-2"><s className="font-normal text-muted-foreground">{money(deliveryQuote.deliveryFee)}</s><strong className="text-emerald-700 dark:text-emerald-400">Free (Orders over KES {FREE_NAIROBI_DELIVERY_THRESHOLD.toLocaleString("en-KE")})</strong></span>
        : money(deliveryFee);
  const rushDestination = fulfilment === "delivery" ? zone : fulfilment === "matatu" ? matatuDestination : "Ngara, Nairobi";
  const rushEligible = isNairobiRushArea(rushDestination);
  useEffect(() => { if (speed === "Rush" && !rushEligible) setSpeed("Standard"); }, [speed, rushEligible]);
  const speedFee = speed === "Rush" ? 300 : 0;
  const discountAmount = claimDiscount && discountVerified ? Math.round(estimate.knownTotal * 0.05) : 0;
  const total = estimate.knownTotal - discountAmount + deliveryFee + speedFee;
  const displayTotal = createdOrderId ? completedAmount : total;
  const minimumDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const itemCount = displayItems.length;
  const itemCountLabel = `${itemCount} ${itemCount === 1 ? "item" : "items"}`;
  const preferredDateLabel = preferredDate ? new Date(`${preferredDate}T00:00:00`).toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "";
  const itemsMissingArtwork = displayItems.some(item => !hasValidArtworkReservations(item));
  const canPay = !(submitting || paymentStatus === "payment_pending" || paymentStatus === "paid" || !displayItems.length || displayEstimate.needsQuote || itemsMissingArtwork || (fulfilment === "delivery" && !deliveryQuote));

  const contactErrors = {
    name: name.trim().length < 2 ? "Enter your full name" : "",
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? "" : "Enter a valid email address",
    phone: phoneError(phone),
    company: needEtims && !company.trim() ? "Enter the company name for the eTIMS invoice" : "",
    kraPin: needEtims && !kraPin.trim() ? "Enter the KRA PIN for the eTIMS invoice" : "",
    consent: privacyAcknowledged && ageConfirmation ? "" : "Please confirm both statements to continue",
  };
  const contactFieldIds = { name: "checkout-name", email: "checkout-email", phone: "checkout-phone", company: "checkout-company", kraPin: "checkout-kra", consent: "checkout-privacy" } as const;
  const markTouched = (key: string) => setTouched(current => current[key] ? current : { ...current, [key]: true });
  const fieldError = (key: keyof typeof contactErrors) => (attemptedContact || touched[key]) ? contactErrors[key] : "";

  useEffect(() => {
    if (paymentStatus !== "payment_pending") { setSlowPending(false); return; }
    const timer = window.setTimeout(() => setSlowPending(true), 2 * 60_000);
    return () => window.clearTimeout(timer);
  }, [paymentStatus]);

  useEffect(() => {
    if (paymentMessage) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [paymentMessage]);

  function choosePaymentMethod(method: "mpesa" | "paypal") {
    setPaymentMethod(method);
    if (!createdOrderId) return;
    try {
      const raw = sessionStorage.getItem(checkoutAttemptKey);
      if (raw) {
        const saved = JSON.parse(raw) as Record<string, unknown>;
        sessionStorage.setItem(checkoutAttemptKey, JSON.stringify({ ...saved, paymentMethod: method }));
      }
    } catch { /* The selected method still applies for this page session. */ }
  }

  function goToStep(step: number) {
    setActiveStep(step);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function sendDiscountCode() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setDiscountMessage("Enter a valid email address above first.");
      return;
    }
    setDiscountBusy(true);
    setDiscountMessage("");
    try {
      const result = await requestPrintDiscountCode({ data: { email } });
      setDiscountSessionToken(result.sessionToken ?? "");
      setDiscountVerified(false);
      if (result.alreadyActive) {
        setDiscountCodeSent(true);
        setDiscountMessage("A verification code is already active for this email. Continue in the checkout session that requested it. If you no longer have that session, wait for the code to expire before requesting another.");
      } else if (result.sent) {
        setDiscountCodeSent(true);
        setDiscountMessage("Your verification email has been accepted for delivery. Check your inbox and spam folder. The code expires in 10 minutes.");
      } else {
        setDiscountCodeSent(false);
        setDiscountCode("");
        setDiscountMessage("We couldn't send the verification email or confirm eligibility. Check the email address and try again shortly. If this continues, contact Muchera on WhatsApp.");
      }
    } catch (error) {
      setDiscountMessage(error instanceof Error ? error.message : "We couldn't send the verification code.");
    } finally {
      setDiscountBusy(false);
    }
  }

  async function confirmDiscountCode() {
    if (!discountSessionToken) {
      setDiscountMessage("This checkout session did not request the active code. Return to the original checkout session or wait for the code to expire.");
      return;
    }
    if (!/^\d{6}$/.test(discountCode.trim())) {
      setDiscountMessage("Enter the six-digit code from your email.");
      return;
    }
    setDiscountBusy(true);
    setDiscountMessage("");
    try {
      await verifyPrintDiscountCode({ data: { email, code: discountCode.trim(), sessionToken: discountSessionToken } });
      setDiscountVerified(true);
      setDiscountMessage("Email verified. Your 5% first-order discount will be applied at checkout.");
    } catch (error) {
      setDiscountVerified(false);
      setDiscountMessage(error instanceof Error ? error.message : "We couldn't verify that code.");
    } finally {
      setDiscountBusy(false);
    }
  }

  function continueFromContact() {
    setAttemptedContact(true);
    const firstInvalid = (Object.keys(contactFieldIds) as Array<keyof typeof contactFieldIds>).find(key => contactErrors[key]);
    if (firstInvalid) {
      if (firstInvalid === "company" || firstInvalid === "kraPin") setBusinessOpen(true);
      window.setTimeout(() => {
        const field = document.getElementById(firstInvalid === "consent" && privacyAcknowledged ? "checkout-age" : contactFieldIds[firstInvalid]);
        field?.scrollIntoView({ block: "center", behavior: "smooth" });
        field?.focus({ preventScroll: true });
      }, 0);
      return;
    }
    goToStep(1);
  }

  function continueFromFulfilment() {
    if (fulfilment === "delivery") {
      for (const id of ["checkout-address", "checkout-zone"]) {
        const field = document.getElementById(id) as HTMLInputElement | null;
        if (field && !field.reportValidity()) return;
      }
      if (!deliveryQuote) { setDeliveryQuoteError("Calculate your delivery fee before continuing."); return; }
    }
    if (fulfilment === "matatu") {
      for (const id of ["checkout-matatu-destination", "checkout-matatu-route", "checkout-matatu-recipient", "checkout-matatu-phone"]) {
        const field = document.getElementById(id) as HTMLInputElement | null;
        if (field && !field.reportValidity()) return;
      }
      if (phoneError(matatuRecipientPhone)) {
        setDeliveryQuoteError("Enter a valid Kenyan recipient phone number.");
        return;
      }
      setDeliveryQuoteError("");
    }
    goToStep(2);
  }

  function handleContinue() {
    if (activeStep === 0) continueFromContact();
    else if (activeStep === 1) continueFromFulfilment();
    else (document.getElementById("checkout-form") as HTMLFormElement | null)?.requestSubmit();
  }

  function goBack() {
    if (activeStep > 0) goToStep(activeStep - 1);
  }

  function discardCheckoutAttempt() {
    if (!createdOrderId || paymentStatus === "payment_pending" || paymentStatus === "paid" || submitting) return;
    try { sessionStorage.removeItem(checkoutAttemptKey); } catch { /* Storage may be unavailable. */ }
    setCreatedOrderId("");
    setCreatedOrderToken("");
    setCreatedOrderNumber("");
    setCompletedItems([]);
    setCompletedAmount(0);
    setSavedAttemptMismatch(false);
    setPaymentStatus("");
    setActiveStep(0);
    setDeliveryQuote(null);
    setDeliveryQuoteError("");
    setPaymentMessage("Saved checkout attempt discarded. Your current cart is ready for a fresh checkout.");
  }


  async function calculateDeliveryFee() {
    if (address.trim().length < 5 || zone.trim().length < 2) {
      setDeliveryQuoteError("Enter your full delivery address and area first.");
      return;
    }
    setQuotingDelivery(true);
    setDeliveryQuoteError("");
    setDeliveryQuote(null);
    try {
      const quote = await getPrintDeliveryQuote({data:{address,zone}});
      setDeliveryQuote(quote);
    } catch(error) {
      setDeliveryQuoteError(error instanceof Error ? error.message : "We couldn't calculate delivery. Please check your location.");
    } finally {
      setQuotingDelivery(false);
    }
  }

  function downloadProformaInvoice() {
    if (!name.trim() || !email.trim() || displayEstimate.needsQuote || (fulfilment === "delivery" && !deliveryQuote)) {
      setPaymentMessage("Complete your contact details, resolve any custom-quote items and calculate delivery before downloading a proforma invoice.");
      return;
    }
    try {
      const now = new Date();
      const validUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const documentNumber = "MOR-PF-" + now.toISOString().slice(2, 10).replace(/-/g, "") + "-" + crypto.randomUUID().slice(0, 6).toUpperCase();
      const dateLabel = now.toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "long", year: "numeric" });
      const validUntilLabel = validUntil.toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "long", year: "numeric" });
      downloadBrandedDocument({
        kind: "INVOICE",
        number: documentNumber,
        date: dateLabel,
        recipient: company.trim() || name.trim(),
        email,
        title: "Proforma invoice",
        description: "Preliminary order estimate prepared for internal approval. This document is not a tax invoice, payment receipt or confirmation that production has started.",
        lines: [
          ...displayItems.map(item => {
            const estimate = orderEstimate({ ...item, speed: "Standard" });
            return { label: item.name + " · " + item.quantity.toLocaleString("en-KE") + " " + item.unit, value: estimate.total === null ? "Quote required" : money(estimate.total) };
          }),
          { label: "Print subtotal", value: money(displayEstimate.knownTotal) },
          { label: fulfilment === "delivery" ? "Delivery" : "Fulfilment", value: fulfilment === "delivery" ? money(deliveryFee) : fulfilment === "matatu" ? money(MATATU_DELIVERY_FEE_KES) + " · Matatu delivery" : "Free Ngara studio pickup" },
          { label: speed + " turnaround", value: speedFee ? money(speedFee) : "No extra charge" },
          { label: "Recommended payment method", value: paymentMethod === "paypal" ? "Online checkout · PayPal" : "Online checkout · M-Pesa STK Push" },
          { label: "Alternative manual payment", value: "M-Pesa Buy Goods · Till 4713044" },
          { label: "Manual payment reference", value: documentNumber },
          { label: "Validity", value: "Until " + validUntilLabel },
          { label: "Tax document status", value: "Proforma only · not an eTIMS tax invoice" },
        ],
        totalLabel: "ESTIMATED TOTAL",
        total: money(displayTotal),
        note: "RECOMMENDED: Return to your Muchera Origin online checkout and choose your preferred online payment method (M-Pesa or PayPal). Your order is marked paid only after the selected provider confirms it. ALTERNATIVE MANUAL PAYMENT (if your procurement process requires it): open M-Pesa → Lipa na M-Pesa → Buy Goods, enter Till 4713044, and use " + documentNumber + " as the reference if prompted. Enter the exact estimated total above and keep your M-Pesa confirmation. Manual Till payments may require additional verification and are not automatically confirmed by this proforma. Do not pay twice. This is not an eTIMS tax invoice or confirmation that production has started; final pricing, delivery and production availability remain subject to written confirmation.",
      });
      setPaymentMessage("Your proforma invoice has opened in a new tab. Use the browser print dialog to save it as a PDF. It is valid for 7 days and is not a tax invoice.");
    } catch (error) {
      setPaymentMessage(error instanceof Error ? error.message : "The proforma invoice could not be opened.");
    }
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || paymentStatus === "payment_pending" || paymentStatus === "paid") return;
    if (!createdOrderId && !items.length) return;
    if (!createdOrderId && items.some(item => !hasValidArtworkReservations(item))) {
      setPaymentMessage("Your artwork needs to be re-uploaded before payment. Return to the relevant service page, upload each print-ready file again, then add the job to your cart.");
      return;
    }
    if (!createdOrderId && fulfilment === "delivery" && !deliveryQuote) {
      setDeliveryQuoteError("Calculate your delivery fee before continuing to payment.");
      return;
    }
    if (!createdOrderId && fulfilment === "matatu" && (!matatuDestination.trim() || !matatuRoute.trim() || !matatuRecipient.trim() || phoneError(matatuRecipientPhone))) {
      setPaymentMessage("Complete the matatu destination and recipient details before paying.");
      goToStep(1);
      return;
    }
    setSubmitting(true);
    setPaymentMessage("");
    let orderStatusToken = createdOrderToken;
    let orderId = createdOrderId;
    try {
      if (!orderId) {
        const created = await createPrintOrder({data:{
          privacyAcknowledged:true,ageConfirmation:true,
          name,email,phone,company:needEtims?company.trim():undefined,kraPin:needEtims?kraPin.trim():undefined,etims:needEtims,claimDiscount:claimDiscount && discountVerified,discountSessionToken:claimDiscount && discountVerified ? discountSessionToken : undefined,fulfilment,address,zone,deliveryNotes,
          matatuDestination,matatuRoute,matatuRecipient,matatuRecipientPhone,
          speed,preferredDate:preferredDate || undefined,
          items,
          artworkFiles:items.flatMap(item=>item.artworkFiles??[]),
        }});
        orderId = created.orderId;
        setCreatedOrderId(created.orderId);
        orderStatusToken = created.statusToken;
        setCreatedOrderToken(created.statusToken);
        setCreatedOrderNumber(created.orderNumber);
        setCompletedItems(items);
        setCompletedAmount(created.amount);
        const orderSnapshot = {
          orderId: created.orderId, statusToken: created.statusToken, orderNumber: created.orderNumber, amount: created.amount,
          completedItems: items, name, email, phone, paymentMethod, claimDiscount:claimDiscount && discountVerified, fulfilment, address, zone, matatuDestination, matatuRoute, matatuRecipient, matatuRecipientPhone, speed, preferredDate,
          deliveryQuote: fulfilment === "delivery" ? {distanceKm:created.distanceKm,deliveryFee:created.originalDeliveryFee ?? created.deliveryFee,isNairobiCounty:created.isNairobiCounty} : null,
        };
        try { sessionStorage.setItem(checkoutAttemptKey, JSON.stringify(orderSnapshot)); } catch { /* Payment can proceed if session storage is unavailable. */ }
        if (fulfilment === "delivery") setDeliveryQuote({distanceKm:created.distanceKm,deliveryFee:created.originalDeliveryFee ?? created.deliveryFee,isNairobiCounty:created.isNairobiCounty});
      }
      if (paymentMethod === "paypal") {
        const checkout = await createPayPalPrintOrderCheckout({ data: { orderId, statusToken: orderStatusToken } });
        window.location.assign(checkout.approvalUrl);
        return;
      }
      await requestPrintOrderPayment({data:{orderId,statusToken:orderStatusToken}});
      setPaymentStatus("payment_pending");
      setPaymentMessage(`M-Pesa prompt sent to ${phone}. Check your phone and enter your M-Pesa PIN. We are waiting for Safaricom to confirm payment.`);
    } catch(error) {
      const rawMessage = error instanceof Error ? error.message : "";
      const artworkValidationFailed = rawMessage.includes("reservationToken") || rawMessage.includes("artworkFiles") || rawMessage.includes("items[") || /validation error|invalid input/i.test(rawMessage);
      setPaymentMessage(artworkValidationFailed ? "Your artwork needs to be re-uploaded before payment. Return to the relevant service page, upload each print-ready file again, then add the job to your cart." : rawMessage || "We could not start your payment. Please check your details and try again.");
      if (orderId) {
        try {
          // Use the local order ID: React state may not have updated yet when
          // the first STK request fails immediately after order creation.
          const status = await getPrintOrderPaymentStatus({data:{orderId,statusToken:orderStatusToken}});
          setPaymentStatus(status.status);
          if (status.status === "payment_pending") {
            setPaymentMessage("An M-Pesa request is already pending for this order. Check your phone and wait for Safaricom's confirmation before trying again.");
          } else if (status.status === "paid") {
            setPaymentMessage("Payment confirmed by Safaricom. Your order is now confirmed.");
            clear();
          } else if (status.status === "payment_failed") {
            setPaymentMessage("The M-Pesa prompt failed. The payment lock has been released. Select Retry payment on this order to send a fresh prompt.");
          }
        } catch { /* Keep the original payment error visible. */ }
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!ready) return <div className="min-h-[65svh] bg-paper px-5 py-20 text-center text-sm text-muted-foreground">Loading your cart…</div>;

  if (paymentStatus === "paid") return (
    <section className="min-h-[70svh] bg-paper px-5 py-16">
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-paper-2/60 p-8 text-center sm:p-12">
        <PackageCheck className="mx-auto h-12 w-12 text-emerald-600" />
        <p className="mt-5 text-xs font-bold uppercase tracking-[.18em] text-muted-foreground">Payment confirmed</p>
        <h1 className="mt-2 font-display text-3xl tracking-tight">Thank you for your order</h1>
        <p className="mt-2 text-sm text-muted-foreground">Order {createdOrderNumber} has been paid successfully using {paymentMethod === "paypal" ? "PayPal" : "M-Pesa"}.</p>
        <Button type="button" variant="brand" className="mt-6 w-full rounded-full" onClick={() => {
          try { downloadBrandedDocument({ kind: "RECEIPT", number: createdOrderNumber, date: new Date().toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "long", year: "numeric" }), recipient: name, email, title: "Online printing order", description: "Payment for your Muchera Origin online print order has been verified by the payment provider.", lines: completedItems.map(item => ({ label: item.name, value: item.quantity + " " + item.unit })), totalLabel: "AMOUNT PAID", total: money(completedAmount), note: "This receipt confirms payment status recorded by Muchera Origin." }); } catch (error) { setPaymentMessage(error instanceof Error ? error.message : "The receipt could not be opened."); }
        }}>Download payment receipt PDF</Button>
        {paymentMessage && <p role="status" className="mt-4 text-xs text-muted-foreground">{paymentMessage}</p>}
        <a href={"/track?order="+encodeURIComponent(createdOrderId)+"&token="+encodeURIComponent(createdOrderToken)} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">Track your order</a>
        <Button asChild variant="outline" className="mt-3 w-full rounded-full"><Link to="/services/printing">Continue shopping</Link></Button>
      </div>
    </section>
  );

  if (!displayItems.length) return (
    <section className="min-h-[70svh] bg-paper px-5 py-16">
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-paper-2/60 p-8 text-center sm:p-12">
        <PackageCheck className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-5 font-display text-3xl tracking-tight">Your cart is empty</h1>
        <p className="mt-2 text-sm text-muted-foreground">Add a print service before heading to checkout.</p>
        <Button asChild variant="brand" className="mt-6 rounded-full"><Link to="/services/printing">Browse printing services</Link></Button>
      </div>
    </section>
  );

  return (
    <section className="min-h-screen bg-paper px-4 pb-28 pt-4 sm:px-6 sm:pb-16 sm:pt-8">
      <div className="mx-auto max-w-6xl">
        <Link to="/services/printing" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition hover:text-ink"><ArrowLeft className="h-4 w-4" /> Continue shopping</Link>
        <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-12">
          <div className="min-w-0">
            <div className="mb-4"><h1 className="font-display text-3xl font-medium tracking-[-0.045em] sm:text-4xl">Checkout</h1></div>

            <form id="checkout-form" onSubmit={submitOrder} className="space-y-4">
              {paymentMessage && paymentStatus !== "paid" && (paymentStatus === "payment_pending" ? (
                <div role="status" aria-live="polite" className="overflow-hidden rounded-xl border border-line bg-paper-2 p-4 text-sm">
                  <div className="flex items-start gap-3">
                    <span className="relative mt-0.5 grid h-10 w-10 shrink-0 place-items-center" aria-hidden="true">
                      <span className={`absolute inset-0 rounded-full bg-emerald-500/15 ${slowPending ? "" : "motion-safe:animate-ping motion-reduce:animate-none"}`} />
                      <span className={`absolute inset-1 rounded-full border border-emerald-600/30 ${slowPending ? "" : "motion-safe:animate-pulse motion-reduce:animate-none"}`} />
                      <span className="relative grid h-8 w-8 place-items-center rounded-full bg-emerald-600 text-white shadow-sm">
                        <LoaderCircle className={`h-4 w-4 ${slowPending ? "" : "motion-safe:animate-spin motion-reduce:animate-none"}`} />
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">M-Pesa payment · Live status</p>
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-semibold ${slowPending ? "bg-amber-500/10 text-amber-700 dark:text-amber-400" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${slowPending ? "bg-amber-500" : "bg-emerald-500 motion-safe:animate-pulse motion-reduce:animate-none"}`} />
                          {slowPending ? "No response yet · unconfirmed" : "Checking with Safaricom"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">{paymentMessage}</p>
                      <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
                        {slowPending ? <><CircleAlert className="h-3.5 w-3.5 text-amber-600" /><span className="ml-1 text-[10px] text-muted-foreground">Safaricom has not confirmed this attempt. We are still reconciling it.</span></> : <><span className="h-1.5 w-1.5 rounded-full bg-emerald-600 motion-safe:animate-bounce motion-reduce:animate-none" /><span className="h-1.5 w-1.5 rounded-full bg-emerald-600/75 motion-safe:animate-bounce motion-reduce:animate-none [animation-delay:150ms]" /><span className="h-1.5 w-1.5 rounded-full bg-emerald-600/50 motion-safe:animate-bounce motion-reduce:animate-none [animation-delay:300ms]" /><span className="ml-1 text-[10px] text-muted-foreground">Waiting for payment confirmation</span></>}
                      </div>
                    </div>
                  </div>
                  {!slowPending && <div className="mt-4 h-1 overflow-hidden rounded-full bg-line" aria-hidden="true"><div className="h-full w-1/3 rounded-full bg-emerald-600 motion-safe:animate-[mpesa-progress_2.4s_ease-in-out_infinite] motion-reduce:animate-none" /></div>}
                  {slowPending && <p className="mt-3 border-t border-line pt-3 text-xs leading-5 text-muted-foreground">No final response has arrived after two minutes. This does not prove the payment failed. Do not pay again yet. Check your M-Pesa messages. If money was deducted, contact Muchera with order {createdOrderNumber} and the M-Pesa code. We will keep checking Safaricom before releasing another attempt.</p>}
                </div>
              ) : (
                <div role="alert" className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{paymentStatus === "payment_cancelled" ? "Payment cancelled" : paymentStatus === "payment_timeout" ? "Payment timed out" : createdOrderNumber ? `Payment not completed · Order ${createdOrderNumber}` : "We couldn't continue"}</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">{paymentMessage}</p>
                    {createdOrderId && <Button type="button" variant="outline" size="sm" className="mt-3 rounded-full" disabled={!canPay} onClick={() => (document.getElementById("checkout-form") as HTMLFormElement | null)?.requestSubmit()}>Retry payment</Button>}
                  </div>
                </div>
              ))}
              <nav aria-label="Checkout progress" className="mb-5">
                <ol className="grid grid-cols-3 gap-2">
                  {stepLabels.map((label, index) => {
                    const state = index < activeStep ? "done" : index === activeStep ? "current" : "todo";
                    return <li key={label}>
                      <button type="button" disabled={index >= activeStep} onClick={() => goToStep(index)} aria-current={state === "current" ? "step" : undefined} className="block w-full text-left disabled:cursor-default">
                        <span className={`block h-1 rounded-full transition-colors ${state === "todo" ? "bg-line" : "bg-ink"}`} />
                        <span className={`mt-2 flex items-center gap-1.5 text-[11px] font-semibold ${state === "todo" ? "text-muted-foreground" : "text-ink"}`}>
                          {state === "done" ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <span className="tabular-nums">{index + 1}</span>}{label}
                        </span>
                      </button>
                    </li>;
                  })}
                </ol>
              </nav>
              {activeStep === 0 && <>
              <section className="rounded-2xl border border-line bg-paper p-4 shadow-[0_8px_30px_-28px_rgba(0,0,0,0.25)] sm:p-7">
                <div className="mb-4"><h2 className="text-lg font-semibold tracking-tight">Contact information</h2><p className="mt-1 text-xs text-muted-foreground">Have an account? <Link to="/projects" className="font-semibold text-ink underline underline-offset-4">Sign in</Link> to fill this in for you.</p></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2"><Label htmlFor="checkout-name" className={labelClass}>Full name</Label><Input id="checkout-name" autoComplete="name" value={name} onChange={event => setName(event.target.value)} onBlur={() => markTouched("name")} aria-invalid={fieldError("name") ? true : undefined} aria-describedby={fieldError("name") ? "checkout-name-error" : undefined} placeholder="Your full name" className={`${fieldClass} ${fieldError("name") ? "border-destructive" : ""}`} /><FieldError id="checkout-name-error" message={fieldError("name")} /></div>
                  <div className="space-y-2"><Label htmlFor="checkout-email" className={labelClass}>Email</Label><Input id="checkout-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={event => {const next=event.target.value;if(next.trim().toLowerCase()!==email.trim().toLowerCase()){setDiscountVerified(false);setDiscountCodeSent(false);setDiscountCode("");setDiscountMessage("");}setEmail(next);}} onBlur={() => markTouched("email")} aria-invalid={fieldError("email") ? true : undefined} aria-describedby={fieldError("email") ? "checkout-email-error" : undefined} placeholder="you@example.com" className={`${fieldClass} ${fieldError("email") ? "border-destructive" : ""}`} /><FieldError id="checkout-email-error" message={fieldError("email")} /></div><div className="sm:col-span-2 rounded-xl border border-line bg-paper-2/60 p-4">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" checked={claimDiscount} onChange={event=>{setClaimDiscount(event.target.checked);setDiscountMessage("");if(!event.target.checked){setDiscountVerified(false);setDiscountCodeSent(false);setDiscountCode("");}}} className="mt-1 h-4 w-4 accent-current"/>
                      <span><span className="block text-sm font-semibold">Claim 5% off your first printing order</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">Verify your email to unlock the one-time welcome discount. Guest checkout remains available if you skip the offer.</span></span>
                    </label>
                    {claimDiscount && <div className="mt-4 space-y-3">
                      {!discountCodeSent ? <Button type="button" variant="outline" size="sm" disabled={discountBusy || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())} onClick={()=>void sendDiscountCode()}>{discountBusy ? "Sending code…" : "Email me a verification code"}</Button> : <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                        <Input aria-label="Email verification code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={discountCode} onChange={event=>setDiscountCode(event.target.value.replace(/\D/g,"").slice(0,6))} placeholder="6-digit email code" className={fieldClass}/>
                        <Button type="button" variant="outline" size="sm" disabled={discountBusy || discountVerified || !discountSessionToken} onClick={()=>void confirmDiscountCode()}>{discountBusy ? "Checking…" : discountVerified ? "Email verified" : "Verify code"}</Button>
                      </div>}
                      {discountVerified && <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">5% first-order discount unlocked.</p>}
                      {discountMessage && <p role="status" className="text-xs text-muted-foreground">{discountMessage}</p>}
                    </div>}
                  </div>
                  <div className="sm:col-span-2">
                    <PhoneField id="checkout-phone" label="Phone" value={phone} onChange={setPhone} onBlur={() => markTouched("phone")} error={fieldError("phone")} />
                    <p className="mt-2 text-xs text-muted-foreground">Your M-PESA payment prompt will be sent to this contact number.</p>
                  </div>
                </div>

                <div className={`mt-5 space-y-3 rounded-xl border p-4 ${fieldError("consent") ? "border-destructive" : "border-line"}`}>
                  <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                    <input type="checkbox" id="checkout-privacy" name="privacyAcknowledged" checked={privacyAcknowledged} onChange={event => setPrivacyAcknowledged(event.target.checked)} className="mt-1 h-4 w-4 accent-current" />
                    <span>I have read the <Link to="/privacy" className="underline underline-offset-4">Privacy Policy</Link> and agree to the <Link to="/terms" className="underline underline-offset-4">Terms of Service</Link>.</span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                    <input type="checkbox" id="checkout-age" name="ageConfirmation" checked={ageConfirmation} onChange={event => setAgeConfirmation(event.target.checked)} className="mt-1 h-4 w-4 accent-current" />
                    <span>I am 18 or older, or I am a parent/legal guardian submitting or authorising this order for a person under 18.</span>
                  </label>
                  <FieldError id="checkout-consent-error" message={fieldError("consent")} />
                </div>
              </section>
              <section className="rounded-2xl border border-line bg-paper p-4 sm:p-7">
                <button type="button" aria-expanded={businessOpen} aria-controls="checkout-business" onClick={() => setBusinessOpen(value => !value)} className="flex w-full items-center justify-between gap-3 text-left">
                  <span><span className="block text-base font-semibold tracking-tight">Need a tax invoice? <span className="font-normal text-muted-foreground">(optional)</span></span><span className="mt-1 block text-xs text-muted-foreground">Add business details for an eTIMS invoice</span></span>
                  <span aria-hidden="true" className="text-xl text-muted-foreground">{businessOpen ? "−" : "+"}</span>
                </button>
                {businessOpen && <div id="checkout-business" className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 sm:col-span-2"><Checkbox checked={needEtims} onCheckedChange={value => setNeedEtims(value === true)} className="mt-0.5" /><span><span className="block text-sm font-semibold">I need an eTIMS receipt</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">Request a KRA-compliant electronic tax invoice for this order. We’ll confirm availability before processing.</span></span></label>
                  {needEtims && <>
                    <div className="space-y-2"><Label htmlFor="checkout-company" className={labelClass}>Company name</Label><Input id="checkout-company" autoComplete="organization" value={company} onChange={event => setCompany(event.target.value)} onBlur={() => markTouched("company")} aria-invalid={fieldError("company") ? true : undefined} aria-describedby={fieldError("company") ? "checkout-company-error" : undefined} placeholder="Your company" className={`${fieldClass} ${fieldError("company") ? "border-destructive" : ""}`} /><FieldError id="checkout-company-error" message={fieldError("company")} /></div>
                    <div className="space-y-2"><Label htmlFor="checkout-kra" className={labelClass}>KRA PIN</Label><Input id="checkout-kra" autoCapitalize="characters" value={kraPin} onChange={event => setKraPin(event.target.value.toUpperCase())} onBlur={() => markTouched("kraPin")} aria-invalid={fieldError("kraPin") ? true : undefined} aria-describedby={fieldError("kraPin") ? "checkout-kra-error" : undefined} placeholder="Your PIN" className={`${fieldClass} ${fieldError("kraPin") ? "border-destructive" : ""}`} /><FieldError id="checkout-kra-error" message={fieldError("kraPin")} /></div>
                  </>}
                </div>}
              </section>
                <div className="hidden justify-end sm:flex"><Button type="button" variant="brand" className="h-12 w-full rounded-full sm:w-auto sm:px-8" onClick={handleContinue}>Continue to delivery <ArrowRight className="ml-2 h-4 w-4"/></Button></div>
              </>}
              {activeStep === 1 && <>
              <section className="rounded-2xl border border-line bg-paper p-4 sm:p-7">
                <div className="mb-4"><h2 className="text-lg font-semibold tracking-tight">Delivery & timing</h2></div>
                <div role="radiogroup" aria-label="Fulfilment method" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button type="button" role="radio" aria-checked={fulfilment === "delivery"} onClick={() => {setFulfilment("delivery");setDeliveryQuote(null);setDeliveryQuoteError("");}} className={`rounded-xl border p-4 text-left transition ${fulfilment === "delivery" ? "border-ink bg-paper-2/70 ring-1 ring-ink" : "border-line hover:border-ink/40"}`}>
                    <Truck className="h-5 w-5" /><span className="mt-3 block text-sm font-semibold">Rider delivery</span><span className="mt-1 block text-lg font-bold">{freeNairobiDelivery ? "Free delivery" : deliveryQuote ? money(deliveryQuote.deliveryFee) : "From KES 180"}</span><span className="mt-1 block text-[11px] text-muted-foreground">Door-to-door · distance-based</span>
                  </button>
                  <button type="button" role="radio" aria-checked={fulfilment === "matatu"} onClick={() => {setFulfilment("matatu");setDeliveryQuote(null);setDeliveryQuoteError("");}} className={`rounded-xl border p-4 text-left transition ${fulfilment === "matatu" ? "border-ink bg-paper-2/70 ring-1 ring-ink" : "border-line hover:border-ink/40"}`}>
                    <PackageCheck className="h-5 w-5" /><span className="mt-3 block text-sm font-semibold">Matatu parcel</span><span className="mt-1 block text-lg font-bold">Lower-cost option</span><span className="mt-1 block text-[11px] text-muted-foreground">Collect at the agreed stage / parcel office</span>
                  </button>
                  <button type="button" role="radio" aria-checked={fulfilment === "pickup"} onClick={() => setFulfilment("pickup")} className={`rounded-xl border p-4 text-left transition ${fulfilment === "pickup" ? "border-ink bg-paper-2/70 ring-1 ring-ink" : "border-line hover:border-ink/40"}`}>
                    <Store className="h-5 w-5" /><span className="mt-3 block text-sm font-semibold">Studio collection</span><span className="mt-1 block text-lg font-bold text-emerald-700">No charge</span><span className="mt-1 block text-[11px] text-muted-foreground">Collect from our Ngara studio</span>
                  </button>
                </div>
                {fulfilment === "delivery" ? <div className="mt-5 grid gap-4">
                  <div className="space-y-2"><Label htmlFor="checkout-address" className={labelClass}>Delivery address</Label><Input id="checkout-address" required autoComplete="street-address" value={address} onChange={event => {setAddress(event.target.value);setDeliveryQuote(null);setDeliveryQuoteError("");}} placeholder="Street, building, apartment" className={fieldClass} /></div>
                  <div className="space-y-2"><Label htmlFor="checkout-zone" className={labelClass}>Delivery zone / area</Label><Input id="checkout-zone" required value={zone} onChange={event => {setZone(event.target.value);setDeliveryQuote(null);setDeliveryQuoteError("");}} placeholder={zone ? "e.g. Westlands, CBD, Kasarani" : "Type your estate, e.g. Roysambu"} className={fieldClass} /><div className="flex flex-wrap gap-2" aria-label="Common Nairobi delivery areas">{["CBD & Ngara","Westlands","Kilimani","Parklands","Kasarani","Other Nairobi"].map(area=><button key={area} type="button" onClick={()=>{setZone(area === "Other Nairobi" ? "" : area);setDeliveryQuote(null);setDeliveryQuoteError("");}} className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${zone.toLowerCase()===area.toLowerCase() ? "border-service-accent bg-service-tint text-service-accent" : "border-line bg-paper hover:border-service-accent"}`}>{area}</button>)}</div><p className="text-[11px] leading-4 text-muted-foreground">These are area shortcuts, not fixed-price zones. Your fee is calculated from the delivery address and driving route.</p></div>
                  <div className="rounded-xl border border-line bg-paper-2/60 p-4 sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">Calculate delivery fee</p><p className="mt-1 text-xs text-muted-foreground">Calculated from our Ngara studio using Google Maps driving distance.</p></div><Button type="button" variant="outline" onClick={()=>void calculateDeliveryFee()} disabled={quotingDelivery || address.trim().length<5 || zone.trim().length<2}>{quotingDelivery ? "Calculating…" : "Calculate fee"}</Button></div>
                    {deliveryQuote && <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm"><span>Road distance: {deliveryQuote.distanceKm.toFixed(1)} km</span>{freeNairobiDelivery ? <span className="inline-flex items-center gap-2"><s className="text-muted-foreground">{money(deliveryQuote.deliveryFee)}</s><strong className="text-emerald-700 dark:text-emerald-400">FREE</strong></span> : <strong>{money(deliveryQuote.deliveryFee)}</strong>}</div>}
                    {freeNairobiDelivery && <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">Your print subtotal qualifies for free Nairobi delivery.</p>}
                    {deliveryQuoteError && <p role="alert" className="mt-2 text-xs text-destructive">{deliveryQuoteError}</p>}
                    <p className="mt-2 text-[11px] text-muted-foreground">KES 150 base fee + KES 30 per kilometre (rounded up). Minimum delivery fee KES 180 for routes of up to 1 km.</p>
                  </div>
                  <div className="space-y-2"><Label htmlFor="checkout-notes" className={labelClass}>Delivery notes <span className="font-normal text-muted-foreground">(optional)</span></Label><textarea id="checkout-notes" rows={3} value={deliveryNotes} onChange={event => setDeliveryNotes(event.target.value)} placeholder="Any special delivery instructions…" className="w-full resize-y rounded-xl border border-line bg-paper px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground/65 focus-visible:border-service-accent focus-visible:ring-2 focus-visible:ring-service-accent/15" /></div>
                </div> : fulfilment === "matatu" ? <div className="mt-5 grid gap-4">
                  <div className="rounded-xl border border-line bg-paper-2/60 p-4">
                    <p className="text-sm font-semibold">Affordable parcel delivery by matatu</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">We’ll confirm the route, parcel office and dispatch arrangement with you before sending. A flat KSh 200 matatu delivery fee is included in your Muchera order total. We’ll confirm the route and parcel handover details with you before dispatch.</p>
                  </div>
                  <div className="space-y-2"><Label htmlFor="checkout-matatu-destination" className={labelClass}>Destination town / area</Label><Input id="checkout-matatu-destination" required value={matatuDestination} onChange={event=>setMatatuDestination(event.target.value)} placeholder="e.g. Nakuru, Thika, Nyeri" className={fieldClass}/></div>
                  <div className="space-y-2"><Label htmlFor="checkout-matatu-route" className={labelClass}>Preferred matatu route / parcel stage</Label><Input id="checkout-matatu-route" required value={matatuRoute} onChange={event=>setMatatuRoute(event.target.value)} placeholder="e.g. route, sacco or preferred parcel office" className={fieldClass}/></div>
                  <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="checkout-matatu-recipient" className={labelClass}>Recipient full name</Label><Input id="checkout-matatu-recipient" required value={matatuRecipient} onChange={event=>setMatatuRecipient(event.target.value)} placeholder="Person collecting the parcel" className={fieldClass}/></div><div className="space-y-2"><Label htmlFor="checkout-matatu-phone" className={labelClass}>Recipient phone number</Label><Input id="checkout-matatu-phone" required type="tel" value={matatuRecipientPhone} onChange={event=>setMatatuRecipientPhone(event.target.value)} placeholder="+254 7xx xxx xxx" className={fieldClass}/></div></div>
                  <div className="space-y-2"><Label htmlFor="checkout-matatu-notes" className={labelClass}>Parcel instructions <span className="font-normal text-muted-foreground">(optional)</span></Label><textarea id="checkout-matatu-notes" rows={3} value={deliveryNotes} onChange={event=>setDeliveryNotes(event.target.value)} placeholder="Preferred departure time, parcel office, or other instructions…" className="w-full resize-y rounded-xl border border-line bg-paper px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground/65 focus-visible:border-service-accent focus-visible:ring-2 focus-visible:ring-service-accent/15"/></div>
                  {deliveryQuoteError&&<p role="alert" className="text-xs text-destructive">{deliveryQuoteError}</p>}
                </div> : <div className="mt-5 flex gap-3 rounded-xl bg-paper-2/70 p-4 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><span><strong>MUCHERA ORIGIN — Ngara, Nairobi</strong><span className="mt-1 block text-xs text-muted-foreground">We’ll message you when your order is ready for collection.</span></span></div>}
              </section>

              <section className="rounded-2xl border border-line bg-paper p-5 sm:p-7">
                <div className="mb-3"><h3 className="text-sm font-semibold tracking-tight">Turnaround time</h3></div>
                <div role="radiogroup" aria-label="Turnaround time" className="grid gap-2">
                  {([{value:"Standard",time:"Same-day or next-day · usually within 24 hours",fee:0},{value:"Rush",time:"Same-day · within 4 hours",fee:300}] as const).map(option => {const disabled=option.value==="Rush"&&!rushEligible;return <button key={option.value} type="button" role="radio" aria-checked={speed === option.value} aria-disabled={disabled} disabled={disabled} onClick={() => setSpeed(option.value)} className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${speed === option.value ? "border-ink bg-paper-2/70 ring-1 ring-ink" : "border-line hover:border-ink/40"} ${disabled ? "cursor-not-allowed opacity-45" : ""}`}><span className="flex min-w-0 flex-col gap-1 text-sm font-semibold">{option.value}<span className="font-normal text-muted-foreground">· {option.time}</span>{option.value==="Rush" && <span className="text-[10px] font-medium text-muted-foreground">Nairobi only</span>}</span><span className="shrink-0 text-sm font-semibold tabular-nums">{option.fee ? `+${money(option.fee)}` : "Free"}</span></button>;})}
                </div>
                <p className="mt-3 text-[11px] leading-5 text-muted-foreground">Turnaround starts after artwork approval and payment confirmation. Rush is same-day within 4 hours, costs KES 300 and is available in Nairobi only. Standard is same-day or next-day, usually within 24 hours.</p>
                <div className="mt-5 space-y-2"><Label htmlFor="checkout-date" className={labelClass}>Preferred {fulfilment === "delivery" ? "delivery" : "pickup"} date <span className="font-normal text-muted-foreground">(optional)</span></Label><Input id="checkout-date" type="date" min={minimumDate} value={preferredDate} onChange={event => setPreferredDate(event.target.value)} className={fieldClass} /><p className="text-[11px] text-muted-foreground">{preferredDateLabel ? `${preferredDateLabel}. We’ll confirm the earliest available date based on your turnaround.` : "We’ll confirm the earliest available date based on your selected turnaround."}</p></div>
              </section>


                <div className="hidden gap-3 sm:flex"><Button type="button" variant="outline" className="h-12 flex-1 rounded-full" onClick={goBack}>Back</Button><Button type="button" variant="brand" className="h-12 flex-1 rounded-full" onClick={handleContinue}>Review order <ArrowRight className="ml-2 h-4 w-4"/></Button></div>
              </>}
              {activeStep === 2 && <>
                <section className="rounded-2xl border border-line bg-paper p-4 sm:p-7">
                  <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold tracking-tight">Review your order</h2><p className="mt-1 text-xs text-muted-foreground">{createdOrderId ? `Saved order ${createdOrderNumber} · this is the exact order being paid for.` : "Check your items, fulfilment and total before paying."}</p>{savedAttemptMismatch && <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-900">Your current cart has changed. This screen deliberately shows the saved order only, so the displayed items and amount always match the payment request. Once any pending M-Pesa request is resolved, discard this attempt to check out the current cart.</p>}</div><div className="flex shrink-0 flex-wrap justify-end gap-3">{createdOrderId && paymentStatus !== "payment_pending" && paymentStatus !== "paid" && !submitting && <button type="button" className="text-xs font-semibold text-destructive underline underline-offset-4" onClick={discardCheckoutAttempt}>Discard saved attempt</button>}{!createdOrderId && <button type="button" className="text-xs font-semibold underline underline-offset-4" onClick={()=>goToStep(1)}>Edit delivery</button>}</div></div>
                  <div className="mt-4 divide-y divide-line">{displayItems.map((item,index)=><div key={item.slug+"-"+index} className="flex justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{item.name}</p><p className="mt-1 text-xs text-muted-foreground">{item.quantity} {item.unit}</p></div><span className="shrink-0 font-semibold">{orderEstimate({...item,speed:"Standard"}).total===null?"Quote":money(orderEstimate({...item,speed:"Standard"}).total??0)}</span></div>)}</div>
                  <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><strong>{money(displayEstimate.knownTotal)}</strong></div>{claimDiscount && discountVerified && <div className="flex justify-between text-emerald-700 dark:text-emerald-400"><span>First-order discount (5%)</span><strong>−{money(Math.round(displayEstimate.knownTotal * 0.05))}</strong></div>}<div className="flex justify-between gap-3"><span className="text-muted-foreground">Delivery</span><strong className="text-right">{deliverySummary}</strong></div><div className="flex justify-between"><span className="text-muted-foreground">{speed} turnaround</span><strong>{speedFee?money(speedFee):"No extra"}</strong></div><div className="flex justify-between border-t border-line pt-3 text-base"><strong>Estimated total</strong><strong className="text-xl">{money(displayTotal)}</strong></div></div>

                  <section className="mt-5 space-y-3" aria-labelledby="checkout-payment-method">
                    <div><h3 id="checkout-payment-method" className="text-sm font-bold text-ink">Choose how to pay</h3><p className="mt-1 text-xs text-muted-foreground">Your order is saved before payment. Choose one provider for this attempt.</p></div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <button type="button" role="radio" aria-checked={paymentMethod === "mpesa"} onClick={() => choosePaymentMethod("mpesa")} disabled={!!createdOrderId && paymentStatus === "payment_pending"} className={"rounded-2xl border p-4 text-left transition " + (paymentMethod === "mpesa" ? "border-service-accent bg-service-tint/40 ring-1 ring-service-accent" : "border-line hover:border-ink/40")}>
                        <span className="flex items-center justify-between gap-2"><strong className="text-sm">M-Pesa STK Push</strong>{paymentMethod === "mpesa" && <Check className="h-4 w-4 text-service-accent" />}</span>
                        <span className="mt-1 block text-xs leading-5 text-muted-foreground">Pay from your Kenyan mobile number. Confirmation is matched automatically.</span>
                        <span className="mt-2 inline-block rounded-full bg-service-accent px-2 py-0.5 text-[10px] font-bold text-white">RECOMMENDED</span>
                      </button>
                      <button type="button" role="radio" aria-checked={paymentMethod === "paypal"} onClick={() => choosePaymentMethod("paypal")} disabled={!!createdOrderId && paymentStatus === "payment_pending"} className={"rounded-2xl border p-4 text-left transition " + (paymentMethod === "paypal" ? "border-service-accent bg-service-tint/40 ring-1 ring-service-accent" : "border-line hover:border-ink/40")}>
                        <span className="flex items-center justify-between gap-2"><strong className="text-sm">PayPal</strong>{paymentMethod === "paypal" && <Check className="h-4 w-4 text-service-accent" />}</span>
                        <span className="mt-1 block text-xs leading-5 text-muted-foreground">Continue to PayPal to approve payment securely. The final charge is shown in USD.</span>
                      </button>
                    </div>
                    {paymentMethod === "mpesa" ? <p className="text-xs text-muted-foreground">We’ll send an STK Push to +254 {[localPhone(phone).slice(0,3),localPhone(phone).slice(3,6),localPhone(phone).slice(6,9)].filter(Boolean).join(" ")}. No prompt is sent until you press the payment button.</p> : <p className="text-xs text-muted-foreground">You’ll be redirected to PayPal. Your order is marked paid only after PayPal confirms the exact saved amount.</p>}
                  </section>
                  <Button type="button" variant="outline" className="mt-4 h-11 w-full rounded-full" disabled={itemsMissingArtwork || displayEstimate.needsQuote || (fulfilment === "delivery" && !deliveryQuote)} onClick={downloadProformaInvoice}>Need procurement approval? Download proforma (PDF)</Button>
                  <p className="mt-2 text-[11px] leading-5 text-muted-foreground">The proforma includes an alternative M-Pesa Till instruction. Manual Till payments may need additional verification before your order can proceed. Valid for 7 days; not a tax invoice.</p>
                </section>
                <div className="hidden gap-3 sm:flex"><Button type="button" variant="outline" className="h-12 flex-1 rounded-full" onClick={goBack}>Back</Button><Button type="submit" variant="brand" disabled={!canPay} className="h-12 flex-1 rounded-full">{submitting ? "Preparing payment…" : paymentStatus === "payment_pending" ? "Payment processing…" : createdOrderId ? (paymentMethod === "paypal" ? "Retry PayPal" : "Retry M-Pesa") : (paymentMethod === "paypal" ? "Continue to PayPal" : "Pay with M-Pesa")} <ArrowRight className="ml-2 h-4 w-4"/></Button></div>
              </>}
            </form>
          </div>

          <aside className="hidden lg:sticky lg:top-6 lg:block">
            <div className="rounded-2xl border border-line bg-paper p-5 shadow-[0_14px_40px_-32px_rgba(0,0,0,0.35)] sm:p-6">
              <div className="flex items-center justify-between"><h2 className="text-lg font-semibold tracking-tight">Order summary</h2><span className="rounded-full bg-paper-2 px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">{displayItems.length} {displayItems.length === 1 ? "item" : "items"}</span></div>
              <div className="mt-5 max-h-64 space-y-4 overflow-y-auto">
                {displayItems.map((item, index) => <div key={`${item.slug}-${index}`} className="flex justify-between gap-3 text-sm"><div className="min-w-0"><p className="font-semibold">{item.name}</p><p className="mt-1 text-xs text-muted-foreground">{item.quantity} {item.unit}</p></div><span className="shrink-0 text-right text-xs font-semibold">{orderEstimate({ ...item, speed: "Standard" }).total === null ? "Quote" : money(orderEstimate({ ...item, speed: "Standard" }).total ?? 0)}</span></div>)}
              </div>
              <div className="mt-5 space-y-3 border-t border-line pt-4 text-sm">
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Subtotal</span><span className="font-medium">{money(displayEstimate.knownTotal)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Delivery</span><span className="text-right font-medium">{deliverySummary}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">{speed} turnaround</span><span className="font-medium">{speedFee ? `+${money(speedFee)}` : "Free"}</span></div>
              </div>
              <div className="mt-4 flex items-end justify-between border-t border-line pt-4"><span className="font-semibold">Estimated total</span><span className="text-2xl font-bold tracking-tight">{money(displayTotal)}</span></div>
              {displayEstimate.needsQuote && <p className="mt-2 text-[11px] leading-5 text-muted-foreground">Some items need a custom quote and cannot be paid online yet. Please remove those items and request a quote from the studio.</p>}
              {itemsMissingArtwork && <p role="alert" className="mt-2 text-[11px] leading-5 text-destructive">Your artwork needs to be re-uploaded before payment. Return to the relevant service page, upload each print-ready file again, then add the job to your cart.</p>}
              <Button type="submit" form="checkout-form" variant="brand" disabled={activeStep !== 2 || !canPay} className="mt-5 hidden h-12 w-full rounded-full text-sm font-semibold sm:flex">{submitting ? "Preparing payment…" : paymentStatus === "payment_pending" ? "Payment is processing…" : paymentStatus === "paid" ? "Payment confirmed" : createdOrderId ? (paymentMethod === "paypal" ? "Retry PayPal on this order" : "Retry M-Pesa on this order") : <>{paymentMethod === "paypal" ? "Continue to PayPal" : "Pay with M-Pesa"} <ArrowRight className="ml-2 h-4 w-4" /></>}</Button>{activeStep === 2 && <p className="mt-2 text-center text-[11px] leading-4 text-muted-foreground">{paymentMethod === "paypal" ? "PayPal secure checkout" : "Safaricom M-Pesa STK Push"} · Pickup is free; matatu delivery is KES 200; rider delivery is calculated at checkout.</p>}
              {displayEstimate.needsQuote ? <p className="mt-2 text-center text-[11px] leading-5 text-muted-foreground">This cart includes an item that needs a custom quote. Please request pricing from the studio before paying online.</p> : fulfilment === "delivery" && !deliveryQuote ? <p className="mt-2 text-center text-[11px] leading-5 text-muted-foreground">Calculate your delivery fee to enable M-Pesa checkout, or select free studio pickup.</p> : null}
              {paymentStatus === "paid" && <Button type="button" variant="outline" className="mt-3 w-full rounded-full" onClick={() => {
                try {
                  downloadBrandedDocument({
                    kind: "RECEIPT",
                    number: createdOrderNumber,
                    date: new Date().toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "long", year: "numeric" }),
                    recipient: name,
                    email,
                    title: "Online printing order",
                    description: "Payment for your Muchera Origin online print order has been verified by the payment provider.",
                    lines: [
                      ...displayItems.map(item => ({ label: item.name, value: item.quantity + " " + item.unit })),
                      { label: "Fulfilment", value: fulfilment === "delivery" ? "Delivery" : fulfilment === "matatu" ? "Matatu delivery" : "Free studio pickup" },
                      { label: "Turnaround", value: speed },
                      { label: "Payment method", value: paymentMethod === "paypal" ? "PayPal · Verified" : "M-Pesa STK Push · Verified" },
                    ],
                    totalLabel: "AMOUNT PAID",
                    total: money(displayTotal),
                    note: "This receipt confirms payment status recorded by Muchera Origin. Keep it for your records.",
                  });
                } catch (error) { setPaymentMessage(error instanceof Error ? error.message : "The receipt could not be opened."); }
              }}><ArrowRight className="mr-2 h-4 w-4" />Download payment receipt PDF</Button>}<p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">Your order is marked paid only after the selected payment provider confirms the transaction.</p>
              <div className="mt-5 border-t border-line pt-5"><p className="text-xs font-semibold">Payment method</p><div className="mt-3 flex items-center gap-3 rounded-xl border border-line p-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-xs font-black text-emerald-700">{paymentMethod === "paypal" ? "P" : "M"}</span><span><strong className="block text-sm">{paymentMethod === "paypal" ? "PayPal" : "M-Pesa STK Push"}</strong><span className="text-xs text-muted-foreground">{paymentMethod === "paypal" ? "Secure PayPal checkout." : "Pay securely from your phone."}</span></span></div></div>
            </div>
            <p className="mt-4 text-center text-[11px] text-muted-foreground">Need help? <a className="font-semibold text-ink underline underline-offset-4" href={contact.whatsapp} target="_blank" rel="noreferrer">Chat with Muchera</a></p>
          </aside>
        </div>
      </div>
      <div className="checkout-mobile-pay fixed inset-x-0 bottom-0 z-50 border-t border-line bg-paper/95 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 shadow-[0_-12px_32px_-24px_rgba(0,0,0,0.4)] backdrop-blur-xl sm:hidden" role="region" aria-label="Checkout action">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
          {activeStep > 0 && <Button type="button" variant="outline" size="icon" aria-label="Back" onClick={goBack} className="h-12 w-12 shrink-0 rounded-full"><ArrowLeft className="h-4 w-4" /></Button>}
          <div className="min-w-0 shrink-0"><strong className="block text-sm font-bold tabular-nums">{money(displayTotal)}</strong><span className="text-[10px] text-muted-foreground">{itemCountLabel}</span></div>
          <Button type="button" variant="brand" className="h-12 min-w-0 flex-1 rounded-full px-4 text-sm font-semibold" disabled={activeStep === 2 && !canPay} onClick={handleContinue}>
            {activeStep === 2 ? (submitting ? "Preparing…" : paymentStatus === "payment_pending" ? "Payment processing…" : createdOrderId ? (paymentMethod === "paypal" ? "Retry PayPal" : "Retry M-Pesa") : (paymentMethod === "paypal" ? "Continue to PayPal" : "Pay with M-Pesa")) : "Continue"} <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
          {activeStep === 2 && <p className="mt-1 w-full text-center text-[10px] leading-4 text-muted-foreground">{paymentMethod === "paypal" ? "PayPal secure checkout" : "Safaricom M-Pesa STK Push"} · Free studio pickup or delivery fee confirmed before payment.</p>}
        </div>
      </div>
    </section>
  );
}
