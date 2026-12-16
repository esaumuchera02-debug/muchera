import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, MapPin, PackageCheck, Store, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { createPrintOrder, getPrintDeliveryQuote, getPrintOrderPaymentStatus, requestPrintOrderPayment } from "@/lib/print-checkout.functions";
import { usePrintCart } from "@/components/site/PrintCart";
import { cartEstimate } from "@/lib/print-cart";
import { orderEstimate } from "@/lib/print-order";
import { downloadBrandedDocument } from "@/lib/branded-document";
import { supabase } from "@/integrations/supabase/client";
import { contact } from "@/lib/site";

type Fulfilment = "delivery" | "pickup";
type Speed = "Standard" | "Express" | "Rush";
const money = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;
const fieldClass = "h-12 rounded-xl border-line bg-paper px-4 text-sm shadow-none placeholder:text-muted-foreground/65 focus-visible:border-service-accent focus-visible:ring-2 focus-visible:ring-service-accent/15";
const labelClass = "text-xs font-semibold text-ink";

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
  const [phone, setPhone] = useState("");
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [createdOrderNumber, setCreatedOrderNumber] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState("");
  const [createdOrderToken, setCreatedOrderToken] = useState("");
  const [completedItems, setCompletedItems] = useState<typeof items>([]);
  const [completedAmount, setCompletedAmount] = useState(0);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [company, setCompany] = useState("");
  const [kraPin, setKraPin] = useState("");
  const [needEtims, setNeedEtims] = useState(false);
  const [fulfilment, setFulfilment] = useState<Fulfilment>("pickup");
  const [address, setAddress] = useState("");
  const [zone, setZone] = useState("");
  const [deliveryQuote, setDeliveryQuote] = useState<{distanceKm:number;deliveryFee:number}|null>(null);
  const [quotingDelivery, setQuotingDelivery] = useState(false);
  const [deliveryQuoteError, setDeliveryQuoteError] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [speed, setSpeed] = useState<Speed>("Standard");
  const [preferredDate, setPreferredDate] = useState("");
  const [businessOpen, setBusinessOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const [ageConfirmation, setAgeConfirmation] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!active || !data.user) return;
      const user = data.user;
      setEmail(user.email ?? "");
      const metadataName = user.user_metadata?.["full_name"] ?? user.user_metadata?.["name"] ?? "";
      setName(typeof metadataName === "string" ? metadataName : "");
      const metadataPhone = String(user.user_metadata?.["phone"] ?? "");
      setPhone(metadataPhone);
      setMpesaPhone(metadataPhone);
      setAddress(String(user.user_metadata?.["delivery_address"] ?? ""));
      setZone(String(user.user_metadata?.["delivery_zone"] ?? ""));
    });
    return () => { active = false; };
  }, []);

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
        }
        if (result.status === "payment_failed") setPaymentMessage("The M-Pesa prompt was not completed. You can retry payment on this same order; you do not need to create another order.");
      } catch { /* Keep waiting if the status endpoint is briefly unavailable. */ }
    };
    void poll();
    const interval = window.setInterval(() => { void poll(); }, 4000);
    return () => { active = false; window.clearInterval(interval); };
  }, [createdOrderId, createdOrderToken, paymentStatus, clear]);

  const estimate = useMemo(() => cartEstimate(items.map(item => ({ ...item, speed: "Standard" }))), [items]);
  const deliveryFee = fulfilment === "delivery" ? deliveryQuote?.deliveryFee ?? 0 : 0;
  const speedFee = speed === "Express" ? 500 : speed === "Rush" ? 1500 : 0;
  const total = estimate.knownTotal + deliveryFee + speedFee;
  const minimumDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);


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

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || paymentStatus === "payment_pending" || paymentStatus === "paid") return;
    if (!createdOrderId && !items.length) return;
    if (!createdOrderId && fulfilment === "delivery" && !deliveryQuote) {
      setDeliveryQuoteError("Calculate your delivery fee before continuing to payment.");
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
          name,email,phone,company:needEtims?company.trim():undefined,kraPin:needEtims?kraPin.trim():undefined,etims:needEtims,fulfilment,address,zone,deliveryNotes,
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
        if (fulfilment === "delivery") setDeliveryQuote({distanceKm:created.distanceKm,deliveryFee:created.deliveryFee});
      }
      await requestPrintOrderPayment({data:{orderId,statusToken:orderStatusToken,phone:mpesaPhone || phone}});
      setPaymentStatus("payment_pending");
      setPaymentMessage(`M-Pesa prompt sent to ${mpesaPhone || phone}. Check your phone and enter your M-Pesa PIN. We are waiting for Safaricom to confirm payment.`);
    } catch(error) {
      setPaymentMessage(error instanceof Error ? error.message : "We couldn't start your payment. Please check your details and try again.");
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
        <p className="mt-2 text-sm text-muted-foreground">Order {createdOrderNumber} has been confirmed by Safaricom.</p>
        <Button type="button" variant="brand" className="mt-6 w-full rounded-full" onClick={() => {
          try { downloadBrandedDocument({ kind: "RECEIPT", number: createdOrderNumber, date: new Date().toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "long", year: "numeric" }), recipient: name, email, title: "Online printing order", description: "Payment for your Muchera Origin online print order has been verified by Safaricom.", lines: completedItems.map(item => ({ label: item.name, value: item.quantity + " " + item.unit })), totalLabel: "AMOUNT PAID", total: money(completedAmount), note: "This receipt confirms payment status recorded by Muchera Origin." }); } catch (error) { setPaymentMessage(error instanceof Error ? error.message : "The receipt could not be opened."); }
        }}>Download payment receipt PDF</Button>
        {paymentMessage && <p role="status" className="mt-4 text-xs text-muted-foreground">{paymentMessage}</p>}
        <Button asChild variant="outline" className="mt-3 w-full rounded-full"><Link to="/services/printing">Continue shopping</Link></Button>
      </div>
    </section>
  );

  if (!items.length) return (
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
    <section className="min-h-screen bg-paper px-4 pb-44 pt-8 sm:px-6 sm:pb-16 sm:pt-12">
      <div className="mx-auto max-w-6xl">
        <Link to="/services/printing" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition hover:text-ink"><ArrowLeft className="h-4 w-4" /> Continue shopping</Link>
        <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-12">
          <div className="min-w-0">
            <div className="mb-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">Almost there</p>
              <h1 className="mt-2 font-display text-4xl font-medium tracking-[-0.045em] sm:text-5xl">Checkout</h1>
              <p className="mt-2 max-w-xl text-xs leading-5 text-muted-foreground sm:mt-3 sm:text-sm sm:leading-6">Complete your details and pay securely using an M-Pesa STK Push. Your order is confirmed once Safaricom verifies payment.</p>
            </div>

            <form id="checkout-form" onSubmit={submitOrder} className="space-y-4">
              <div className="mb-5 grid grid-cols-3 gap-2" aria-label="Checkout progress">
                {["Contact","Fulfilment","Review & pay"].map((label,index)=><button key={label} type="button" onClick={()=>{if(index<activeStep)setActiveStep(index);}} disabled={index>activeStep} className={`min-w-0 rounded-xl border px-2 py-3 text-left transition ${activeStep===index?"border-ink bg-ink text-white":"border-line bg-paper text-muted-foreground"}`}>
                  <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide"><span className={`grid h-5 w-5 place-items-center rounded-full text-[10px] ${activeStep===index?"bg-white text-ink":"bg-paper-2 text-ink"}`}>{index+1}</span>{label}</span>
                </button>)}
              </div>
              {activeStep === 0 && <>
              <section className="rounded-2xl border border-line bg-paper p-4 shadow-[0_8px_30px_-28px_rgba(0,0,0,0.25)] sm:p-7">
                <div className="mb-6 flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">01 / Your details</p><h2 className="mt-1 text-lg font-semibold tracking-tight">Contact information</h2></div><span className="rounded-full bg-paper-2 px-3 py-1 text-[10px] font-semibold text-muted-foreground">Required</span></div>
                <div className="mb-5 rounded-xl bg-paper-2/70 px-4 py-3 text-xs text-muted-foreground">Signed-in details are filled automatically when you’re logged in. You can still checkout as a guest.</div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2"><Label htmlFor="checkout-name" className={labelClass}>Name *</Label><Input id="checkout-name" required autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="Your full name" className={fieldClass} /></div>
                  <div className="space-y-2"><Label htmlFor="checkout-email" className={labelClass}>Email *</Label><Input id="checkout-email" type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" className={fieldClass} /></div>
                  <div className="space-y-2 sm:col-span-2"><Label htmlFor="checkout-phone" className={labelClass}>Phone *</Label><Input id="checkout-phone" type="tel" required autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} placeholder="+254 7XX XXX XXX" className={fieldClass} /></div>
                  <div className="space-y-2 sm:col-span-2"><Label htmlFor="checkout-mpesa-phone" className={labelClass}>M-Pesa phone number *</Label><Input id="checkout-mpesa-phone" type="tel" required autoComplete="tel" value={mpesaPhone} onChange={event => setMpesaPhone(event.target.value)} placeholder="07XX XXX XXX" className={fieldClass} /><p className="text-[11px] text-muted-foreground">We’ll send an STK Push payment prompt to this number.</p></div>
                </div>

                <div className="mt-5 space-y-3 rounded-xl border border-line p-4">
                  <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                    <input type="checkbox" id="checkout-privacy" name="privacyAcknowledged" required checked={privacyAcknowledged} onChange={event => setPrivacyAcknowledged(event.target.checked)} className="mt-1 h-4 w-4 accent-current" />
                    <span>I have read the <Link to="/privacy" className="underline underline-offset-4">Privacy Policy</Link> and <Link to="/terms" className="underline underline-offset-4">Terms of Service</Link>. <span className="text-muted-foreground">(Required)</span></span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                    <input type="checkbox" id="checkout-age" name="ageConfirmation" required checked={ageConfirmation} onChange={event => setAgeConfirmation(event.target.checked)} className="mt-1 h-4 w-4 accent-current" />
                    <span>I am 18 or older, or I am a parent/legal guardian submitting or authorising this order for a person under 18. <span className="text-muted-foreground">(Required)</span></span>
                  </label>
                </div>
              </section>
              <section className="rounded-2xl border border-line bg-paper p-4 sm:p-7">
                <button type="button" onClick={() => setBusinessOpen(value => !value)} className="flex w-full items-center justify-between gap-3 text-left">
                  <span><span className="block text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">02 / Optional</span><span className="mt-1 block text-lg font-semibold tracking-tight">Business details</span><span className="mt-1 block text-xs text-muted-foreground">For companies that need an eTIMS tax invoice</span></span>
                  <span className="text-xl text-muted-foreground">{businessOpen ? "−" : "+"}</span>
                </button>
                {businessOpen && <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2"><Label htmlFor="checkout-company" className={labelClass}>Company name</Label><Input id="checkout-company" required={needEtims} value={company} onChange={event => setCompany(event.target.value)} placeholder="Your company" className={fieldClass} /></div>
                  <div className="space-y-2"><Label htmlFor="checkout-kra" className={labelClass}>KRA PIN</Label><Input id="checkout-kra" required={needEtims} value={kraPin} onChange={event => setKraPin(event.target.value.toUpperCase())} placeholder="Your PIN" className={fieldClass} /></div>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 sm:col-span-2"><Checkbox checked={needEtims} onCheckedChange={value => setNeedEtims(value === true)} className="mt-0.5" /><span><span className="block text-sm font-semibold">I need an eTIMS receipt</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">Request a KRA-compliant electronic tax invoice for this order. We’ll confirm availability before processing.</span></span></label>
                </div>}
              </section>
                <div className="flex justify-end"><Button type="button" variant="brand" className="h-12 w-full rounded-full sm:w-auto sm:px-8" onClick={()=>{const ids=["checkout-name","checkout-email","checkout-phone","checkout-mpesa-phone"];for(const id of ids){const field=document.getElementById(id) as HTMLInputElement|null;if(field&&!field.reportValidity())return;}if(!privacyAcknowledged||!ageConfirmation){const privacy=document.getElementById("checkout-privacy") as HTMLInputElement|null;const age=document.getElementById("checkout-age") as HTMLInputElement|null;privacy?.reportValidity();age?.reportValidity();return;}setActiveStep(1);window.scrollTo({top:0,behavior:"smooth"});}}>Continue to fulfilment <ArrowRight className="ml-2 h-4 w-4"/></Button></div>
              </>}
              {activeStep === 1 && <>
              <section className="rounded-2xl border border-line bg-paper p-4 sm:p-7">
                <div className="mb-6"><p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">03 / Fulfilment</p><h2 className="mt-1 text-lg font-semibold tracking-tight">Delivery method</h2></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button type="button" aria-pressed={fulfilment === "delivery"} onClick={() => {setFulfilment("delivery");setDeliveryQuote(null);setDeliveryQuoteError("");}} className={`rounded-xl border p-4 text-left transition ${fulfilment === "delivery" ? "border-ink bg-paper-2/70 ring-1 ring-ink" : "border-line hover:border-ink/40"}`}>
                    <Truck className="h-5 w-5" /><span className="mt-3 block text-sm font-semibold">Delivery</span><span className="mt-1 block text-lg font-bold">{deliveryQuote ? money(deliveryQuote.deliveryFee) : "Calculate fee"}</span><span className="mt-1 block text-[11px] text-muted-foreground">Based on driving distance</span>
                  </button>
                  <button type="button" aria-pressed={fulfilment === "pickup"} onClick={() => setFulfilment("pickup")} className={`rounded-xl border p-4 text-left transition ${fulfilment === "pickup" ? "border-ink bg-paper-2/70 ring-1 ring-ink" : "border-line hover:border-ink/40"}`}>
                    <Store className="h-5 w-5" /><span className="mt-3 block text-sm font-semibold">Pickup</span><span className="mt-1 block text-lg font-bold text-emerald-700">No charge</span><span className="mt-1 block text-[11px] text-muted-foreground">Collect from our Ngara studio</span>
                  </button>
                </div>
                {fulfilment === "delivery" ? <div className="mt-5 grid gap-4">
                  <div className="space-y-2"><Label htmlFor="checkout-address" className={labelClass}>Delivery address *</Label><Input id="checkout-address" required value={address} onChange={event => {setAddress(event.target.value);setDeliveryQuote(null);setDeliveryQuoteError("");}} placeholder="Street, building, apartment" className={fieldClass} /></div>
                  <div className="space-y-2"><Label htmlFor="checkout-zone" className={labelClass}>Delivery zone / area *</Label><Input id="checkout-zone" required value={zone} onChange={event => {setZone(event.target.value);setDeliveryQuote(null);setDeliveryQuoteError("");}} placeholder="e.g. Westlands, CBD, Kasarani" className={fieldClass} /></div>
                  <div className="rounded-xl border border-line bg-paper-2/60 p-4 sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">Calculate delivery fee</p><p className="mt-1 text-xs text-muted-foreground">Calculated from our Ngara studio using Google Maps driving distance.</p></div><Button type="button" variant="outline" onClick={()=>void calculateDeliveryFee()} disabled={quotingDelivery || address.trim().length<5 || zone.trim().length<2}>{quotingDelivery ? "Calculating…" : "Calculate fee"}</Button></div>
                    {deliveryQuote && <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm"><span>Road distance: {deliveryQuote.distanceKm.toFixed(1)} km</span><strong>{money(deliveryQuote.deliveryFee)}</strong></div>}
                    {deliveryQuoteError && <p role="alert" className="mt-2 text-xs text-destructive">{deliveryQuoteError}</p>}
                    <p className="mt-2 text-[11px] text-muted-foreground">KES 150 base fee + KES 30 per kilometre (rounded up). Minimum delivery fee KES 180 for routes of up to 1 km.</p>
                  </div>
                  <div className="space-y-2"><Label htmlFor="checkout-notes" className={labelClass}>Delivery notes (optional)</Label><textarea id="checkout-notes" rows={3} value={deliveryNotes} onChange={event => setDeliveryNotes(event.target.value)} placeholder="Any special delivery instructions…" className="w-full resize-y rounded-xl border border-line bg-paper px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground/65 focus-visible:border-service-accent focus-visible:ring-2 focus-visible:ring-service-accent/15" /></div>
                </div> : <div className="mt-5 flex gap-3 rounded-xl bg-paper-2/70 p-4 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><span><strong>MUCHERA ORIGIN — Ngara, Nairobi</strong><span className="mt-1 block text-xs text-muted-foreground">We’ll message you when your order is ready for collection.</span></span></div>}
              </section>

              <section className="rounded-2xl border border-line bg-paper p-5 sm:p-7">
                <div className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">04 / Timing</p><h2 className="mt-1 text-lg font-semibold tracking-tight">Select turnaround time</h2></div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {([{value:"Standard",time:"3 days",fee:0},{value:"Express",time:"2 days",fee:500},{value:"Rush",time:"24 hours",fee:1500}] as const).map(option => <button key={option.value} type="button" aria-pressed={speed === option.value} onClick={() => setSpeed(option.value)} className={`rounded-xl border p-4 text-left transition ${speed === option.value ? "border-ink bg-paper-2/70 ring-1 ring-ink" : "border-line hover:border-ink/40"}`}><span className="flex items-center justify-between gap-2 text-sm font-semibold">{option.value}{speed === option.value && <Check className="h-4 w-4" />}</span><span className="mt-2 block text-xs text-muted-foreground">{option.time}</span><span className="mt-2 block text-sm font-semibold">{option.fee ? `+${money(option.fee)}` : "No extra"}</span></button>)}
                </div>
                <p className="mt-3 text-[11px] leading-5 text-muted-foreground">Turnaround begins after artwork approval and payment confirmation. Rush availability is subject to confirmation.</p>
                <div className="mt-5 space-y-2"><Label htmlFor="checkout-date" className={labelClass}>Preferred delivery / pickup date (optional)</Label><Input id="checkout-date" type="date" min={minimumDate} value={preferredDate} onChange={event => setPreferredDate(event.target.value)} className={fieldClass} /><p className="text-[11px] text-muted-foreground">We’ll confirm the earliest available date based on your selected turnaround.</p></div>
              </section>


                <div className="flex gap-3"><Button type="button" variant="outline" className="h-12 flex-1 rounded-full" onClick={()=>{setActiveStep(0);window.scrollTo({top:0,behavior:"smooth"});}}>Back</Button><Button type="button" variant="brand" className="h-12 flex-1 rounded-full" onClick={()=>{if(fulfilment==="delivery"){for(const id of ["checkout-address","checkout-zone"]){const field=document.getElementById(id) as HTMLInputElement|null;if(field&&!field.reportValidity())return;}if(!deliveryQuote){setDeliveryQuoteError("Calculate your delivery fee before continuing.");return;}}setActiveStep(2);window.scrollTo({top:0,behavior:"smooth"});}}>Review order <ArrowRight className="ml-2 h-4 w-4"/></Button></div>
              </>}
              {activeStep === 2 && <>
                <section className="rounded-2xl border border-line bg-paper p-4 sm:p-7">
                  <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">03 / Review</p><h2 className="mt-1 text-lg font-semibold tracking-tight">Your order</h2><p className="mt-1 text-xs text-muted-foreground">Check your items, fulfilment and total before paying.</p></div><button type="button" className="text-xs font-semibold underline underline-offset-4" onClick={()=>setActiveStep(1)}>Edit fulfilment</button></div>
                  <div className="mt-4 divide-y divide-line">{items.map((item,index)=><div key={item.slug+"-"+index} className="flex justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{item.name}</p><p className="mt-1 text-xs text-muted-foreground">{item.quantity} {item.unit}</p></div><span className="shrink-0 font-semibold">{orderEstimate({...item,speed:"Standard"}).total===null?"Quote":money(orderEstimate({...item,speed:"Standard"}).total??0)}</span></div>)}</div>
                  <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><strong>{money(estimate.knownTotal)}</strong></div><div className="flex justify-between"><span className="text-muted-foreground">Delivery</span><strong>{fulfilment==="delivery"?money(deliveryFee):"Free pickup"}</strong></div><div className="flex justify-between"><span className="text-muted-foreground">{speed} turnaround</span><strong>{speedFee?money(speedFee):"No extra"}</strong></div><div className="flex justify-between border-t border-line pt-3 text-base"><strong>Estimated total</strong><strong className="text-xl">{money(total)}</strong></div></div>
                  <div className="mt-4 rounded-xl bg-paper-2/70 p-3 text-xs text-muted-foreground"><strong className="text-ink">Paying with M-Pesa</strong><p className="mt-1">We’ll send a secure STK Push to {mpesaPhone||phone}. Your order is confirmed only after Safaricom verifies payment.</p></div>
                </section>
                <div className="flex gap-3"><Button type="button" variant="outline" className="h-12 flex-1 rounded-full" onClick={()=>{setActiveStep(1);window.scrollTo({top:0,behavior:"smooth"});}}>Back</Button><Button type="submit" variant="brand" disabled={submitting||paymentStatus==="payment_pending"||paymentStatus==="paid"||!items.length||estimate.needsQuote||(fulfilment==="delivery"&&!deliveryQuote)} className="h-12 flex-1 rounded-full">{submitting?"Preparing payment…":paymentStatus==="payment_pending"?"Safaricom processing…":createdOrderId?"Retry M-Pesa":"Pay with M-Pesa"} <ArrowRight className="ml-2 h-4 w-4"/></Button></div>
                {paymentMessage&&<p role="status" className="rounded-xl bg-paper-2 p-3 text-xs leading-5">{paymentMessage}</p>}
              </>}
            </form>     </form>
          </div>

          <aside className="hidden lg:sticky lg:top-6 lg:block">
            <div className="rounded-2xl border border-line bg-paper p-5 shadow-[0_14px_40px_-32px_rgba(0,0,0,0.35)] sm:p-6">
              <div className="flex items-center justify-between"><h2 className="text-lg font-semibold tracking-tight">Order summary</h2><span className="rounded-full bg-paper-2 px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">{items.length} {items.length === 1 ? "item" : "items"}</span></div>
              <div className="mt-5 max-h-64 space-y-4 overflow-y-auto">
                {items.map((item, index) => <div key={`${item.slug}-${index}`} className="flex justify-between gap-3 text-sm"><div className="min-w-0"><p className="font-semibold">{item.name}</p><p className="mt-1 text-xs text-muted-foreground">{item.quantity} {item.unit}</p></div><span className="shrink-0 text-right text-xs font-semibold">{orderEstimate({ ...item, speed: "Standard" }).total === null ? "Quote" : money(orderEstimate({ ...item, speed: "Standard" }).total ?? 0)}</span></div>)}
              </div>
              <div className="mt-5 space-y-3 border-t border-line pt-4 text-sm">
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Subtotal</span><span className="font-medium">{money(estimate.knownTotal)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Delivery</span><span className="font-medium">{fulfilment === "delivery" ? deliveryQuote ? money(deliveryFee) : "Calculate first" : "Free"}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">{speed} turnaround</span><span className="font-medium">{speedFee ? `+${money(speedFee)}` : "Free"}</span></div>
              </div>
              <div className="mt-4 flex items-end justify-between border-t border-line pt-4"><span className="font-semibold">Estimated total</span><span className="text-2xl font-bold tracking-tight">{money(total)}</span></div>
              {estimate.needsQuote && <p className="mt-2 text-[11px] leading-5 text-muted-foreground">Some items need a custom quote and cannot be paid online yet. Please remove those items and request a quote from the studio.</p>}
              <Button type="submit" form="checkout-form" variant="brand" disabled={activeStep !== 2 || submitting || paymentStatus === "payment_pending" || paymentStatus === "paid" || !items.length || estimate.needsQuote || (fulfilment === "delivery" && !deliveryQuote)} className="mt-5 hidden h-12 w-full rounded-full text-sm font-semibold sm:flex">{submitting ? "Preparing payment…" : paymentStatus === "payment_pending" ? "Safaricom is processing…" : paymentStatus === "paid" ? "Payment confirmed" : createdOrderId ? "Retry payment on this order" : <>Pay with M-Pesa <ArrowRight className="ml-2 h-4 w-4" /></>}</Button>
              {estimate.needsQuote ? <p className="mt-2 text-center text-[11px] leading-5 text-muted-foreground">This cart includes an item that needs a custom quote. Please request pricing from the studio before paying online.</p> : fulfilment === "delivery" && !deliveryQuote ? <p className="mt-2 text-center text-[11px] leading-5 text-muted-foreground">Calculate your delivery fee to enable M-Pesa checkout, or select free studio pickup.</p> : null}
              {paymentMessage && <div role="status" className="mt-4 rounded-xl border border-line bg-paper-2 p-3 text-xs leading-5"><strong className="block">{createdOrderNumber ? `Order ${createdOrderNumber}` : "Payment update"}</strong>{paymentMessage}</div>}
              {paymentStatus === "paid" && <Button type="button" variant="outline" className="mt-3 w-full rounded-full" onClick={() => {
                try {
                  downloadBrandedDocument({
                    kind: "RECEIPT",
                    number: createdOrderNumber,
                    date: new Date().toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "2-digit", month: "long", year: "numeric" }),
                    recipient: name,
                    email,
                    title: "Online printing order",
                    description: "Payment for your Muchera Origin online print order has been verified by Safaricom.",
                    lines: [
                      ...items.map(item => ({ label: item.name, value: item.quantity + " " + item.unit })),
                      { label: "Fulfilment", value: fulfilment === "delivery" ? "Delivery" : "Free studio pickup" },
                      { label: "Turnaround", value: speed },
                      { label: "Payment method", value: "M-Pesa STK Push · Verified" },
                    ],
                    totalLabel: "AMOUNT PAID",
                    total: money(total),
                    note: "This receipt confirms payment status recorded by Muchera Origin. Keep it for your records.",
                  });
                } catch (error) { setPaymentMessage(error instanceof Error ? error.message : "The receipt could not be opened."); }
              }}><ArrowRight className="mr-2 h-4 w-4" />Download payment receipt PDF</Button>}<p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">Your order is marked paid only after Safaricom confirms the transaction.</p>
              <div className="mt-5 border-t border-line pt-5"><p className="text-xs font-semibold">Payment method</p><div className="mt-3 flex items-center gap-3 rounded-xl border border-line p-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-xs font-black text-emerald-700">M</span><span><strong className="block text-sm">M-Pesa STK Push</strong><span className="text-xs text-muted-foreground">Pay securely from your phone.</span></span></div></div>
            </div>
            <p className="mt-4 text-center text-[11px] text-muted-foreground">Need help? <a className="font-semibold text-ink underline underline-offset-4" href={contact.whatsapp} target="_blank" rel="noreferrer">Chat with Muchera</a></p>
          </aside>
        </div>
      </div>
      {/* Mobile-first payment access: stays above the persistent bottom navigation. */}
      <div className="checkout-mobile-pay fixed inset-x-0 z-50 border-t border-line bg-paper/95 px-4 pb-3 pt-3 shadow-[0_-12px_32px_-24px_rgba(0,0,0,0.4)] backdrop-blur-xl sm:hidden" role="region" aria-label="Checkout progress and payment">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1"><span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{activeStep===2?"Estimated total":`Step ${activeStep+1} of 3`}</span><strong className="mt-0.5 block truncate text-xl font-bold tabular-nums">{activeStep===2?money(total):activeStep===0?"Contact details":"Fulfilment"}</strong></div>
          <Button type="button" variant="brand" className="h-12 min-w-[148px] shrink-0 rounded-full px-4 text-sm font-semibold" disabled={activeStep===2&&(submitting||paymentStatus==="payment_pending"||paymentStatus==="paid"||!items.length||estimate.needsQuote||(fulfilment==="delivery"&&!deliveryQuote))} onClick={()=>{if(activeStep===0){const ids=["checkout-name","checkout-email","checkout-phone","checkout-mpesa-phone"];for(const id of ids){const field=document.getElementById(id) as HTMLInputElement|null;if(field&&!field.reportValidity())return;}if(!privacyAcknowledged||!ageConfirmation){const consent=document.querySelector('input[name="privacyAcknowledged"]') as HTMLInputElement|null;consent?.reportValidity();if(!privacyAcknowledged)consent?.focus();return;}setActiveStep(1);}else if(activeStep===1){if(fulfilment==="delivery"){for(const id of ["checkout-address","checkout-zone"]){const field=document.getElementById(id) as HTMLInputElement|null;if(field&&!field.reportValidity())return;}if(!deliveryQuote){setDeliveryQuoteError("Calculate your delivery fee before continuing.");return;}}setActiveStep(2);}else{(document.getElementById("checkout-form") as HTMLFormElement|null)?.requestSubmit();}window.scrollTo({top:0,behavior:"smooth"});}}>
            {activeStep===0?"Continue":activeStep===1?"Review order":submitting?"Preparing…":createdOrderId?"Retry M-Pesa":"Pay with M-Pesa"} <ArrowRight className="ml-1 h-4 w-4"/>
          </Button>
        </div>
        {activeStep===2&&estimate.needsQuote&&<p className="mx-auto mt-2 max-w-6xl text-[10px] text-muted-foreground">A custom quote is required before online payment.</p>}
        {activeStep===2&&paymentMessage&&<p role="status" className="mx-auto mt-2 max-w-6xl text-[10px] leading-4 text-muted-foreground">{paymentMessage}</p>}
      </div>
    </section>
  );
}
