import { Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { studioProfileQuery } from "@/lib/studio-profile";
import { ArrowUpRight } from "lucide-react";
import { contact, navLinks, services } from "@/lib/site";
import { CookieSettingsLink } from "./CookieConsent";
import { Logo } from "./Logo";
import { PaymentMethods } from "./PaymentMethods";

export function SiteFooter() {
  const hydrated = useHydrated();
  const profile = useQuery(studioProfileQuery);
  return (
    <footer className="site-footer">
      <div className="container-x pb-10 pt-20 lg:pt-28">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Logo />
            <p className="site-footer-tagline mt-8 max-w-sm font-display text-3xl leading-tight tracking-tight">Creativity Without Limits.</p>
            <p className="site-footer-description mt-4 max-w-sm text-sm">An independent creative studio for design, print and motion.</p>
            <div className="site-footer-payments mt-6"><PaymentMethods /></div>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
            <FooterCol title="Studio">{navLinks.map((l) => <Link key={l.to} to={l.to} className="site-footer-link transition-colors">{l.label}</Link>)}<Link to="/wrapped" className="site-footer-link transition-colors">Muchera Wrapped</Link><button type="button" onClick={() => window.dispatchEvent(new Event("muchera:open-tour"))} className="site-footer-link text-left transition-colors">Take a tour</button></FooterCol>
            <FooterCol title="Services">{services.map((s) => <Link key={s.slug} to={s.to} className="site-footer-link transition-colors">{s.short}</Link>)}</FooterCol>
            <FooterCol title="Contact">
              <a href={`mailto:${contact.email}`} className="site-footer-link break-all">{contact.email}</a>
              <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="site-footer-link">{contact.phone}</a>
              {hydrated && profile.data?.location && <span className="site-footer-link">{profile.data.location}</span>}
              <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" className="site-footer-link">Message Muchera on WhatsApp <ArrowUpRight className="inline h-3.5 w-3.5" /></a>
            </FooterCol>
          </div>
        </div>
        <div className="site-footer-bottom mt-20 flex flex-col gap-6 border-t pt-8 sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Legal and privacy" className="site-footer-meta flex flex-wrap gap-x-6 gap-y-3">
            <span className="site-footer-meta-link"><CookieSettingsLink /></span>
            <Link to="/privacy" className="site-footer-meta-link text-sm">Privacy</Link>
            <Link to="/terms" className="site-footer-meta-link text-sm">Terms</Link>
            <Link to="/refunds" className="site-footer-meta-link text-sm">Refunds</Link>
            <Link to="/cookies" className="site-footer-meta-link text-sm">Cookies</Link>
            <Link to="/data-request" className="site-footer-meta-link text-sm">Privacy Centre</Link>
          </nav>
          <p className="site-footer-copyright text-xs">© {new Date().getFullYear()} MUCHERA ORIGIN. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-3 text-sm"><span className="site-footer-heading text-eyebrow mb-2">{title}</span>{children}</div>;
}
