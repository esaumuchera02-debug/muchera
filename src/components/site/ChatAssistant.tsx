import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, ClipboardList, CreditCard, FileUp, MessageCircle, PackageCheck, Printer, Send, ShoppingCart, Sparkles, Truck, X } from "lucide-react";
import { contact } from "@/lib/site";
import { serviceCatalog, type StudioService } from "@/lib/service-catalog";
import { priceFor } from "@/lib/service-prices";
import { serviceFaqs } from "@/lib/service-faqs";
import { responsiveServiceImage, serviceImages } from "@/lib/service-images";
import { serviceTurnaround } from "@/lib/service-turnaround";
import { useOptionalPrintCart } from "@/components/site/PrintCart";
import { getGuestPrintOrderChatStatus } from "@/lib/lulu-order-tracking.functions";

type GuideStep = { title: string; description: string; detail: string; href?: string; action?: string; actionType?: "cart"; icon: typeof Printer };
type Guide = { title: string; intro: string; steps: GuideStep[] };
type Message = {
  role: "assistant" | "user";
  text: string;
  link?: { label: string; href: string };
  card?: { title: string; description: string; image: string; alt: string; price: string; turnaround: string; action: string; href: string };
  guide?: Guide;
};

const quickQuestions = [
  "Where is my order?",
  "What services do you offer?",
  "How much is printing?",
  "Do you print books?",
  "How do I place an order?",
];

const aliases: Record<string, string[]> = {
  "logo-design": ["logo", "logos", "company logo", "business logo"],
  "brand-identity": ["branding", "brand identity", "brand guidelines"],
  "flyers-and-posters": ["flyer design", "poster design", "design a flyer", "design a poster"],
  "business-cards": ["business card design", "design business cards"],
  "wedding-invitations": ["wedding invitation", "wedding invite"],
  "menus": ["menu design", "restaurant menu"],
  "company-profiles": ["company profile", "business profile"],
  "social-media-graphics": ["social media design", "instagram graphics", "social media posts"],
  "website-design-development": ["website", "web design", "website development", "web development"],
  "roll-up-banners": ["banner design", "roll up banner design"],
  "book-printing-and-binding": ["book printing", "print a book", "print my book", "print books", "books", "book binding", "book", "publish a book", "self publishing", "self-publishing", "novel printing"],
  "training-manuals": ["training manual", "workbook printing", "manual printing"],
  "church-hymn-books-printing": ["hymn book", "hymnal", "church songbook"],
  "coffee-table-books": ["coffee table book", "photography book", "art book"],
  "roll-up-banner-printing": ["roll up banner", "roll-up banner", "pull up banner", "banner printing"],
  "bulk-printing": ["bulk print", "bulk printing", "many pages", "large print run"],
  "bulk-photocopying": ["bulk photocopy", "bulk photocopying", "many copies"],
  "bulk-photocopy-and-printing": ["bulk photocopy and printing"],
  "photocopying": ["photocopy", "photocopying", "copy documents", "document copies"],
  "business-card-printing": ["business card printing", "print business cards", "visiting cards"],
  "flyer-printing": ["flyer printing", "print flyers"],
  "poster-printing": ["poster printing", "print posters"],
  "colour-printing": ["color printing", "colour printing", "full colour printing"],
  "document-printing": ["document printing", "print documents", "print pdf", "print assignment", "print notes", "cv printing"],
  "wedding-card-printing": ["wedding card printing", "print wedding invitations"],
  "lamination": ["lamination", "laminate", "laminating"],
  "custom-printing": ["custom print", "custom printing"],
  "print-bundles-and-packages": ["print bundle", "business bundle", "startup pack", "event kit"],
  "photo-printing": ["photo printing", "print photos", "print pictures"],
  "a3-printing": ["a3 printing", "print a3"],
  "reels-editing": ["reel editing", "instagram reel", "reels", "edit a reel"],
  "tiktok-video-editing": ["tiktok editing", "edit tiktok", "tiktok video"],
  "youtube-editing": ["youtube editing", "edit youtube video", "youtube video"],
  "promotional-videos": ["promo video", "promotional video", "product video"],
  "b-roll-editing": ["b-roll", "b roll editing"],
  "video-advertisements": ["video ad", "video advert", "advertisement video"],
  "short-form-content-editing": ["short form video", "short-form video", "short video editing"],
};

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const money = (value: number) => `KES ${value.toLocaleString("en-KE")}`;
const linkFor = (service: StudioService) => `/services/${service.department}/${service.slug}`;

