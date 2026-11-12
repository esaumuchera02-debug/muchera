import { Link } from "@tanstack/react-router";
import logo from "@/assets/muchera-logo.png.asset.json";

export function Logo({ dark, className = "" }: { dark?: boolean; className?: string }) {
  return (
    <Link to="/" aria-label="MUCHERA ORIGIN home" className={`flex shrink-0 items-center gap-2.5 ${className}`}>
      <img src={logo.url} alt="" width={302} height={175} className={`h-12 w-auto ${dark ? "logo-invert" : ""}`} />
      <span className={`text-eyebrow hidden sm:inline ${dark ? "text-silver" : "text-muted-foreground"}`}>Origin</span>
    </Link>
  );
}
