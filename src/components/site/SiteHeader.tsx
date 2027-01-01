import { Link, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, Moon, Sun, X, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { navLinks } from "@/lib/site";
import { Logo } from "./Logo";
import { HeaderCart } from "./PrintCart";
import { HeaderAccount } from "./HeaderAccount";
import { ServiceSearch } from "./ServiceSearch";

const headerLinks = navLinks.filter((l) => l.to !== "/projects");
const mobileServiceLinks = [
  { to: "/services/printing", label: "Print" },
  { to: "/services/motion", label: "Motion" },
  { to: "/services/design", label: "Design" },
] as const;
const mobilePageLinks = headerLinks.filter(
  (link) => !mobileServiceLinks.some((service) => service.to === link.to),
);

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuTop, setMenuTop] = useState(64);
  const headerRef = useRef<HTMLElement>(null);
  const [darkMode, setDarkMode] = useState(false);
  const isCheckoutRoute = useRouterState({ select: (state) => state.location.pathname === "/checkout" });

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const saved = window.localStorage.getItem("muchera-theme");
      const enabled = saved === "dark" || ((!saved || saved === "system") && media.matches);
      document.documentElement.classList.toggle("dark", enabled);
      setDarkMode(enabled);
    };
    applyTheme();
    const onSystemChange = () => {
      const saved = window.localStorage.getItem("muchera-theme");
      if (!saved || saved === "system") applyTheme();
    };
    media.addEventListener("change", onSystemChange);
    window.addEventListener("storage", applyTheme);
    return () => {
      media.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", applyTheme);
    };
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("muchera-theme", next ? "dark" : "light");
    setDarkMode(next);
  };

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    // Lock <html>, not <body>: html already has overflow clip, so locking body makes it a scroll
    // container and the sticky header drops out of view along with the menu's close button.
    const root = document.documentElement;
    root.style.overflow = open ? "hidden" : "";
    return () => {
      root.style.overflow = "";
    };
  }, [open]);

  // The tall announcement banner scrolls away, so the header can start well below the top of the page.
  // Hang the menu from the header's real bottom edge (and keep it there on resize/rotation) instead of a fixed 4rem.
  const measureMenuTop = () => Math.max(0, Math.round(headerRef.current?.getBoundingClientRect().bottom ?? 64));

  useEffect(() => {
    if (!open) return;
    const onResize = () => setMenuTop(measureMenuTop());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <div className="flex h-8 sm:h-10 items-center justify-center gap-2 overflow-hidden bg-ink px-3 text-center text-[10px] font-medium leading-4 text-paper sm:text-xs">
        <Zap className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
        <p className="truncate sm:hidden">Standard usually 24h · Rush 4h +KES 300, Nairobi · Delivery extra</p>
        <p className="hidden sm:line-clamp-2"><strong>Standard:</strong> Same-day or next-day, usually within 24 hours. <strong>Rush:</strong> Same-day within 4 hours · +KES 300 · Nairobi only. Delivery fees depend on destination · M-Pesa accepted.</p>
      </div>
      <header ref={headerRef} className={`sticky top-0 z-50 transition-all duration-500 ${scrolled ? "border-b border-line bg-paper/80 backdrop-blur-xl" : "bg-paper/0"}`}>
        <div className="container-x flex h-(--site-header-h) items-center justify-between gap-3 py-2">
          <Logo />
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main">
            {headerLinks.map((l) => (
              <Link key={l.to} to={l.to} activeOptions={{ exact: true }} className="rounded-full px-3 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-ink" activeProps={{ className: "text-ink" }}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="outline" type="button" aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} aria-pressed={darkMode} onClick={toggleTheme} className={`hidden h-10 w-10 items-center justify-center rounded-full border-line p-0 xl:inline-flex ${isCheckoutRoute ? "xl:hidden" : ""}`}>
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="outline" size="icon" type="button" aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} aria-pressed={darkMode} onClick={toggleTheme} className={`grid h-10 w-10 place-items-center rounded-full border-line xl:hidden ${isCheckoutRoute ? "hidden" : ""}`}>
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <ServiceSearch compact className="hidden xl:inline-flex" />
            <HeaderCart />
            <HeaderAccount compact className="inline-flex" />
            <Button asChild variant="brand" size="pill" className="header-start-project hidden sm:inline-flex">
              <Link to="/start-project">Start a Project</Link>
            </Button>
            <Button variant="outline" size="icon" type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="muchera-mobile-navigation" onClick={() => { if (!open) setMenuTop(measureMenuTop()); setOpen((o) => !o); }} className="grid h-10 w-10 place-items-center rounded-full border border-line xl:hidden">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Outside <header>: its backdrop-blur would otherwise become this fixed panel's containing block. */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            id="muchera-mobile-navigation"
            style={{ top: menuTop }}
            className="fixed inset-x-0 bottom-0 z-40 bg-paper text-ink xl:hidden"
          >
            <div className="container-x flex h-full min-h-0 flex-col gap-4 py-4">
              <div className="flex shrink-0 items-center gap-2">
                <ServiceSearch onNavigate={() => setOpen(false)} className="min-w-0 flex-1" />
                <Button
                  variant="outline"
                  size="icon"
                  type="button"
                  aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
                  aria-pressed={darkMode}
                  onClick={toggleTheme}
                  className="h-11 w-11 shrink-0 rounded-full border-line bg-transparent text-ink hover:bg-muted"
                >
                  {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </Button>
              </div>

              <nav className="grid shrink-0 grid-cols-3 gap-2" aria-label="Services">
                {mobileServiceLinks.map((service) => (
                  <Link
                    key={service.to}
                    to={service.to}
                    onClick={() => setOpen(false)}
                    activeOptions={{ exact: false }}
                    className="flex min-h-16 items-center justify-center rounded-2xl border border-line bg-paper-2 px-2 py-3 text-sm font-semibold tracking-tight text-ink transition-colors hover:bg-muted"
                    activeProps={{ className: "flex min-h-16 items-center justify-center rounded-2xl border border-ink bg-ink px-2 py-3 text-sm font-semibold tracking-tight text-paper" }}
                  >
                    {service.label}
                  </Link>
                ))}
              </nav>

              <nav className="min-h-0 flex-1 overflow-y-auto" aria-label="Main pages">
                {mobilePageLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setOpen(false)}
                    activeOptions={{ exact: true }}
                    className="flex min-h-11 items-center border-b border-line py-2.5 text-[15px] font-medium text-muted-foreground transition-colors hover:text-ink"
                    activeProps={{ className: "flex min-h-11 items-center border-b border-ink py-2.5 text-[15px] font-semibold text-ink" }}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <button type="button" onClick={() => { setOpen(false); window.dispatchEvent(new Event("muchera:open-tour")); }} className="shrink-0 self-start py-1 text-sm font-semibold text-muted-foreground underline-offset-4 transition hover:text-ink hover:underline">Take a tour</button>
              <div className="grid shrink-0 grid-cols-3 gap-2 border-t border-line bg-paper pt-3">
                <Button asChild variant="outline" className="h-12 rounded-xl border-line px-2 text-xs text-ink">
                  <Link to="/projects" onClick={() => setOpen(false)}>Client Portal</Link>
                </Button>
                <HeaderAccount onNavigate={() => setOpen(false)} className="h-12 w-full justify-center rounded-xl px-2 text-xs" />
                <Button asChild variant="brand" className="h-12 rounded-xl px-2 text-xs">
                  <Link to="/start-project" onClick={() => setOpen(false)}>Start Project <ArrowUpRight className="ml-1 h-4 w-4" /></Link>
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
