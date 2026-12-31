import { PRIVATE_LINK_REFRESH_MS, PRIVATE_LINK_TTL_SECONDS } from "@/lib/private-links";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Download, FileImage, FileText, FolderOpen, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { deliveryFiles } from "@/lib/projects";

type VaultFile = { key: string; projectId: string; projectTitle: string; path: string; name: string; kind: "delivery" | "artwork"; date: string; status?: string };
const db = supabase as unknown as { from: (table: string) => any };
const fileGroup = (name: string) => {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["ai","fig","psd","svg","eps"].includes(ext)) return "Editable source";
  if (["pdf","tif","tiff"].includes(ext)) return "Print-ready";
  if (["mp4","mov","webm","wav","mp3","m4a"].includes(ext)) return "Raw / clean master";
  return "Social-ready";
};
const fileBadge = (name: string) => name.split(".").pop()?.toUpperCase().slice(0,5) || "FILE";


export function ProjectFileVault() {
  const [urls, setUrls] = useState<Record<string,string>>({});
  const attemptedUrls = useRef(new Set<string>());
  const [filter, setFilter] = useState<"all" | "delivery" | "artwork">("all");
  const filesQuery = useQuery({
    queryKey: ["client-file-vault"],
    queryFn: async (): Promise<{ files: VaultFile[]; artworkUnavailable: boolean }> => {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user) throw new Error("Please sign in again.");
      const { data: projectRows, error } = await db.from("client_projects").select("id,title,status,delivery_files,updated_at").eq("user_id", userData.user.id).order("updated_at", { ascending: false }).limit(100);
      if (error) throw error;
      const projectIds = (projectRows ?? []).map((project: any) => project.id as string);
      const files: VaultFile[] = [];
      for (const project of projectRows ?? []) {
        if (project.status === "delivered") { for (const file of deliveryFiles(project.delivery_files)) files.push({ key: `delivery-${file.path}`, projectId: project.id, projectTitle: project.title, path: file.path, name: file.name, kind: "delivery", date: project.updated_at }); }
      }
      if (!projectIds.length) return { files, artworkUnavailable: false };
      const artworkResult = await db.from("project_artwork_reviews").select("id,project_id,version,file_path,file_name,status,created_at").in("project_id", projectIds).order("created_at", { ascending: false });
      if (artworkResult.error) return { files, artworkUnavailable: true };
      const titles = new Map<string, string>((projectRows ?? []).map((project: any) => [String(project.id), String(project.title)] as [string, string]));
      for (const item of artworkResult.data ?? []) files.push({ key: `artwork-${item.id}`, projectId: item.project_id, projectTitle: titles.get(String(item.project_id)) ?? "Project", path: item.file_path, name: `Version ${item.version} · ${item.file_name}`, kind: "artwork", date: item.created_at, status: item.status });
      return { files: files.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()), artworkUnavailable: false };
    },
  });
  const allFiles = filesQuery.data?.files ?? [];
  useEffect(() => {
    let active = true;
    const missing = allFiles.filter(file => !urls[file.key] && !attemptedUrls.current.has(file.key));
    missing.forEach(file => attemptedUrls.current.add(file.key));
    if (!missing.length) return;
    void Promise.all(missing.map(async file => {
      const { data } = await supabase.storage.from("project-deliveries").createSignedUrl(file.path, PRIVATE_LINK_TTL_SECONDS);
      return data?.signedUrl ? [file.key, data.signedUrl] as const : null;
    })).then(results => {
      if (active) setUrls(current => ({ ...current, ...Object.fromEntries(results.filter((item): item is readonly [string,string] => !!item)) }));
    });
    return () => { active = false; };
  }, [allFiles, urls]);
  useEffect(() => {
    const timer = window.setInterval(() => { attemptedUrls.current.clear(); setUrls({}); }, PRIVATE_LINK_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);
  const shown = allFiles.filter(file => filter === "all" || file.kind === filter);
  const allDownloadsReady = shown.length > 0 && shown.every(file => Boolean(urls[file.key]));
  return <section>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="font-display text-3xl sm:text-4xl">My files</h1><p className="mt-2 text-sm text-muted-foreground">Proof history and final files released after approval and verified payment.</p></div><div className="flex gap-2"><Button variant="outline" size="sm" disabled={!allDownloadsReady} onClick={() => { shown.forEach(file => { const url = urls[file.key]; if (!url) return; const link = document.createElement("a"); link.href = url; link.download = file.name; link.rel = "noopener"; document.body.appendChild(link); link.click(); link.remove(); }); }}><Download className="mr-2 h-4 w-4" />Download all</Button><Button variant="outline" size="sm" onClick={() => { void filesQuery.refetch(); }}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button></div></div>
    <div className="mt-5 grid grid-cols-3 gap-3">{[{label:"All files",value:allFiles.length},{label:"Final files",value:allFiles.filter(file => file.kind === "delivery").length},{label:"Artwork versions",value:allFiles.filter(file => file.kind === "artwork").length}].map(item => <div key={item.label} className="rounded-2xl border border-line bg-card p-4"><p className="font-display text-2xl">{item.value}</p><p className="mt-1 text-xs text-muted-foreground">{item.label}</p></div>)}</div>
    <div className="mt-5 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter files">{([{id:"all",label:"All files"},{id:"delivery",label:"Completed files"},{id:"artwork",label:"Artwork"}] as const).map(item => <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)} className={`min-h-10 shrink-0 rounded-full border px-4 text-xs font-semibold ${filter === item.id ? "border-foreground bg-foreground text-background" : "border-line bg-card text-muted-foreground"}`}>{item.label}</button>)}</div>
    {filesQuery.isLoading && <p className="mt-6 text-sm text-muted-foreground">Gathering your files…</p>}
    {filesQuery.isError && <p role="alert" className="mt-6 rounded-xl border border-destructive/30 p-4 text-sm text-destructive">Your files could not be loaded. Please refresh and try again.</p>}
    {filesQuery.data?.artworkUnavailable && <p className="mt-4 rounded-xl bg-muted p-3 text-xs text-muted-foreground">Artwork approval history will appear here once the artwork approvals database update has been applied.</p>}
    {!filesQuery.isLoading && !filesQuery.isError && shown.length === 0 && <div className="mt-6 rounded-2xl border border-dashed p-10 text-center"><FolderOpen className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 font-semibold">No files in this view yet</p><p className="mt-1 text-sm text-muted-foreground">Artwork proofs appear as they are shared. Final delivery files unlock only after the final proof is approved and all required payments are verified.</p></div>}
    <div className="mt-4 grid gap-3 sm:grid-cols-2">{shown.map(file => <article key={file.key} className="rounded-2xl border border-line bg-card p-4"><div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted">{file.kind === "artwork" ? <FileImage className="h-5 w-5" /> : <FileText className="h-5 w-5" />}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="rounded-md border border-line bg-muted px-2 py-1 text-[10px] font-bold">{fileBadge(file.name)}</span><span className="text-[10px] text-muted-foreground">{fileGroup(file.name)}</span></div><p className="mt-2 break-words text-sm font-semibold">{file.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{file.projectTitle}</p><p className="mt-1 text-[11px] capitalize text-muted-foreground">{file.kind === "delivery" ? "Final delivery" : `Artwork · ${(file.status ?? "pending").replace(/_/g," ")}`} · {new Date(file.date).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi",dateStyle:"medium"})}</p></div></div><div className="mt-4 flex items-center justify-between gap-2"><Link to="/projects/$project" params={{project:file.projectId}} className="text-xs font-semibold text-primary hover:underline">Open project</Link>{urls[file.key] ? <a href={urls[file.key]} download={file.name} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line px-3 text-xs font-semibold"><Download className="h-3.5 w-3.5" />Download</a> : <span className="text-xs text-muted-foreground">Preparing secure link…</span>}</div></article>)}</div>
  </section>;
}
