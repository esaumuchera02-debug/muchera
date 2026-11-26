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
      className="fixed bottom-6 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 md:right-6">
      <MessageCircle className="h-6 w-6" />
    </a>
  );
}
