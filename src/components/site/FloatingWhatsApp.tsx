import { MessageCircle } from "lucide-react";
import { contact } from "@/lib/site";

export function FloatingWhatsApp() {
  const href = `${contact.whatsapp}?text=${encodeURIComponent("Hello Muchera, I'd like to ask about a project.")}`;
  return (
    <a href={href} target="_blank" rel="noreferrer" aria-label="Chat with Muchera on WhatsApp"
      className="fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 md:bottom-6 md:right-6">
      <MessageCircle className="h-6 w-6" />
    </a>
  );
}
