import { Link } from "@tanstack/react-router";
import { ClipboardList, House, Layers3, MessageCircle, ShoppingCart } from "lucide-react";
import { useAccess } from "@/components/site/HeaderAccount";
import { usePrintCart } from "@/components/site/PrintCart";

/**
 * Persistent, thumb-friendly mobile navigation.
 * Prioritises the actions customers use most: discover services, open their cart,
 * and return to their orders. Admins get a direct route to the studio workspace.
 */
export function MobileBottomNav() {
  const access = useAccess();
  const { items, open, ready } = usePrintCart();
  const portalTo = access === "admin" ? "/admin" : "/projects";
  const portalLabel = access === "admin" ? "Studio" : "My orders";
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);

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
        <button
          type="button"
          className="mobile-bottom-nav__link"
          onClick={open}
          aria-label={`Open cart, ${quantity} items`}
          disabled={!ready}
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
        <Link
          to={portalTo}
          className="mobile-bottom-nav__link"
          activeProps={{ className: "mobile-bottom-nav__link is-active" }}
          aria-label={portalLabel}
        >
          <span className="mobile-bottom-nav__icon"><ClipboardList aria-hidden="true" /></span>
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