const printOrderGuide: Guide = {
  title: "Your print order, step by step",
  intro: "Follow this visual checklist at your own pace. You can open the relevant page at each stage and come back here whenever you need help.",
  steps: [
    { title: "Choose what you want printed", description: "Browse the Print Studio and open the service that matches your job — documents, photocopying, business cards, flyers, banners or books.", detail: "Not sure which service fits? Tell Lulu what you are printing and the quantity, and she can point you in the right direction.", href: "/services/printing", action: "Browse print services", icon: Printer },
    { title: "Set your print specifications", description: "On the service page, choose the available options such as size, colour, paper, number of copies and finishing.", detail: "Options vary by service. Check the displayed estimate and minimum quantities before adding the job to your cart.", href: "/services/printing", action: "Choose a print service", icon: ClipboardList },
    { title: "Add your artwork or document", description: "Upload the file requested by that service. Use a print-ready PDF where possible; check the page size, orientation and content before submitting.", detail: "If your artwork is not ready, check whether the service allows you to provide it later or contact the studio before checkout.", href: "/services/printing", action: "Open print services", icon: FileUp },
    { title: "Review your cart", description: "Check each item, quantity, specifications and estimated total. Make sure the selected service and uploaded file are correct.", detail: "Your cart opens as a panel from the site. If something is wrong, return to the service page and adjust it before paying.", actionType: "cart", action: "Open your cart", icon: ShoppingCart },
    { title: "Choose fulfilment and pay", description: "Continue to checkout, provide your contact details, choose an available fulfilment option and review the final amount.", detail: "Follow the on-screen M-Pesa instructions. Only treat an order as paid after the website confirms the payment.", href: "/checkout", action: "Go to checkout", icon: CreditCard },
    { title: "Keep your order details", description: "After placing the order, keep your order number and confirmation. Use the tracking page to check progress when tracking details are available.", detail: "For a deadline-sensitive job, confirm the production timeline with the studio rather than assuming every service has the same turnaround.", href: "/track", action: "Track an order", icon: PackageCheck },
  ],
};

const customWorkGuide: Guide = {
  title: "How to start a custom project",
  intro: "For design, video editing, branding and other work that needs a tailored quote, here's the simplest way to get started.",
  steps: [
    { title: "Choose the service", description: "Browse the Design, Print and Motion studios and open the closest matching service.", detail: "If you are unsure, describe the result you want and Lulu can help identify the right service.", href: "/services", action: "Browse services", icon: ClipboardList },
    { title: "Prepare your brief", description: "Explain what you need, who it is for, the quantity or deliverables, preferred style and intended use.", detail: "Include reference links or examples if you have them. Clear requirements help the studio scope the work accurately.", href: "/contact", action: "Contact the studio", icon: FileUp },
    { title: "Share files and deadline", description: "Provide existing artwork, footage, copy, brand assets or other source files, plus your preferred deadline.", detail: "Do not send passwords or sensitive account credentials. Share only files needed for the project.", href: "/contact", action: "Send your brief", icon: Truck },
    { title: "Review the quotation", description: "The studio confirms the scope, deliverables, price, revisions and realistic timeline before you commit.", detail: "Ask questions or request adjustments before approving the quote.", href: "/contact", action: "Discuss your project", icon: ClipboardList },
    { title: "Approve and follow progress", description: "Once the scope and payment arrangements are agreed, follow the instructions provided by the studio.", detail: "Keep your project reference and use the client portal if your project has one.", href: "/projects", action: "Open client portal", icon: CheckCircle2 },
  ],
};

