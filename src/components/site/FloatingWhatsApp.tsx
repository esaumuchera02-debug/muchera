import { MessageCircle } from "lucide-react";
import { contact } from "@/lib/site";
import { useLocation } from "@tanstack/react-router";
import { printConfigs } from "@/lib/print-configs";

export function FloatingWhatsApp() {
  const { pathname } = useLocation();
  const parts = pathname.split("/").filter(Boolean);
  const slug = parts[2];
  const hasStickyOrder = parts[0] === "services" && parts.length === 3 && (parts[1] === "design" || parts[1] === "motion" || (parts[1] === "printing" && slug && (slug === "roll-up-banner-printing" || printConfigs[slug]) && !slug.startsWith("bulk-")));
  if (hasStickyOrder) return null;
  const href = `${contact.whatsapp}?text=${encodeURIComponent("Hello Muchera, I'd like to ask about a project.")}`;
  return (
    <a href={href} target="_blank" rel="noreferrer" aria-label="Chat with Muchera on WhatsApp"
      className="floating-whatsapp fixed bottom-[calc(6.5rem+env(safe-area-inset-bottom))] right-3 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 md:bottom-6 md:right-6 md:h-14 md:w-14">
      <MessageCircle className="h-6 w-6" />
    </a>
  );
}
