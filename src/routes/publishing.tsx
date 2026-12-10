import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createPublishingEnquiry } from "@/lib/publishing.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/seo";
import { shareImages } from "@/lib/share-images";

export const Route = createFileRoute("/publishing")({
  staticData: { sitemap: true },
  head: () => pageHead("/publishing", "Book Publishing Services in Kenya | MUCHERA ORIGIN", "Manuscript preparation, editing coordination, cover design, typesetting, ISBN assistance, eBook formatting, book printing and author marketing in Kenya.", "website", shareImages["services"]),
  component: PublishingPage,
});

const packages = [
  { name: "Manuscript Ready", price: "From KSh 8,500", description: "For authors with a completed manuscript.", items: ["Manuscript assessment", "Proofreading allowance", "A5 interior layout", "Custom cover design", "Print-ready PDF"] },
  { name: "Professional Publishing", price: "From KSh 19,500", description: "A coordinated publishing package for a polished release.", items: ["Editorial assessment", "Proofreading allowance", "Professional typesetting", "Custom cover design", "ISBN application assistance", "eBook-ready file", "Three printed sample copies"], featured: true },
  { name: "Complete Author Publishing", price: "From KSh 34,500", description: "Guided production and launch support.", items: ["Editing allowance", "Interior typesetting", "Premium cover design", "ISBN application assistance", "eBook formatting", "Five printed copies", "Author branding and launch graphics"] },
];

