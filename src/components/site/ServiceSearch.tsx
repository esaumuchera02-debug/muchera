import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { departments, type DepartmentKey } from "@/lib/departments";
import { serviceCatalog, type StudioService } from "@/lib/service-catalog";
import { matchesService } from "@/lib/service-search";

const order: DepartmentKey[] = ["design", "printing", "motion"];

export function ServiceSearch({ className, onNavigate, compact = false }: { className?: string; onNavigate?: () => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen(o => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => serviceCatalog.filter(s => matchesService(s, query)), [query]);

  const go = (service: StudioService) => {
    setOpen(false); setQuery(""); onNavigate?.();
    const params = { service: service.slug };
    if (service.department === "design") void navigate({ to: "/services/design/$service", params });
    else if (service.department === "printing") void navigate({ to: "/services/printing/$service", params });
    else void navigate({ to: "/services/motion/$service", params });
  };

  return <>
    <Button type="button" variant="outline" size={compact ? "icon" : "default"} aria-label="Search services" title="Search services (Ctrl K)" onClick={() => setOpen(true)} className={`${compact ? "h-10 w-10 rounded-full p-0" : "h-11 gap-2 rounded-full px-4"} border-line text-muted-foreground ${className ?? ""}`}>
      <Search className="h-4 w-4" />{!compact && <span>Search services</span>}
    </Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Search services</DialogTitle>
        <DialogDescription className="sr-only">Find any design, printing or video service</DialogDescription>
        <Command shouldFilter={false}>
          <CommandInput value={query} onValueChange={setQuery} placeholder="Search banners, business cards, reels…" />
          <CommandList className="max-h-[60vh]">
            <CommandEmpty>No matching service. Try another word.</CommandEmpty>
            {order.map(dep => {
              const items = results.filter(s => s.department === dep);
              if (!items.length) return null;
              return <CommandGroup key={dep} heading={departments[dep].name}>
                {items.map(s => <CommandItem key={`${dep}-${s.slug}`} value={`${dep}-${s.slug}`} onSelect={() => go(s)}>
                  <span className="min-w-0"><span className="block truncate text-ink">{s.name}</span><span className="block truncate text-xs text-muted-foreground">{s.description}</span></span>
                </CommandItem>)}
              </CommandGroup>;
            })}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  </>;
}
