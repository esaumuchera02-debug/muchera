import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock, Mail, MapPin, MessageCircle, Phone, Truck } from "lucide-react";
import { studioProfileQuery } from "@/lib/studio-profile";

export function StudioContactDetails({ compact = false }: { compact?: boolean }) {
  const { data: profile } = useSuspenseQuery(studioProfileQuery);
  const whatsapp = `https://wa.me/${profile.whatsapp_number}`;
  return <section aria-label="Studio contact and delivery details" className={compact ? "mt-8 border-y border-line py-6" : "mt-10 border-y border-line py-8"}>
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      <div><MapPin className="h-5 w-5 text-service-accent" /><h2 className="mt-3 text-sm font-semibold">Studio</h2><p className="mt-2 text-sm text-muted-foreground">{profile.location}</p></div>
      <div><Clock className="h-5 w-5 text-service-accent" /><h2 className="mt-3 text-sm font-semibold">Opening hours</h2><p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{profile.hours}</p></div>
      <div><Truck className="h-5 w-5 text-service-accent" /><h2 className="mt-3 text-sm font-semibold">Delivery zones</h2><ul className="mt-2 space-y-1 text-sm text-muted-foreground">{profile.delivery_zones.map(zone => <li key={zone}>{zone}</li>)}</ul></div>
      <div><Mail className="h-5 w-5 text-service-accent" /><h2 className="mt-3 text-sm font-semibold">Contact</h2><div className="mt-2 space-y-2 text-sm"><a href={`mailto:${profile.email}`} className="flex items-start gap-2 break-all text-muted-foreground hover:text-foreground"><Mail className="mt-0.5 h-4 w-4 shrink-0" />{profile.email}</a><a href={`tel:${profile.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground"><Phone className="h-4 w-4 shrink-0" />{profile.phone}</a><a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-muted-foreground hover:text-foreground"><MessageCircle className="h-4 w-4 shrink-0" />WhatsApp</a></div></div>
    </div>
  </section>;
}
