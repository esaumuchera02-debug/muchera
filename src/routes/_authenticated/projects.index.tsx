import { createFileRoute, Link } from "@tanstack/react-router";
import { projectsQuery } from "@/lib/projects";
import { ProjectSubmission } from "@/components/site/ProjectSubmission";
import { ProjectsList } from "@/components/site/ProjectsList";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, FolderOpen, LogOut, Plus, Sparkles } from "lucide-react";

export const Route = createFileRoute("/_authenticated/projects/")({
  staticData: { sitemap: false },
  head: () => ({ ...pageHead("/projects", "My Projects & Briefs | MUCHERA ORIGIN", "Submit a private creative project brief, follow studio updates and receive your delivery."), meta: [...pageHead("/projects", "My Projects & Briefs | MUCHERA ORIGIN", "Submit a private creative project brief, follow studio updates and receive your delivery.").meta, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery()),
  component: () => <ClientWorkspace />,
  errorComponent: () => <section className="container-x py-16"><div className="mx-auto max-w-lg rounded-3xl border border-line bg-card p-8 text-center"><h1 className="font-display text-3xl">Projects could not be loaded.</h1><p className="mt-3 text-sm text-muted-foreground">Please sign in again to reopen your workspace.</p><Button asChild variant="brand" className="mt-6"><Link to="/auth">Sign in again</Link></Button></div></section>,
});

function ClientWorkspace() {
  return <main className="container-x py-6 sm:py-10">
    <header className="overflow-hidden rounded-[2rem] border border-line bg-card">
      <div className="relative p-5 sm:p-8 lg:p-10">
        <div className="absolute right-0 top-0 h-48 w-48 translate-x-1/3 -translate-y-1/3 rounded-full bg-paper-2 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">MUCHERA ORIGIN / CLIENT SPACE</p><div className="mt-4 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-foreground text-background"><Sparkles className="h-5 w-5" /></span><div><p className="text-sm text-muted-foreground">Your creative workspace</p><h1 className="font-display text-3xl sm:text-4xl">Welcome back.</h1></div></div><p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">Keep track of your projects, share a new brief and get your final files — all in one place.</p></div>
          <div className="flex flex-wrap gap-2"><Button asChild variant="brand" size="pill"><a href="#submit-brief"><Plus className="h-4 w-4" />Start a project</a></Button><Button variant="outline" size="pill" onClick={() => void supabase.auth.signOut()}><LogOut className="h-4 w-4" />Sign out</Button></div>
        </div>
      </div>
      <nav aria-label="Client workspace sections" className="flex gap-2 overflow-x-auto border-t border-line px-4 py-3 sm:px-8"><a href="#my-projects" className="flex shrink-0 items-center gap-2 rounded-full bg-paper-2 px-4 py-2 text-xs font-semibold"><FolderOpen className="h-4 w-4" />My projects</a><a href="#submit-brief" className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-paper-2 hover:text-foreground"><Plus className="h-4 w-4" />New project</a><Link to="/contact" hash="project-brief" className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-paper-2 hover:text-foreground">Need help? <ArrowRight className="h-3.5 w-3.5" /></Link></nav>
    </header>

    <section id="my-projects" className="scroll-mt-28 pt-9 sm:pt-12">
      <div className="mb-5"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">YOUR WORK</p><h2 className="mt-2 font-display text-2xl sm:text-3xl">Projects &amp; updates</h2><p className="mt-1 text-sm text-muted-foreground">Open any project to see its progress, messages and delivered files.</p></div>
      <ProjectsList />
    </section>

    <section id="submit-brief" className="mt-10 scroll-mt-28 overflow-hidden rounded-[2rem] border border-line bg-card">
      <div className="border-b border-line bg-paper-2/50 p-5 sm:p-8"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">LET'S MAKE SOMETHING</p><h2 className="mt-2 font-display text-2xl sm:text-3xl">Start a new project</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Tell us what you have in mind. Your brief is private, and we'll confirm the scope, price and timeline with you before work begins.</p></div>
      <div className="p-5 sm:p-8"><ProjectSubmission /><div className="mt-6 flex flex-col gap-3 rounded-2xl bg-paper-2/60 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold">Need help shaping your idea?</p><p className="mt-1 text-xs text-muted-foreground">Use the guided brief assistant or talk directly to the studio.</p></div><Button asChild variant="outline" size="pill"><Link to="/contact" hash="project-brief">Draft a brief with AI <ArrowRight className="h-4 w-4" /></Link></Button></div></div>
    </section>
    <p className="py-8 text-center text-xs text-muted-foreground">Your workspace is private to you and the MUCHERA ORIGIN studio.</p>
  </main>;
}
