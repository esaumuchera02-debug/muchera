import { createFileRoute, Link } from "@tanstack/react-router";
import { projectsQuery } from "@/lib/projects";
import { ProjectSubmission } from "@/components/site/ProjectSubmission";
import { ProjectsList } from "@/components/site/ProjectsList";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/seo";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated/projects/")({
  staticData: { sitemap: false },
  head: () => ({ ...pageHead("/projects", "My Projects & Briefs | MUCHERA ORIGIN", "Submit a private creative project brief, follow studio updates and receive your delivery."), meta: [...pageHead("/projects", "My Projects & Briefs | MUCHERA ORIGIN", "Submit a private creative project brief, follow studio updates and receive your delivery.").meta, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery()),
  component: () => <section className="container-x py-10 sm:py-16"><p className="text-eyebrow text-muted-foreground">MUCHERA ORIGIN / Client space</p><div className="mt-5 flex flex-wrap items-center justify-between gap-4"><h1 className="font-display text-4xl sm:text-5xl">My projects</h1><Button variant="brand-outline" size="pill" onClick={() => void supabase.auth.signOut()}>Sign out</Button></div><ProjectsList /><ProjectSubmission /><Button asChild variant="brand-outline" size="pill" className="mt-6"><Link to="/contact" hash="project-brief">Draft a brief with AI</Link></Button></section>,
  errorComponent: () => <section className="container-x py-16"><h1 className="font-display text-3xl">Projects could not be loaded.</h1><Button asChild variant="brand" className="mt-6"><Link to="/auth">Sign in again</Link></Button></section>,
});