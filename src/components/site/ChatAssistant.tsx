import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { contact } from "@/lib/site";
import { servicePrices } from "@/lib/service-prices";

type Message = { role: "assistant" | "user"; text: string; link?: { label: string; to: "/" | "/services" | "/contact" | "/services/design" | "/services/motion" } };
const quickQuestions = ["What services do you offer?", "How much is printing?", "How do I place an order?", "Where are you located?"];

function answerQuestion(raw: string): Message {
  const q = raw.toLowerCase();
  if (/hello|hi there|hey|habari|sasa|good morning|good afternoon/.test(q)) {
    return { role: "assistant", text: "Hello! Welcome to MUCHERA ORIGIN. I can help you explore our design, printing and video services, understand starting prices, or get an order started. What are you looking for?" };
  }
  if (/service|what do you do|offer|can you help/.test(q)) {
    return { role: "assistant", text: "We work across three studios:\n\n• Design Studio — logos, brand identity, marketing graphics and layouts.\n• Print Studio — document printing, photocopying, business cards, flyers, banners and more.\n• Motion Studio — Reels, TikTok, YouTube edits and promotional videos.", link: { label: "Explore all services", to: "/services" } };
  }
  if (/price|cost|how much|rate|charge|quote|quotation/.test(q)) {
    const p = servicePrices["document-printing"];
    const bulk = servicePrices["bulk-printing"];
    return { role: "assistant", text: `Here are a few published starting rates (KES):\n\n• Document printing: B&W KES ${p.options[0].amount}/page; colour KES ${p.options[1].amount}/page.\n• Bulk printing (from 200 sides): B&W from KES ${bulk.options[0].amount}/side; colour from KES ${bulk.options[2].amount}/side.\n• Logo design: KES ${servicePrices["logo-design"].options[0].amount} starting.\n• Reel editing: KES ${servicePrices["reels-editing"].options[0].amount} starting.\n\nFinal pricing depends on quantity, specifications and finishing. Tell us what you need for an accurate quote.`, link: { label: "View services and prices", to: "/services" } };
  }
  if (/order|buy|checkout|place|cart|pay|mpesa|m-pesa/.test(q)) {
    return { role: "assistant", text: "For eligible print services, choose your specifications and add the item to your print cart, then continue to checkout. For custom design, video or anything not listed, send us a brief and we'll confirm the scope and quote before you proceed.", link: { label: "Browse services", to: "/services" } };
  }
  if (/where|location|address|find you|visit|ngara/.test(q)) {
    return { role: "assistant", text: "MUCHERA ORIGIN serves customers in Ngara, Nairobi, Kenya. Message us before travelling so we can confirm the best way to reach us and current availability.", link: { label: "Contact the studio", to: "/contact" } };
  }
  if (/delivery|pickup|pick up|collect|courier/.test(q)) {
    return { role: "assistant", text: "Delivery options and charges depend on the order and destination. The checkout displays available fulfilment options for eligible print orders. For a custom delivery request, contact the studio before paying." };
  }
  if (/turnaround|how long|urgent|rush|express|same.day|when.*ready/.test(q)) {
    return { role: "assistant", text: "Turnaround depends on the service, quantity and finishing. Some eligible print jobs have express or rush options, but availability must be confirmed before production. Share your deadline and specifications for a realistic estimate." };
  }
  if (/design|logo|brand|flyer|poster|profile|website/.test(q)) {
    return { role: "assistant", text: "Our Design Studio handles logos, brand identity, flyers, posters, company profiles, websites and other visual materials. Prices shown online are starting rates; the final quote depends on the brief and deliverables.", link: { label: "Explore Design Studio", to: "/services/design" } };
  }
  if (/video|edit|reel|tiktok|youtube|motion/.test(q)) {
    return { role: "assistant", text: "Our Motion Studio offers short-form edits, TikTok and Reels, YouTube editing, promotional videos and supporting B-roll edits. Send your footage, target length and deadline for a tailored quote.", link: { label: "Explore Motion Studio", to: "/services/motion" } };
  }
  if (/print|photocopy|banner|business card|laminat|document|bulk/.test(q)) {
    return { role: "assistant", text: "Our Print Studio handles document printing, photocopying, bulk runs, business cards, flyers, brochures, certificates, lamination and roll-up banners. You can configure eligible print jobs online or ask us for a custom quote.", link: { label: "Explore Print Studio", to: "/services" } };
  }
  return { role: "assistant", text: "I don't have a reliable answer for that yet. I can connect you with the studio on WhatsApp so you can get a confirmed answer. Please include the service and any deadline or quantity you have in mind." };
}