function GuidePanel({ guide, onOpenCart }: { guide: Guide; onOpenCart: () => void }) {
  const [active, setActive] = useState(0);
  const step = guide.steps[active];
  if (!step) return null;
  const StepIcon = step.icon;
  const progress = ((active + 1) / guide.steps.length) * 100;
  return (
    <section className="mt-3 overflow-hidden rounded-xl border border-line bg-paper shadow-sm" aria-label={guide.title}>
      <div className="border-b border-line bg-paper-2 px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Lulu's visual walkthrough</span>
          <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">Step {active + 1} of {guide.steps.length}</span>
        </div>
        <h3 className="mt-1 text-sm font-bold text-ink">{guide.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{guide.intro}</p>
        <div className="mt-3 flex gap-1" role="progressbar" aria-label="Walkthrough progress" aria-valuemin={0} aria-valuemax={guide.steps.length} aria-valuenow={active + 1}>
          {guide.steps.map((item, index) => <span key={item.title} className={`h-1.5 flex-1 rounded-full transition-colors ${index <= active ? "bg-ink" : "bg-line"}`} />)}
        </div>
      </div>
      <div className="p-3.5">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-paper"><StepIcon className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Stage {active + 1}</p>
            <h4 className="mt-0.5 text-sm font-bold text-ink">{step.title}</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-ink/85">{step.description}</p>
          </div>
        </div>
        <div className="mt-3 rounded-lg border border-line bg-paper-2 p-3">
          <p className="text-[11px] leading-relaxed text-muted-foreground"><strong className="text-ink">Lulu's tip:</strong> {step.detail}</p>
        </div>
        {step.href && <a href={step.href} className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-paper transition-opacity hover:opacity-85">{step.action ?? "Open this step"}<ArrowUpRight className="h-3.5 w-3.5" /></a>}{step.actionType === "cart" && <button type="button" onClick={onOpenCart} className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-paper transition-opacity hover:opacity-85">{step.action ?? "Open your cart"}<ArrowUpRight className="h-3.5 w-3.5" /></button>}
        <div className="mt-3 flex items-center justify-between gap-2">
          <button type="button" onClick={() => setActive(value => Math.max(0, value - 1))} disabled={active === 0} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line px-3 text-xs font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-35"><ArrowLeft className="h-3.5 w-3.5" />Back</button>
          {active === guide.steps.length - 1 ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink"><CheckCircle2 className="h-4 w-4" />Guide complete</span>
          ) : (
            <button type="button" onClick={() => setActive(value => Math.min(guide.steps.length - 1, value + 1))} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-ink px-3 text-xs font-semibold text-paper">Next step<ArrowRight className="h-3.5 w-3.5" /></button>
          )}
        </div>
      </div>
    </section>
  );
}


function findService(question: string): StudioService | undefined {
  const q = normalize(question);
  const matches = serviceCatalog.flatMap(service => {
    const terms = [service.name, service.slug.replace(/-/g, " "), ...(aliases[service.slug] ?? [])]
      .map(normalize)
      .filter(term => term.length > 2);
    const matched = terms.some(term => q.includes(term));
    return matched ? [{ service, score: Math.max(...terms.filter(term => q.includes(term)).map(term => term.length)) }] : [];
  });
  return matches.sort((a, b) => b.score - a.score)[0]?.service;
}

function servicePrice(service: StudioService): string {
  const price = priceFor(service.department, service.slug);
  if (!price) return "This service is quoted individually after we review your brief and specifications.";
  const options = price.options.filter(option => option.amount > 0);
  if (!options.length) return "Please request a quote so the studio can confirm the current price.";
  if (service.slug === "bulk-printing" || service.slug === "bulk-photocopying" || service.slug === "bulk-photocopy-and-printing") {
    return `Bulk rates start from ${money(2)} per B&W double-sided page or ${money(2.5)} per B&W single-sided page, and ${money(5.5)} per colour double-sided page or ${money(6)} per colour single-sided page at the 2,500+ volume tier. Smaller bulk tiers cost more; the minimum is 200 printed sides. The exact rate depends on quantity and print sides.`;
  }
  const listed = options.map(option => `${option.label ? `${option.label}: ` : ""}${money(option.amount)} per ${option.unit}`).join("; ");
  return `Published starting/listed rates: ${listed}.${price.note ? ` ${price.note}` : ""} The final amount may change with quantity, artwork, finishing and fulfilment.`;
}

