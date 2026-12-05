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
    <footer className="site-footer">
      <div className="container-x pb-10 pt-20 lg:pt-28">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Logo dark />
            <p className="site-footer-tagline mt-8 max-w-sm font-display text-3xl leading-tight tracking-tight">Creativity Without Limits.</p>
            <p className="site-footer-description mt-4 max-w-sm text-sm">An independent creative studio for design, print and motion.</p>
            <div className="site-footer-payments mt-6"><PaymentMethods /></div>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
            <FooterCol title="Studio">
              {navLinks.map((l) => (
                <Link key={l.to} to={l.to} className="site-footer-link transition-colors">{l.label}</Link>
              ))}
            </FooterCol>
            <FooterCol title="Services">
              {services.map((s) => (
                <Link key={s.slug} to={s.to} className="text-paper/80 transition-colors hover:text-paper">{s.short}</Link>
              ))}
            </FooterCol>
            <FooterCol title="Contact">
              <a href={`mailto:${contact.email}`} className="site-footer-link break-all">{contact.email}</a>
              <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="site-footer-link">{contact.phone}</a>
              <span className="site-footer-link">{contact.location}</span>
              <a href={contact.whatsapp} target="_blank" rel="noreferrer" className="text-paper/80 hover:text-paper">Message Muchera on WhatsApp <ArrowUpRight className="inline h-3.5 w-3.5" /></a>
            </FooterCol>
          </div>
        </div>
        <div className="site-footer-bottom mt-20 flex flex-col gap-6 border-t pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="site-footer-meta flex flex-wrap gap-x-6 gap-y-2">
            <span className="site-footer-meta-link"><CookieSettingsLink /></span>
            <Link to="/privacy" className="site-footer-meta-link text-sm">Privacy policy</Link>
            {socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="site-footer-meta-link group inline-flex items-center gap-1 text-sm">
                {s.label} <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            ))}
          </div>
          <p className="site-footer-copyright text-xs">© {new Date().getFullYear()} MUCHERA ORIGIN. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 text-sm">
      <span className="site-footer-heading text-eyebrow mb-2">{title}</span>
      {children}
    </div>
  );
}
