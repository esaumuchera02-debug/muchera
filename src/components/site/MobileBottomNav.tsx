import { Link } from "@tanstack/react-router";
import { ClipboardList, House, Layers3, MessageCircle, ShoppingCart } from "lucide-react";
import { useAccess } from "@/components/site/HeaderAccount";
import { useOptionalPrintCart } from "@/components/site/PrintCart";
import { useUnreadProjectMessageCount } from "@/lib/project-unread";

/**
 * Persistent, thumb-friendly mobile navigation.
 * The cart action is only mounted when the shared cart provider is available.
 * This keeps navigation usable on isolated route previews and during provider
 * remounts instead of throwing and blanking the whole page.
 */
export function MobileBottomNav() {
  const access = useAccess();
  const cart = useOptionalPrintCart();
  const portalTo = access === "admin" ? "/admin" : "/projects";
  const portalLabel = access === "admin" ? "Studio" : "Client Portal";
  const quantity = cart?.items.length ?? 0;
  const unreadMessages = useUnreadProjectMessageCount(access === "admin");

  return (
    <nav className="mobile-bottom-nav" aria-label="Quick navigation">
      <div className="mobile-bottom-nav__inner">
        <Link
          to="/"
          activeOptions={{ exact: true }}
          className="mobile-bottom-nav__link"
          activeProps={{ className: "mobile-bottom-nav__link is-active" }}
          aria-label="Home"
        >
          <span className="mobile-bottom-nav__icon"><House aria-hidden="true" /></span>
          <span className="mobile-bottom-nav__label">Home</span>
        </Link>
        <Link
          to="/services"
          className="mobile-bottom-nav__link"
          activeProps={{ className: "mobile-bottom-nav__link is-active" }}
          aria-label="Browse services"
        >
          <span className="mobile-bottom-nav__icon"><Layers3 aria-hidden="true" /></span>
          <span className="mobile-bottom-nav__label">Services</span>
        </Link>
        {cart && (
          <button
            type="button"
            className="mobile-bottom-nav__link"
            onClick={cart.open}
            aria-label={`Open cart, ${quantity} ${quantity === 1 ? "item" : "items"}`}
            disabled={!cart.ready}
          >
            <span className="mobile-bottom-nav__icon relative">
              <ShoppingCart aria-hidden="true" />
              {quantity > 0 && (
                <span className="absolute -right-2 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-[var(--ink)] px-1 text-[9px] font-bold leading-none text-[var(--paper)]">
                  {quantity > 99 ? "99+" : quantity}
                </span>
              )}
            </span>
            <span className="mobile-bottom-nav__label">Cart</span>
          </button>
        )}
        <Link
          to={portalTo}
          className="mobile-bottom-nav__link"
          activeProps={{ className: "mobile-bottom-nav__link is-active" }}
          aria-label={`${portalLabel}${access === "admin" && unreadMessages > 0 ? `, ${unreadMessages} unread messages` : ""}`}
        >
          <span className="mobile-bottom-nav__icon relative"><ClipboardList aria-hidden="true" />{access === "admin" && unreadMessages > 0 && <span className="connect-unread-badge" aria-label={`${unreadMessages} unread messages`}>{unreadMessages > 99 ? "99+" : unreadMessages}</span>}</span>
          <span className="mobile-bottom-nav__label">{portalLabel}</span>
        </Link>
        <Link
          to="/contact"
          className="mobile-bottom-nav__link"
          activeProps={{ className: "mobile-bottom-nav__link is-active" }}
          aria-label="Contact Muchera"
        >
          <span className="mobile-bottom-nav__icon"><MessageCircle aria-hidden="true" /></span>
          <span className="mobile-bottom-nav__label">Contact</span>
        </Link>
      </div>
    </nav>
  );
}
