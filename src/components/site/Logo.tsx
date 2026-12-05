import { Link } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import logo from "@/assets/muchera-logo.png.asset.json";

export function Logo({ className = "", onClick }: { className?: string; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <Link to="/" onClick={onClick} aria-label="MUCHERA ORIGIN home" className={`site-brand flex shrink-0 items-center ${className}`}>
      <img src={logo.url} alt="MUCHERA ORIGIN" width={302} height={175} className="site-brand-logo h-10 w-auto sm:h-11" />
    </Link>
  );
}
