import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { LayoutDashboard, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Access = "guest" | "client" | "admin";

async function readAccess(userId: string | undefined): Promise<Access> {
  if (!userId) return "guest";
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  return data === true ? "admin" : "client";
}

export function useAccess() {
  const [access, setAccess] = useState<Access>("guest");
  useEffect(() => {
    let active = true;
    const update = (id: string | undefined) => void readAccess(id).then(a => { if (active) setAccess(a); }).catch(() => { if (active) setAccess(id ? "client" : "guest"); });
    void supabase.auth.getSession().then(({ data }) => update(data.session?.user.id));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => update(session?.user.id));
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  return access;
}

const labels: Record<Access, string> = { guest: "Sign in", client: "My Projects", admin: "Studio Admin" };

export function HeaderAccount({ onNavigate, className = "", compact = false }: { onNavigate?: () => void; className?: string; compact?: boolean }) {
  const access = useAccess();
  const Icon = access === "admin" ? LayoutDashboard : UserRound;
  return (
    <Button asChild variant="outline" size={compact ? "icon" : "pill"} title={labels[access]} aria-label={labels[access]} className={`shrink-0 border-line ${compact ? "h-10 w-10 rounded-full" : ""} ${className}`}>
      <Link to={access === "admin" ? "/admin" : access === "guest" ? "/auth" : "/projects"} onClick={onNavigate}>
        <Icon className="h-4 w-4" />{!compact && labels[access]}
      </Link>
    </Button>
  );
}
