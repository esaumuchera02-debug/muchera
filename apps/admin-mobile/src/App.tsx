import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Activity, ArrowDownLeft, ArrowUpRight, BriefcaseBusiness, CheckCircle2, ChevronRight, CircleDollarSign, LayoutDashboard, LockKeyhole, LogOut, RefreshCw, ShieldCheck, Smartphone, UserRound, XCircle } from "lucide-react";
import { missingSupabaseConfig, supabase } from "./lib/supabase";

type Project = {
  id: string;
  title: string;
  status: string;
  contact_name: string | null;
  updated_at: string;
};

type Screen = "overview" | "projects";

const navItems: { id: Screen; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "projects", label: "Projects", icon: BriefcaseBusiness }
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function statusLabel(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function App() {
  const [sessionReady, setSessionReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [screen, setScreen] = useState<Screen>("overview");
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const verifyAdmin = useCallback(async () => {
    if (!supabase) return false;
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setIsAdmin(false);
      return false;
    }
    const { data, error: roleError } = await supabase.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "admin"
    });
    if (roleError || data !== true) {
      await supabase.auth.signOut();
      setIsAdmin(false);
      setError("This account does not have studio administrator access.");
      return false;
    }
    setIsAdmin(true);
    setError("");
    return true;
  }, []);

  const loadProjects = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    setLoadingProjects(true);
    const { data, error: queryError } = await supabase
      .from("client_projects")
      .select("id,title,status,contact_name,updated_at")
      .order("updated_at", { ascending: false })
      .limit(100);
    if (queryError) {
      setError("Projects could not be loaded. Check the connection and administrator permissions.");
    } else {
      setProjects((data ?? []) as Project[]);
      setError("");
    }
    setLoadingProjects(false);
  }, [isAdmin]);

  useEffect(() => {
    if (!supabase) {
      setSessionReady(true);
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      if (data.session) await verifyAdmin();
      if (active) setSessionReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setIsAdmin(false);
        setProjects([]);
        setSessionReady(true);
        return;
      }
      window.setTimeout(() => { void verifyAdmin(); }, 0);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [verifyAdmin]);

  useEffect(() => {
    if (isAdmin) void loadProjects();
  }, [isAdmin, loadProjects]);

  const stats = useMemo(() => ({
    active: projects.filter((project) => !["delivered", "cancelled"].includes(project.status)).length,
    review: projects.filter((project) => project.status === "client_review").length,
    delivered: projects.filter((project) => project.status === "delivered").length
  }), [projects]);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setSubmitting(true);
    setError("");
    setNotice("");
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setSubmitting(false);
    setPassword("");
    if (signInError) {
      setError("Sign-in failed. Check your email and password.");
      return;
    }
    const allowed = await verifyAdmin();
    if (!allowed) setNotice("Your account was checked, but it does not have administrator access.");
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setIsAdmin(false);
    setProjects([]);
    setScreen("overview");
  }

  async function refresh() {
    setRefreshing(true);
    await loadProjects();
    setRefreshing(false);
  }

  if (missingSupabaseConfig()) {
    return <main className="setup-screen"><div className="setup-card"><div className="brand-mark">M</div><p className="eyebrow">MUCHERA ORIGIN</p><h1>Connect your studio</h1><p>Add the Supabase URL and publishable key to the mobile app environment before signing in.</p><code>apps/admin-mobile/.env.local</code></div></main>;
  }

  if (!sessionReady) {
    return <main className="setup-screen"><div className="loader-mark"><span /></div><p className="eyebrow">SECURE STUDIO ACCESS</p><p className="muted">Checking your session…</p></main>;
  }

  if (!isAdmin) {
    return <main className="auth-screen">
      <div className="auth-top"><div className="brand-mark">M</div><span className="eyebrow">MUCHERA ORIGIN</span></div>
      <section className="auth-card">
        <div className="secure-icon"><LockKeyhole size={21} /></div>
        <p className="eyebrow">PRIVATE ADMIN APP</p>
        <h1>Welcome back.</h1>
        <p className="muted">Sign in with your studio administrator account.</p>
        <form onSubmit={handleSignIn}>
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" required />
          {error && <p className="form-error"><XCircle size={15} />{error}</p>}
          {notice && <p className="form-notice">{notice}</p>}
          <button className="primary-button" disabled={submitting}>{submitting ? "Verifying access…" : "Sign in securely"} <ChevronRight size={17} /></button>
        </form>
        <div className="security-note"><ShieldCheck size={16} /><span>Administrator role is verified against Muchera's existing access controls.</span></div>
      </section>
      <p className="auth-footer">MUCHERA ORIGIN · STUDIO OPERATIONS</p>
    </main>;
  }

  return <main className="app-shell">
    <header className="app-header">
      <div className="brand-lockup"><div className="brand-mark small">M</div><div><strong>MUCHERA</strong><span>ORIGIN / ADMIN</span></div></div>
      <button className="icon-button" onClick={() => void refresh()} aria-label="Refresh dashboard"><RefreshCw size={18} className={refreshing ? "spin" : ""} /></button>
    </header>
    <section className="welcome">
      <div><p className="eyebrow">STUDIO CONTROL</p><h1>{screen === "overview" ? "Good to see you." : "Your projects."}</h1><p className="muted">{screen === "overview" ? "Here's what's happening across the studio." : "Keep every active project moving."}</p></div>
      <div className="live-pill"><span /> LIVE</div>
    </section>
    {error && <div className="inline-error"><XCircle size={16}/>{error}</div>}
    {screen === "overview" ? <>
      <div className="stats-grid">
        <article className="stat-card"><div className="stat-icon"><BriefcaseBusiness size={18}/></div><span>Active projects</span><strong>{stats.active}</strong><small>Across the studio</small></article>
        <article className="stat-card"><div className="stat-icon"><Activity size={18}/></div><span>Awaiting review</span><strong>{stats.review}</strong><small>Client feedback stage</small></article>
        <article className="stat-card"><div className="stat-icon"><CheckCircle2 size={18}/></div><span>Delivered</span><strong>{stats.delivered}</strong><small>Completed projects</small></article>
      </div>
      <section className="content-card">
        <div className="section-heading"><div><p className="eyebrow">RECENT ACTIVITY</p><h2>Latest projects</h2></div><button className="text-button" onClick={() => setScreen("projects")}>View all <ArrowUpRight size={15}/></button></div>
        <ProjectList projects={projects.slice(0, 5)} loading={loadingProjects}/>
      </section>
      <section className="secure-banner"><ShieldCheck size={19}/><div><strong>Protected studio workspace</strong><p>Data access is enforced by Supabase role checks and row-level security.</p></div></section>
    </> : <section className="content-card projects-card">
      <div className="section-heading"><div><p className="eyebrow">WORKROOM</p><h2>All projects</h2></div><span className="count-pill">{projects.length}</span></div>
      <ProjectList projects={projects} loading={loadingProjects}/>
    </section>}
    <nav className="bottom-nav" aria-label="Admin navigation">
      {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={screen === id ? "nav-item active" : "nav-item"} onClick={() => setScreen(id)}><Icon size={19}/><span>{label}</span></button>)}
      <button className="nav-item signout" onClick={() => void handleSignOut()}><LogOut size={19}/><span>Sign out</span></button>
    </nav>
    <footer className="app-footer"><span>MUCHERA ORIGIN</span><span>ADMIN APP · PRIVATE</span></footer>
  </main>;
}

function ProjectList({ projects, loading }: { projects: Project[]; loading: boolean }) {
  if (loading) return <div className="list-state">Loading studio projects…</div>;
  if (!projects.length) return <div className="list-state">No projects to show yet.</div>;
  return <div className="project-list">{projects.map((project) => <article className="project-row" key={project.id}>
    <div className="project-avatar"><BriefcaseBusiness size={17}/></div>
    <div className="project-main"><strong>{project.title || "Untitled project"}</strong><span>{project.contact_name || "Client"} · {formatDate(project.updated_at)}</span></div>
    <span className={"status-chip status-" + project.status}>{statusLabel(project.status)}</span>
  </article>)}</div>;
}