function serviceCardForHref(href: string): Message["card"] {
  const match = href.match(/^\/services\/(design|printing|motion)\/([^/?#]+)/);
  if (!match) return undefined;
  const service = serviceCatalog.find(item => item.department === match[1] && item.slug === match[2]);
  if (!service || service.slug === "phone-accessories") return undefined;
  const options = priceFor(service.department, service.slug)?.options.filter(option => option.amount > 0) ?? [];
  const starting = options.length ? [...options].sort((a, b) => a.amount - b.amount)[0] : undefined;
  const price = starting ? `From ${money(starting.amount)} / ${starting.unit}` : "Custom quotation";
  const visual = serviceImages[service.slug];
  return { title: service.name, description: service.description, image: visual?.image ?? service.image, alt: visual?.alt ?? `${service.name} service example`, price, turnaround: serviceTurnaround(service.department, service.slug)?.label ?? "Timing confirmed with the studio", action: service.department === "printing" ? "View options & order" : "Explore service", href };
}
function faqAnswer(service: StudioService, question: string): string | undefined {
  const q = normalize(question);
  const faqs = serviceFaqs(service);
  const ranked = faqs.map(faq => {
    const words = normalize(faq.question).split(" ").filter(word => word.length > 3);
    const score = words.reduce((total, word) => total + (q.includes(word) ? 1 : 0), 0);
    return { faq, score };
  }).sort((a, b) => b.score - a.score);
  return ranked[0]?.score && ranked[0].score >= 2 ? ranked[0].faq.answer : undefined;
}

function answerQuestion(raw: string, previousService?: StudioService): Message {
  const q = normalize(raw);
  const has = (...terms: string[]) => terms.some(term => q.includes(normalize(term)));
  const service = findService(raw) ?? previousService;

  if (/^(hi|hello|hey|habari|sasa|good morning|good afternoon|good evening)$/.test(q)) {
    return { role: "assistant", text: "Hello! Welcome to MUCHERA ORIGIN. Tell me what you are trying to create, print or edit. I can help with services, starting prices, files, timelines and how to order." };
  }

  if (has("how do i place a print order", "how do i order prints", "how to order printing", "how do i print", "place a print order", "print order", "printing order", "order photocopies", "how to order photocopies", "how do i place an order", "how to place an order") || ((has("how do i", "how to", "walk me through", "guide me") && has("print", "printing", "photocopy", "copies")))) {
    return { role: "assistant", text: "Absolutely. I'll walk you through a print order, from choosing a service to tracking your finished job. You can move through the steps below and open the relevant pages as you go.", guide: printOrderGuide };
  }

  if ((has("how do i order", "how to order", "how do i get started", "how do i start", "walk me through", "guide me") && service && service.department !== "printing") || has("how do i start a custom project", "how do custom orders work", "how do i request a custom quote")) {
    return { role: "assistant", text: "Of course. For custom creative work, the studio first understands your brief and then confirms the scope, price and timeline. Here's how to get started.", guide: customWorkGuide };
  }

  if (service && has("near me", "nearby", "outside ngara", "outside nairobi", "where can i get", "where can i print")) {
    const answer = faqAnswer(service, raw);
    if (answer) return { role: "assistant", text: answer, link: { label: `View ${service.name}`, href: linkFor(service) } };
  }

  if (has("where are you", "where are you located", "where is your studio", "where can i find you", "location", "address", "directions", "find you", "visit", "ngara", "near me", "nearby")) {
    return { role: "assistant", text: "MUCHERA ORIGIN is based in Ngara, Nairobi, Kenya. For directions, open our Google Maps listing. Please contact us before making a special trip so we can confirm arrangements.", link: { label: "Get directions", href: "https://maps.app.goo.gl/MT26hwy7cs2oDkgE9" } };
  }

  if (service && has("price", "cost", "how much", "rate", "charge", "budget", "quote", "quotation", "fee", "pricing")) {
    return { role: "assistant", text: `For ${service.name}: ${servicePrice(service)}\n\nTo narrow down a quote, send the quantity, size or duration, preferred finish and your deadline.`, link: { label: `View ${service.name}`, href: linkFor(service) } };
  }

  if (service && has("how long", "turnaround", "ready", "urgent", "rush", "express", "deadline", "delivery time", "take")) {
    const answer = faqAnswer(service, raw);
    return { role: "assistant", text: answer ?? `The timeline for ${service.name} depends on the quantity, complexity, supplied files and finishing. Tell us your deadline and specifications; the studio will confirm a realistic schedule before you commit.`, link: { label: `View ${service.name}`, href: linkFor(service) } };
  }

  if (service && has("file", "send", "upload", "format", "pdf", "document", "artwork", "footage", "video clips", "requirements", "need", "prepare")) {
    const answer = faqAnswer(service, raw);
    return { role: "assistant", text: answer ?? `For ${service.name}, share your brief, any reference files, quantity or deliverables, preferred format and deadline. The studio will confirm what is needed for your particular job.`, link: { label: `View ${service.name}`, href: linkFor(service) } };
  }

  if (service && has("order", "buy", "book", "start", "get", "need", "want", "interested", "do you", "can you")) {
    return { role: "assistant", text: `${service.description}\n\nTo get started, share the quantity or deliverables, size or duration, any artwork/footage you already have and your deadline. We will confirm scope, price and next steps before production.`, link: { label: `Explore ${service.name}`, href: linkFor(service) } };
  }

  if (has("thank", "thanks", "asante")) {
    return { role: "assistant", text: "You're welcome. If you share what you need, the quantity and your deadline, I can point you to the right service and the information to prepare." };
  }

  if (service) {
    return { role: "assistant", text: `${service.description}\n\nTypical details we confirm: ${service.features.join("; ")}. Ask me about its price, turnaround, files or how to order.`, link: { label: `View ${service.name}`, href: linkFor(service) } };
  }

  if (has("what services", "services do you", "what do you do", "what can you", "service list", "offer", "do you do design", "do you do printing", "do you do video", "do you print", "do you edit videos", "graphic design", "printing services", "video editing services")) {
    return { role: "assistant", text: "MUCHERA ORIGIN has three creative studios:\n\n• Design Studio — logos, brand identity, flyers, posters, business profiles, websites and social graphics.\n• Print Studio — documents, photocopying, books, manuals, business stationery, banners, stickers, labels and custom printing.\n• Motion Studio — Reels, TikTok, YouTube, promotional videos, advertisements and short-form editing.", link: { label: "Browse all services", href: "/services" } };
  }

  if (has("price", "prices", "cost", "how much", "rate", "rates", "pricing", "budget")) {
    const rate = (department: string, slug: string) => {
      const item = serviceCatalog.find(entry => entry.department === department && entry.slug === slug);
      return item ? servicePrice(item) : "Ask the studio for a quote.";
    };
    return { role: "assistant", text: `Here are published rates and starting points in Kenya shillings:\n\n• Document printing: ${rate("printing", "document-printing")}\n• Photocopying: ${rate("printing", "photocopying")}\n• Bulk printing: ${rate("printing", "bulk-printing")}\n• Logo design: ${rate("design", "logo-design")}\n• Reel editing: ${rate("motion", "reels-editing")}\n• Roll-up banner printing: ${rate("printing", "roll-up-banner-printing")}\n\nThese are listed rates or starting points, not a final quote for every specification. Tell me which service and quantity you need.`, link: { label: "See services and prices", href: "/services" } };
  }

  if (has("order", "checkout", "cart", "pay", "payment", "mpesa", "m pesa", "place an order")) {
    return { role: "assistant", text: "For supported print products, open the service page, choose the available specifications and add the job to your print cart. Continue to checkout to see the available payment and fulfilment steps. For design, video, book projects or custom work, request a quote first. Do not pay based on an unconfirmed chat estimate.", link: { label: "Browse services", href: "/services" } };
  }

  if (has("delivery", "deliver", "pickup", "pick up", "collect", "courier", "shipping")) {
    return { role: "assistant", text: "Printing orders can be collected in Ngara or sent by arranged delivery. Delivery charges depend on the destination and order and should be confirmed before payment. The checkout shows fulfilment choices for eligible print orders." };
  }

  if (has("book", "publishing", "publish", "isbn", "ebook", "novel", "manuscript")) {
    const book = serviceCatalog.find(item => item.slug === "book-printing-and-binding")!;
    return { role: "assistant", text: "We list Book Printing & Binding for novels, workbooks, manuals, reports and self-published titles. We can discuss the book's size, page count, paper, cover, binding, quantity and whether you also need editing, design or an ebook. ISBN and publishing support should be confirmed as part of the project brief; don't assume they are included in a print-only quote.", link: { label: "Book printing & binding", href: linkFor(book) } };
  }

  if (has("turnaround", "how long", "how many days", "time frame", "timeline", "urgent", "rush", "express", "same day", "when ready")) {
    return { role: "assistant", text: "For eligible print orders, the published options are Standard (about 3 days), Express (about 2 days) and Rush (about 24 hours). These are not guaranteed for every job; availability depends on the service, quantity, artwork and finishing. Confirm your deadline with the studio before ordering." };
  }

  if (has("contact", "whatsapp", "phone", "call", "email", "talk to someone", "human", "person")) {
    return { role: "assistant", text: `You can reach MUCHERA ORIGIN on WhatsApp or phone at ${contact.phone}, or email ${contact.email}. Include the service you need and your deadline so we can direct your enquiry.`, link: { label: "Contact the studio", href: "/contact" } };
  }

  return { role: "assistant", text: "I don't want to guess and give you the wrong information. Could you tell me which service you mean and what you need to know — price, turnaround, requirements or how to order? You can also message the studio directly for a confirmed answer.", link: { label: "Chat with us on WhatsApp", href: `${contact.whatsapp}?text=${encodeURIComponent("Hello MUCHERA ORIGIN, I have a question about your services.")}` } };
}

export function ChatAssistant() {
  const printCart = useOptionalPrintCart();
  const openPrintCart = () => {
    if (printCart) printCart.open();
    else window.location.assign("/checkout");
  };
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [messages, setMessages] = useState<Message[]>([{
    role: "assistant",
    text: "Hi! I’m Lulu, your MUCHERA ORIGIN assistant. Ask me about a specific service, its price, turnaround, file requirements or how to order. I’ll distinguish published prices from custom quotations.",
  }]);
  const endRef = useRef<HTMLDivElement>(null);
  const previousServiceRef = useRef<StudioService | undefined>(undefined);
  const unresolvedAttemptsRef = useRef(0);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open, isTyping]);

  useEffect(() => () => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
  }, []);

  const send = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    const wantsHuman = /\b(human|person|agent|real person|talk to someone|speak to someone|customer service|call me)\b/i.test(trimmed);
    const unresolved = /\b(not solved|not resolved|didn.t help|still stuck|same problem|not helpful|you are not helping)\b/i.test(trimmed);
    if (wantsHuman) {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      const next = [...messages, { role: "user" as const, text: trimmed }, { role: "assistant" as const, text: "Absolutely. You can speak to our team directly. I’ll include the recent chat so you don’t have to explain everything again." }];
      setMessages(next);
      setIsTyping(false);
      setDraft("");
      const context = next.slice(-10).map(message => `${message.role === "user" ? "Customer" : "Lulu"}: ${message.text}`).join("\n\n");
      window.open(`${contact.whatsapp}?text=${encodeURIComponent("Hello MUCHERA ORIGIN, I need help from a person. Please review this conversation:\n\n" + context)}`, "_blank", "noopener,noreferrer");
      return;
    }
    unresolvedAttemptsRef.current = unresolved ? unresolvedAttemptsRef.current + 1 : 0;
    if (unresolvedAttemptsRef.current >= 2) {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      const next = [...messages, { role: "user" as const, text: trimmed }, { role: "assistant" as const, text: "I’m sorry this is taking too much effort. Let’s get a person to help, and I’ll pass along this conversation." }];
      setMessages(next);
      setIsTyping(false);
      setDraft("");
      const context = next.slice(-10).map(message => `${message.role === "user" ? "Customer" : "Lulu"}: ${message.text}`).join("\n\n");
      window.open(`${contact.whatsapp}?text=${encodeURIComponent("Hello MUCHERA ORIGIN, Lulu could not resolve my issue. Please review this conversation:\n\n" + context)}`, "_blank", "noopener,noreferrer");
      return;
    }
    const orderQuestion = /\b(where is my order|track my order|order status|check my order|my order status|has my order|is my order ready|ready for collection|has it been dispatched|order payment status)\b/i.test(trimmed);
    const trackingUrlText = trimmed.match(/https?:\/\/[^\s]+/i)?.[0]?.replace(/[),.!?]+$/, "");
    if (orderQuestion || trackingUrlText) {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      setMessages(current => [...current, { role: "user", text: trimmed }]);
      setDraft("");
      setIsTyping(true);
      void (async () => {
        try {
          if (!trackingUrlText) {
            setMessages(current => [...current, { role: "assistant", text: "Absolutely — I can check that for you. For your privacy, please paste the secure order-tracking link from your order confirmation email. An order number, name or phone number alone isn't enough for me to access an order." }]);
            return;
          }
          const url = new URL(trackingUrlText);
          if (url.hostname !== "muchera.co.ke" && url.hostname !== "www.muchera.co.ke") throw new Error("Please use the secure tracking link from your Muchera order confirmation email.");
          const orderId = url.searchParams.get("order");
          const token = url.searchParams.get("token");
          if (!orderId || !token) throw new Error("That link doesn't contain the secure order details. Please open the tracking link from your confirmation email.");
          const order = await getGuestPrintOrderChatStatus({ data: { orderId, token } });
          if (!order) throw new Error("I couldn't verify that tracking link. Please check that it is the original link from your confirmation email.");
          const statusLabel = order.status.replace(/_/g, " ");
          const paymentLabel = order.paymentStatus === "paid" ? "confirmed" : order.paymentStatus === "failed" ? "not completed" : "awaiting confirmation";
          const fulfilmentLabel = order.fulfilmentMethod === "delivery" ? "delivery" : "collection";
          const receipt = order.receiptNumber ? "\nM-PESA receipt: " + order.receiptNumber : "";
          setMessages(current => [...current, { role: "assistant", text: "Here’s the latest update for order " + order.reference + ":\n\n• Order status: " + statusLabel + "\n• Payment: " + paymentLabel + "\n• Total: KES " + Number(order.amountKes).toLocaleString("en-KE") + "\n• Fulfilment: " + fulfilmentLabel + "\n• Turnaround: " + order.turnaround + receipt + "\n\nThis is the latest status recorded in our order system." }]);
        } catch (error) {
          const message = error instanceof Error ? error.message : "I couldn't retrieve that order right now.";
          setMessages(current => [...current, { role: "assistant", text: message + " If you need help, tap Talk to a human and our team will assist." }]);
        } finally {
          setIsTyping(false);
        }
      })();
      return;
    }
    const matchedService = findService(trimmed);
    if (matchedService) previousServiceRef.current = matchedService;
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    setMessages(current => [...current, { role: "user", text: trimmed }]);
    setIsTyping(true);
    setDraft("");
    typingTimerRef.current = setTimeout(() => {
      const reply = answerQuestion(trimmed, previousServiceRef.current);
      const card = reply.link ? serviceCardForHref(reply.link.href) : undefined;
      setMessages(current => [...current, card ? { ...reply, card } : reply]);
      setIsTyping(false);
      typingTimerRef.current = undefined;
    }, 850);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(draft);
  };

  const handoverContext = messages.slice(-8).map(message => `${message.role === "user" ? "Customer" : "Lulu"}: ${message.text}`).join("\n\n");
  const whatsappHref = `${contact.whatsapp}?text=${encodeURIComponent("Hello MUCHERA ORIGIN, I would like human assistance. Please review this conversation so I do not have to repeat myself:\n\n" + handoverContext)}`;

  return (
    <div data-open={open} className="lulu-floating fixed bottom-[calc(6.5rem+env(safe-area-inset-bottom))] right-3 z-[60] md:bottom-6 md:right-6">
      {open && (
        <section role="dialog" aria-label="Chat with Lulu" aria-modal="false" className="mb-3 flex h-[min(72dvh,610px)] w-[min(calc(100vw-1.5rem),390px)] flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-[0_24px_80px_rgba(0,0,0,0.24)]">
          <header className="flex items-center justify-between gap-3 bg-ink px-4 py-4 text-paper">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-paper/10"><Sparkles className="h-5 w-5" /></span>
              <div className="min-w-0"><p className="font-semibold">Lulu</p><p className="text-xs text-paper/65">Service & order support</p></div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-paper/10"><X className="h-5 w-5" /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto bg-paper-2/50 p-3" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className="space-y-2">
                <div className={message.role === "user" ? "ml-8 rounded-2xl rounded-br-sm bg-ink px-3.5 py-3 text-sm text-paper" : "mr-5 rounded-2xl rounded-bl-sm border border-line bg-paper px-3.5 py-3 text-sm text-ink"}>
                  <p className="whitespace-pre-line leading-relaxed">{message.text}</p>
                  {message.link && <a href={message.link.href} target="_blank" rel="noopener noreferrer" onClick={() => { if (window.innerWidth < 768) setOpen(false); }} className="mt-3 inline-flex items-center gap-1 font-semibold underline underline-offset-4">{message.link.label}<ArrowUpRight className="h-3.5 w-3.5" /></a>}
                </div>
                {message.guide && <GuidePanel guide={message.guide} onOpenCart={openPrintCart} />}
                {message.card && (
                  <a href={message.card.href} target="_blank" rel="noopener noreferrer" onClick={() => { if (window.innerWidth < 768) setOpen(false); }} className="mr-1 flex items-center gap-3 rounded-xl border border-line bg-paper p-2.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-service-accent/40 hover:shadow-md">
                    <img src={message.card.image} {...responsiveServiceImage(message.card.image)} alt={message.card.alt} width={80} height={80} loading="lazy" decoding="async" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block line-clamp-1 text-sm font-semibold text-ink">{message.card.title}</span>
                      <span className="mt-1 block line-clamp-2 text-[11px] leading-snug text-muted-foreground">{message.card.description}</span>
                      <span className="mt-2 block text-[10px] text-muted-foreground">{message.card.turnaround}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-service-tint px-2 py-1 text-[10px] font-semibold text-service-accent">{message.card.price}</span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-ink">{message.card.action}<ArrowUpRight className="h-3 w-3" /></span>
                      </span>
                    </span>
                  </a>
                )}
              </div>
            ))}
            {messages.length === 1 && <div className="flex flex-wrap gap-2">{quickQuestions.map(question => <button key={question} type="button" onClick={() => send(question)} className="rounded-full border border-line bg-paper px-3 py-2 text-left text-xs text-ink transition-colors hover:bg-paper-2">{question}</button>)}</div>}
            {isTyping && <div className="mr-auto flex items-center gap-2 rounded-2xl rounded-bl-sm border border-line bg-paper px-4 py-3 text-xs text-muted-foreground" role="status" aria-label="Lulu is typing">
              <span>Lulu is typing</span>
              <span className="lulu-typing-dots" aria-hidden="true"><i /><i /><i /></span>
            </div>}
            <div ref={endRef} />
          </div>
          <div className="border-t border-line bg-paper p-3">
            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <label htmlFor="muchera-chat-message" className="sr-only">Your message</label>
              <input id="muchera-chat-message" value={draft} onChange={event => setDraft(event.target.value)} placeholder="Type your question…" maxLength={600} className="h-11 min-w-0 flex-1 rounded-full border border-line bg-paper-2 px-4 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ink/30" />
              <button type="submit" disabled={!draft.trim()} aria-label="Send message" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-paper transition-opacity disabled:opacity-40"><Send className="h-4 w-4" /></button>
            </form>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-line bg-paper-2 px-3 text-sm font-semibold text-ink transition-colors hover:bg-paper"><MessageCircle className="h-4 w-4" />Talk to a human</a>
            <p className="mt-1 px-1 text-[10px] leading-relaxed text-muted-foreground">Automated guidance only. Confirmed prices, availability and timelines come from the studio.</p>
          </div>
        </section>
      )}
      <button type="button" onClick={() => setOpen(value => !value)} aria-label={open ? "Close Lulu" : "Chat with Lulu"} aria-expanded={open} className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-ink text-paper shadow-xl ring-1 ring-paper/20 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2">
        {open ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
      </button>
    </div>
  );
}
