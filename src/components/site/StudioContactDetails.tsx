import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock, Mail, MapPin, MessageCircle, Phone, Truck } from "lucide-react";
import { studioProfileQuery } from "@/lib/studio-profile";

export function StudioContactDetails({ compact = false }: { compact?: boolean }) {
  const { data: profile } = useSuspenseQuery(studioProfileQuery);
  const whatsapp = `https://wa.me/${profile.whatsapp_number}`;
  return (
    <section
      aria-label="Studio contact and delivery details"
      className={`studio-contact-details ${compact ? "mt-8 border-y border-line py-6" : "mt-10 border-y border-line py-8"}`}
    >
      <div className="studio-contact-details-grid contact-info-list">
        <div className="studio-contact-item">
          <MapPin aria-hidden="true" />
          <div><h2>Studio</h2><p>{profile.location}</p></div>
        </div>
        <div className="studio-contact-item">
          <Clock aria-hidden="true" />
          <div><h2>Opening hours</h2><p className="whitespace-pre-line">{profile.hours}</p></div>
        </div>
        <div className="studio-contact-item">
          <Truck aria-hidden="true" />
          <div><h2>Delivery zones</h2><ul>{profile.delivery_zones.map((zone) => <li key={zone}>{zone}</li>)}</ul></div>
        </div>
        <div className="studio-contact-item">
          <Mail aria-hidden="true" />
          <div><h2>Contact</h2>
          <div className="contact-methods">
            <a href={`mailto:${profile.email}`}><Mail aria-hidden="true" />{profile.email}</a>
            <a href={`tel:${profile.phone.replace(/\\s/g, "")}`}><Phone aria-hidden="true" />{profile.phone}</a>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />WhatsApp</a>
          </div></div>
        </div>
      </div>
    </section>
  );
}