export function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: "Hi! I'm the MUCHERA ORIGIN assistant. Ask me about services, prices, ordering or delivery. For a confirmed custom quote, I can connect you to the studio." }]);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, open]);
  const send = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setMessages(current => [...current, { role: "user", text: trimmed }, answerQuestion(trimmed)]);
    setDraft("");
  };
  const onSubmit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); send(draft); };
  const whatsappHref = `${contact.whatsapp}?text=${encodeURIComponent("Hello MUCHERA ORIGIN, I need help with a service or quotation.")}`;
  return (
    <div className="fixed bottom-[calc(6.5rem+env(safe-area-inset-bottom))] right-3 z-[60] md:bottom-6 md:right-6">
      {open && (
        <section role="dialog" aria-label="Chat with Muchera assistant" aria-modal="false" className="mb-3 flex h-[min(72dvh,610px)] w-[min(calc(100vw-1.5rem),390px)] flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-[0_24px_80px_rgba(0,0,0,0.24)]">
          <header className="flex items-center justify-between gap-3 bg-ink px-4 py-4 text-paper">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-paper/10"><Sparkles className="h-5 w-5" /></span>
              <div className="min-w-0"><p className="font-semibold">Muchera Assistant</p><p className="text-xs text-paper/65">Service & order support</p></div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-paper/10"><X className="h-5 w-5" /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto bg-paper-2/50 p-3" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={message.role === "user" ? "ml-8 rounded-2xl rounded-br-sm bg-ink px-3.5 py-3 text-sm text-paper" : "mr-5 rounded-2xl rounded-bl-sm border border-line bg-paper px-3.5 py-3 text-sm text-ink"}>
                <p className="whitespace-pre-line leading-relaxed">{message.text}</p>
                {message.link && <Link to={message.link.to} onClick={() => setOpen(false)} className="mt-3 inline-flex items-center gap-1 font-semibold underline underline-offset-4">{message.link.label}<ArrowUpRight className="h-3.5 w-3.5" /></Link>}
              </div>
            ))}
            {messages.length === 1 && <div className="flex flex-wrap gap-2">{quickQuestions.map(question => <button key={question} type="button" onClick={() => send(question)} className="rounded-full border border-line bg-paper px-3 py-2 text-left text-xs text-ink transition-colors hover:bg-paper-2">{question}</button>)}</div>}
            <div ref={endRef} />
          </div>
          <div className="border-t border-line bg-paper p-3">
            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <label htmlFor="muchera-chat-message" className="sr-only">Your message</label>
              <input id="muchera-chat-message" value={draft} onChange={event => setDraft(event.target.value)} placeholder="Type your question…" maxLength={600} className="h-11 min-w-0 flex-1 rounded-full border border-line bg-paper-2 px-4 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ink/30" />
              <button type="submit" disabled={!draft.trim()} aria-label="Send message" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-paper transition-opacity disabled:opacity-40"><Send className="h-4 w-4" /></button>
            </form>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 px-1 text-xs font-medium text-muted-foreground underline underline-offset-4"><MessageCircle className="h-3.5 w-3.5" />Need a person? Chat on WhatsApp</a>
            <p className="mt-1 px-1 text-[10px] leading-relaxed text-muted-foreground">Automated guidance only. Confirmed prices, availability and timelines come from the studio.</p>
          </div>
        </section>
      )}
      <button type="button" onClick={() => setOpen(value => !value)} aria-label={open ? "Close Muchera assistant" : "Open Muchera assistant"} aria-expanded={open} className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-ink text-paper shadow-xl ring-1 ring-paper/20 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2">
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
