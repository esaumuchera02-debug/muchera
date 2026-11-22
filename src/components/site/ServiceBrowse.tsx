import { Link } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { serviceCatalog } from "@/lib/service-catalog";
import type { DepartmentKey } from "@/lib/departments";

const tabs = [
  { key: "printing", label: "Printing", to: "/services/printing" },
  { key: "design", label: "Graphic Design", to: "/services/design" },
  { key: "motion", label: "Video & Motion", to: "/services/motion" },
] as const;

export function DepartmentTabs({ active }: { active?: DepartmentKey }) {
  return <nav aria-label="Departments" className="flex gap-2 overflow-x-auto py-2">
    {tabs.map(tab => <Button key={tab.key} asChild variant={active === tab.key ? "brand" : "brand-outline"} size="pill" className="h-10 shrink-0 px-4 text-xs sm:text-sm"><Link to={tab.to} aria-current={active === tab.key ? "page" : undefined}>{tab.label}<span className="opacity-70">{serviceCatalog.filter(service => service.department === tab.key).length}</span></Link></Button>)}
  </nav>;
}

export function ServiceSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <div role="search" className="relative min-w-0">
    <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
    <Input type="search" aria-label="Search services" placeholder="Search services…" value={value} onChange={e => onChange(e.target.value)} className="h-11 border-line bg-paper pl-10 pr-11 [&::-webkit-search-cancel-button]:hidden" />
    {value && <Button variant="ghost" size="icon" title="Clear search" aria-label="Clear search" onClick={() => onChange("")} className="absolute right-1 top-1"><X className="h-4 w-4" /></Button>}
  </div>;
}