function PublishingPage() {
  const submit = useServerFn(createPublishingEnquiry);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await submit({ data: Object.fromEntries(form.entries()) as Record<string, string> });
      setSubmitted(true);
      event.currentTarget.reset();
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not submit your request. Please try again.");
    } finally { setBusy(false); }
  }
  return <div>
    <section className="container-site py-12 md:py-20">
      <p className="eyebrow">MUCHERA ORIGIN · BOOK PUBLISHING</p>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1.1fr_.9fr] lg:items-end">
        <div>
          <h1 className="display max-w-3xl text-4xl leading-tight sm:text-5xl md:text-6xl">Your words deserve a professional finish.</h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-muted-foreground">From a completed manuscript to a professionally designed, printed and launch-ready book, we coordinate the people and production needed to bring your work to life.</p>
          <div className="mt-7 flex flex-wrap gap-3"><a href="#publishing-enquiry" className="btn-lift inline-flex min-h-12 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">Start a publishing project</a><a href="#packages" className="inline-flex min-h-12 items-center rounded-full border px-6 text-sm font-semibold">Explore packages</a></div>
        </div>
        <div className="rounded-3xl border bg-card p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-muted-foreground">Publishing services</p>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">{["Editing & proofreading", "Cover & interior design", "ISBN assistance", "eBook preparation", "Book printing", "Author marketing"].map(x => <div key={x} className="rounded-xl bg-muted/60 p-3 font-medium">{x}</div>)}</div>
          <p className="mt-5 text-xs leading-6 text-muted-foreground">Creative work is handled in-house where practical. Specialist editorial, printing, binding and distribution work may be fulfilled by vetted partners.</p>
        </div>
      </div>
    </section>
    <section id="packages" className="container-site scroll-mt-24 pb-16">
      <div className="mb-7 max-w-2xl"><p className="eyebrow">Publishing packages</p><h2 className="display mt-2 text-3xl md:text-4xl">Choose your starting point.</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">Indicative starting prices for standard projects. Final quotations depend on word count, manuscript condition, book specifications, print quantity and confirmed supplier costs.</p></div>
      <div className="grid gap-4 lg:grid-cols-3">{packages.map(pkg => <article key={pkg.name} className={pkg.featured ? "rounded-2xl border border-primary bg-primary/[.035] p-6 shadow-md" : "rounded-2xl border bg-card p-6"}>{pkg.featured && <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">Popular starting point</span>}<h3 className="mt-4 text-xl font-bold">{pkg.name}</h3><p className="mt-2 text-2xl font-extrabold">{pkg.price}</p><p className="mt-3 text-sm leading-6 text-muted-foreground">{pkg.description}</p><ul className="mt-5 space-y-3 text-sm">{pkg.items.map(item => <li key={item}>✓ {item}</li>)}</ul><a href="#publishing-enquiry" className="mt-7 inline-flex min-h-11 w-full items-center justify-center rounded-full border px-4 text-sm font-semibold">Request this package</a></article>)}</div>
      <p className="mt-5 text-xs leading-6 text-muted-foreground">Official ISBN charges, extensive editing, illustrations, advertising spend, distribution, extra copies and special finishes are quoted separately. Inclusions, word limits and revision allowances are confirmed in writing before payment.</p>
    </section>
    <section className="border-y bg-muted/30 py-14"><div className="container-site grid gap-8 md:grid-cols-2"><div><p className="eyebrow">How it works</p><h2 className="display mt-2 text-3xl">A managed process, with you in control.</h2></div><ol className="grid gap-3 sm:grid-cols-2">{["Share your manuscript and goals", "Receive an assessment and itemised quote", "Approve the scope and production plan", "Review edits and book proofs", "Approve final files before printing", "Receive books and launch assets"].map((x,i)=><li key={x} className="rounded-xl border bg-card p-4"><span className="text-xs font-bold text-primary">0{i+1}</span><p className="mt-2 text-sm font-semibold">{x}</p></li>)}</ol></div></section>
    <section id="publishing-enquiry" className="container-site scroll-mt-24 py-16"><div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr]"><div><p className="eyebrow">Start your book project</p><h2 className="display mt-2 text-3xl md:text-4xl">Tell us what you're creating.</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">Share the manuscript status, approximate word count, preferred format, services needed and target deadline. We will assess the scope and send a quotation before production begins.</p></div><div className="rounded-2xl border bg-card p-5 sm:p-8">{submitted ? <div role="status"><h3 className="text-xl font-bold">Publishing enquiry received.</h3><p className="mt-2 text-sm text-muted-foreground">Thank you. Our team will review your project and contact you with next steps.</p></div> : <form onSubmit={onSubmit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2"><Field name="name" label="Full name" required/><Field name="email" label="Email address" type="email" required/><Field name="phone" label="Phone / WhatsApp" type="tel" required/><Field name="bookTitle" label="Working book title"/></div>
      <div className="grid gap-4 sm:grid-cols-2"><Field name="wordCount" label="Approximate word count" placeholder="e.g. 25,000"/><Field name="copies" label="Estimated printed copies" placeholder="e.g. 10, 50, 100 or unsure"/><Field name="deadline" label="Target publication date" type="date"/><div className="grid gap-1.5"><Label htmlFor="format">Preferred format</Label><select id="format" name="format" className="h-10 rounded-md border bg-background px-3 text-sm"><option>Paperback</option><option>Hardcover</option><option>eBook</option><option>Print and eBook</option><option>Not sure yet</option></select></div></div>
      <div className="grid gap-1.5"><Label htmlFor="services">Services required</Label><select id="services" name="services" multiple className="min-h-32 rounded-md border bg-background p-3 text-sm"><option>Editing and proofreading</option><option>Cover design</option><option>Typesetting and interior layout</option><option>ISBN assistance</option><option>eBook formatting</option><option>Printing and binding</option><option>Author branding and marketing</option><option>Complete publishing support</option></select><p className="text-xs text-muted-foreground">Select multiple services using Ctrl (or Command on Mac).</p></div>
      <div className="grid gap-1.5"><Label htmlFor="details">Tell us about your manuscript and project *</Label><Textarea id="details" name="details" required minLength={20} maxLength={4000} rows={5} placeholder="Genre, manuscript status, editing needs, book size, interior colour, references and any other requirements…"/></div>
      <Field name="fileLink" label="Manuscript / sample file link (optional)" placeholder="Private Google Drive or Dropbox link"/>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" disabled={busy} className="h-12 w-full">{busy ? "Submitting…" : "Request publishing quotation"}</Button><p className="text-center text-xs text-muted-foreground">Do not share confidential or third-party copyrighted material unless you have permission to share it for assessment.</p>
    </form>}</div></div></section>
  </div>;
}
function Field({name,label,type="text",required=false,placeholder=""}:{name:string;label:string;type?:string;required?:boolean;placeholder?:string}) {
  return <div className="grid gap-1.5"><Label htmlFor={name}>{label}{required ? " *" : ""}</Label><Input id={name} name={name} type={type} required={required} placeholder={placeholder} maxLength={255}/></div>;
}
