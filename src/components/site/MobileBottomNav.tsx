import { Link } from "@tanstack/react-router";
import { BriefcaseBusiness, House, Layers3, MessageCircle, UserRound } from "lucide-react";

const items = [
  { to: "/", label: "Home", icon: House, exact: true },
  { to: "/services", label: "Services", icon: Layers3, exact: false },
  { to: "/work", label: "Work", icon: BriefcaseBusiness, exact: false },
  { to: "/about", label: "About", icon: UserRound, exact: false },
  { to: "/contact", label: "Contact", icon: MessageCircle, exact: false },
] as const;

/** Compact mobile navigation designed as a persistent, thumb-friendly tab bar. */
export function MobileBottomNav() {
  return (
    <nav className="mobile-bottom-nav" aria-label="Quick navigation">
      <div className="mobile-bottom-nav__inner">
        {items.map(({ to, label, icon: Icon, exact }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: exact ?? false }}
            className="mobile-bottom-nav__link"
            activeProps={{ className: "mobile-bottom-nav__link is-active" }}
            aria-label={label}
          >
            <span className="mobile-bottom-nav__icon"><Icon aria-hidden="true" /></span>
            <span className="mobile-bottom-nav__label">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
