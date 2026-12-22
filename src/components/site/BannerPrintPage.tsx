import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Clock, FileUp, LoaderCircle, MessageCircle, Minus, Plus, ShoppingCart, Truck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bannerTerms, servicePrices } from "@/lib/service-prices";
import { orderEstimate, orderWhatsApp, type PrintOrder } from "@/lib/print-order";
import type { StudioService } from "@/lib/service-catalog";
import { usePrintCart } from "./PrintCart";
import { EnquiryForm } from "./EnquiryForm";
import { ServiceDetails } from "./ServiceDetails";
import { PaymentMethods } from "./PaymentMethods";
import { createPrintArtworkUpload } from "@/lib/print-checkout.functions";
import { supabase } from "@/integrations/supabase/client";

const money = (amount: number) => `KES ${amount.toLocaleString("en-KE")}`;
const inclusions = ["Stand and printed material included", "Carry bag included", "Quick and easy setup", "Same-day printing", "Rush orders accepted at a fee"];

export function BannerPrintPage({ service }: { service: StudioService }) {
  const cart = usePrintCart();
  const [order, setOrder] = useState<PrintOrder>({ slug: service.slug, name: service.name, quantity: 1, unit: "banners", selections: {}, laminate: false, speed: "Same day", delivery: "Collection in Nairobi", artwork: "Send it on WhatsApp", notes: "", width: "", height: "" });
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [artworkError, setArtworkError] = useState("");
  const update = (patch: Partial<PrintOrder>) => setOrder(previous => ({ ...previous, ...patch }));
  const estimate = orderEstimate(order);
  const rate = servicePrices[service.slug]?.options[0]?.amount ?? 8000;
  const valid = Number.isInteger(order.quantity) && order.quantity > 0 && order.quantity <= 100000;
  const hasArtwork = (order.artworkFiles?.length ?? 0) > 0;
  const add = () => { if (!valid) { setError("Enter a whole quantity from 1 to 100,000."); return; } if (!hasArtwork || order.artwork === "I need design assistance") { setArtworkError("Upload approved print-ready artwork before online checkout. For design assistance, request a quote on WhatsApp first."); return; } cart.add(order); };
  const uploadArtwork = async (file:File) => {
    const extension=file.name.split(".").pop()?.toLowerCase() ?? "";
    if(!["pdf","ai","psd","jpg","jpeg","png","tif","tiff"].includes(extension)){setArtworkError("Please choose a PDF, AI, PSD, JPG, PNG or TIFF file.");return;}
    if(file.size>50*1024*1024){setArtworkError("Your file is larger than 50MB.");return;}
    setUploading(true);setArtworkError("");
    try {
      const prepared=await createPrintArtworkUpload({data:{fileName:file.name,contentType:file.type||"application/octet-stream",size:file.size}});
      const uploaded=await supabase.storage.from("print-artwork").uploadToSignedUrl(prepared.path,prepared.token,file);
      if(uploaded.error)throw uploaded.error;
      update({artwork:"Your design",artworkFiles:[...(order.artworkFiles??[]),{path:prepared.path,name:file.name,size:file.size,type:file.type||"application/octet-stream"}]});
    } catch(error) { setArtworkError(error instanceof Error?error.message:"The upload failed. Please try again."); }
    finally { setUploading(false); }
  };
  const optionClass = (selected: boolean) => `h-auto min-h-12 justify-between gap-3 whitespace-normal rounded-lg p-3 text-left text-xs ${selected ? "border-service-accent bg-service-tint ring-1 ring-service-accent" : "bg-paper"}`;

  return <div className="print-page bg-paper pb-40">
    <div className="catalog-container pt-7">
      <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 text-xs text-muted-foreground"><Link to="/">Home</Link><span>›</span><Link to="/services/printing">Print Studio</Link><span>›</span><span className="text-foreground">Roll-Up Banner Printing</span></nav>
      <div className="mt-7 grid items-start gap-8 lg:grid-cols-2 lg:gap-20">
        <aside className="min-w-0 lg:sticky lg:top-28">
          <img src={service.image} alt="Freestanding roll-up banner display with printed artwork and retractable stand" width={1000} height={1250} className="aspect-[4/3] max-h-[660px] w-full rounded-lg bg-paper-2 object-contain lg:aspect-[4/5]" />
          <ul className="mt-6 hidden gap-4 lg:grid lg:grid-cols-2">{inclusions.map(item => <li key={item} className="flex items-start gap-2 text-sm"><Check className="h-4 w-4 shrink-0 text-service-accent" />{item}</li>)}</ul>
        </aside>
        <div className="min-w-0 space-y-7">
          <header><h1 className="text-3xl font-bold leading-tight">Roll-Up Banner Printing</h1><p className="mt-3"><strong className="text-2xl">{money(rate)}</strong><span className="ml-2 text-sm text-muted-foreground">per banner</span></p><p className="mt-3 text-sm text-muted-foreground">Price is inclusive of the stand and printed material. Carry bag included.</p><ul className="mt-4 grid gap-2 lg:hidden">{inclusions.slice(2).map(item => <li key={item} className="flex gap-2 text-xs"><Check className="h-4 w-4 shrink-0 text-service-accent" />{item}</li>)}</ul></header>
          <fieldset><legend className="mb-3 text-sm font-semibold">Print run</legend><div className="grid grid-cols-2 gap-2">{[1, 2, 3, 4, 5, 10].map(quantity => <Button key={quantity} variant="outline" aria-pressed={order.quantity === quantity} onClick={() => { update({ quantity }); setError(""); }} className={optionClass(order.quantity === quantity)}><span className="flex items-center gap-2"><span className={`h-3 w-3 shrink-0 rounded-full border ${order.quantity === quantity ? "border-service-accent bg-service-accent" : "border-line"}`} />{quantity} {quantity === 1 ? "banner" : "banners"}</span><strong>{money(quantity * rate)}</strong></Button>)}</div><p className="mt-3 text-xs text-muted-foreground">{order.quantity || 0} banners × {money(rate)} each = {money(estimate.base ?? 0)}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3"><label htmlFor="banner-quantity" className="text-xs text-muted-foreground">Quantity</label><div className="flex w-44 items-center overflow-hidden rounded-lg border border-line"><Button variant="ghost" size="icon" aria-label="Decrease quantity" onClick={() => update({ quantity: Math.max(1, order.quantity - 1) })}><Minus className="h-4 w-4" /></Button><Input id="banner-quantity" type="number" min={1} max={100000} value={order.quantity || ""} onChange={event => { update({ quantity: Number(event.target.value) }); setError(""); }} className="rounded-none border-x border-y-0 text-center shadow-none" /><Button variant="ghost" size="icon" aria-label="Increase quantity" onClick={() => update({ quantity: Math.min(100000, order.quantity + 1) })}><Plus className="h-4 w-4" /></Button></div></div>{error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
          </fieldset>
          <fieldset><legend className="mb-3 text-sm font-semibold">Turnaround</legend><div className="grid grid-cols-2 gap-2">{["Same day", "Rush"].map(speed => <Button key={speed} variant="outline" aria-pressed={order.speed === speed} onClick={() => update({ speed })} className={`${optionClass(order.speed === speed)} min-h-24 flex-col items-start`}><span className="flex items-center gap-2">{speed === "Rush" ? <Zap className="h-4 w-4" /> : <Clock className="h-4 w-4" />}<strong>{speed === "Rush" ? "Rush order" : "Same-day printing"}</strong></span><span className="text-muted-foreground">{speed === "Rush" ? "Additional fee confirmed on WhatsApp" : "Confirm artwork and collection time"}</span></Button>)}</div></fieldset>
          <details className="rounded-lg border border-line p-4"><summary className="cursor-pointer text-sm font-semibold"><Truck className="mr-2 inline h-4 w-4" />Delivery<span className="mt-1 block text-xs font-normal text-muted-foreground">{order.delivery}</span></summary><div className="mt-4 grid grid-cols-2 gap-2">{["Collection in Nairobi", "Nairobi CBD", "Other Nairobi areas", "Outside Nairobi"].map(delivery => <Button key={delivery} variant="outline" aria-pressed={order.delivery === delivery} onClick={() => update({ delivery })} className={optionClass(order.delivery === delivery)}>{delivery}</Button>)}</div><p className="mt-3 text-xs text-muted-foreground">Delivery fee and arrival date confirmed on WhatsApp.</p></details>
          <fieldset><legend className="mb-3 text-sm font-semibold">Your design</legend><div className="grid gap-2 sm:grid-cols-2">{["Send it on WhatsApp", "Upload it here", "I need design assistance"].map(artwork => <Button key={artwork} variant="outline" aria-pressed={order.artwork === artwork} onClick={() => update({ artwork })} className={optionClass(order.artwork === artwork)}><span>{artwork === "I need design assistance" ? "Design my banner" : artwork}{artwork === "I need design assistance" && <span className="mt-1 block text-muted-foreground">+{money(bannerTerms.designFee)} per design</span>}</span>{order.artwork === artwork && <Check className="h-4 w-4 shrink-0 text-service-accent" />}</Button>)}</div><p className="mt-3 text-xs text-muted-foreground">Design cost: KES 1,500/-. Send your artwork or brief in the same WhatsApp chat.</p></fieldset>
          {order.artwork === "Upload it here" && <section className="space-y-3 rounded-xl border border-line bg-paper p-4"><h3 className="text-sm font-semibold">Upload your banner artwork</h3><p className="text-xs leading-5 text-muted-foreground">Attach your print-ready PDF, AI, PSD, JPG, PNG or TIFF file (maximum 50MB) for secure online checkout.</p><label htmlFor="banner-artwork-upload" className="flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-line bg-paper-2/60 px-4 py-6 text-center">{uploading?<LoaderCircle className="h-6 w-6 animate-spin text-service-accent"/>:<FileUp className="h-6 w-6 text-service-accent"/>}<span className="mt-2 text-sm font-semibold">{uploading?"Uploading securely…":"Choose banner artwork"}</span><input id="banner-artwork-upload" type="file" accept=".pdf,.ai,.psd,.jpg,.jpeg,.png,.tif,.tiff,application/pdf,image/jpeg,image/png,image/tiff" className="sr-only" disabled={uploading} onChange={event=>{const file=event.currentTarget.files?.[0];if(file)void uploadArtwork(file);event.currentTarget.value="";}}/></label>{(order.artworkFiles??[]).map(file=><div key={file.path} className="flex items-center justify-between gap-2 rounded-lg bg-service-tint px-3 py-2 text-xs"><span className="truncate">{file.name}</span><button type="button" className="underline" onClick={()=>update({artworkFiles:(order.artworkFiles??[]).filter(item=>item.path!==file.path)})}>Remove</button></div>)}{artworkError&&<p role="alert" className="text-xs text-destructive">{artworkError}</p>}</section>}
          <div><label htmlFor="banner-notes" className="text-sm font-semibold">Order notes <span className="font-normal text-muted-foreground">(optional)</span></label><Textarea id="banner-notes" maxLength={3000} value={order.notes} onChange={event => update({ notes: event.target.value })} placeholder="Banner dimensions, event date or design brief…" className="mt-2" /></div>
          <section aria-label="Order summary" className="border-y border-line py-5"><dl className="space-y-3 text-sm"><div className="flex justify-between gap-3"><dt>{order.quantity || 0} banners · stand & carry bag included</dt><dd className="shrink-0">{money(estimate.base ?? 0)}</dd></div>{estimate.design > 0 && <div className="flex justify-between"><dt>Banner design</dt><dd>{money(estimate.design)}</dd></div>}{order.speed === "Rush" && <div className="flex justify-between gap-3"><dt>Rush fee</dt><dd>Confirmed on WhatsApp</dd></div>}<div className="flex justify-between border-t border-line pt-4 font-semibold"><dt>{estimate.total === null ? "Subtotal before rush fee" : "Total"}</dt><dd>{money(estimate.subtotal ?? 0)}</dd></div></dl><p className="mt-3 text-xs text-muted-foreground">{order.speed === "Rush" ? "Final total includes an additional rush fee. " : ""}Delivery and final specifications are confirmed before printing.</p><div className="mt-5 grid grid-cols-2 gap-3"><Button variant="brand" disabled={!cart.ready || !hasArtwork || uploading || order.artwork === "I need design assistance"} onClick={add} className="h-auto min-h-12 whitespace-normal"><ShoppingCart className="h-4 w-4" />{hasArtwork ? "Add to Cart" : "Upload artwork for checkout"}</Button><Button asChild variant="brand" disabled={!valid} className="service-action h-auto min-h-12 whitespace-normal">{valid ? <a href={orderWhatsApp(order)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp</a> : <span>Enter quantity</span>}</Button></div></section>
          <PaymentMethods />
        </div>
      </div>
      <div className="mt-10"><ServiceDetails service={service} /></div>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper py-3"><div className="catalog-container flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">{estimate.total === null ? "Subtotal · rush fee extra" : "Estimated total"}</p><strong>{money(estimate.subtotal ?? 0)}</strong></div><Button variant="brand" disabled={!cart.ready || !hasArtwork || uploading || order.artwork === "I need design assistance"} onClick={add}><ShoppingCart className="h-4 w-4" />{hasArtwork ? "Add to Cart" : "Upload artwork"}</Button></div></div>
  </div>;
}