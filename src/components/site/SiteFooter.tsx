import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { contact, navLinks, services } from "@/lib/site";
import { CookieSettingsLink } from "./CookieConsent";
import { Logo } from "./Logo";
import { PaymentMethods } from "./PaymentMethods";

const socials = [
  { label: "Instagram", href: "https://instagram.com" },
  { label: "Behance", href: "https://behance.net" },
  { label: "LinkedIn", href: "https://linkedin.com" },
  { label: "YouTube", href: "https://youtube.com" },
];

export function SiteFooter() {
  return (
    <footer className="surface-dark">
      <div className="container-x pb-10 pt-20 lg:pt-28">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Logo dark />
            <p className="mt-8 max-w-sm font-display text-3xl leading-tight tracking-tight">Creativity Without Limits.</p>
            <p className="mt-4 max-w-sm text-sm text-silver">An independent creative studio for design, print and motion.</p>
            <div className="mt-6"><PaymentMethods dark /></div>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
            <FooterCol title="Studio">
              {navLinks.map((l) => (
                <Link key={l.to} to={l.to} className="text-paper/80 transition-colors hover:text-paper">{l.label}</Link>
              ))}
            </FooterCol>
            <FooterCol title="Services">
              {services.map((s) => (
                <Link key={s.slug} to={s.to} className="text-paper/80 transition-colors hover:text-paper">{s.short}</Link>
              ))}
            </FooterCol>
            <FooterCol title="Contact">
              <a href={`mailto:${contact.email}`} className="break-all text-paper/80 hover:text-paper">{contact.email}</a>
              <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="text-paper/80 hover:text-paper">{contact.phone}</a>
              <span className="text-paper/80">{contact.location}</span>
              <a href={contact.whatsapp} target="_blank" rel="noreferrer" className="text-paper/80 hover:text-paper">Message Muchera on WhatsApp <ArrowUpRight className="inline h-3.5 w-3.5" /></a>
            </FooterCol>
          </div>
        </div>
        <div className="mt-20 flex flex-col gap-6 border-t border-line-dark pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <CookieSettingsLink />
            <Link to="/privacy" className="text-sm text-silver hover:text-paper">Privacy policy</Link>
            {socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1 text-sm text-silver hover:text-paper">
                {s.label} <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            ))}
          </div>
          <p className="text-xs text-silver">© {new Date().getFullYear()} MUCHERA ORIGIN. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 text-sm">
      <span className="text-eyebrow mb-2 text-silver">{title}</span>
      {children}
    </div>
  );
}
