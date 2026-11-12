export function SectionLabel({ index, children, dark }: { index?: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <div className={`text-eyebrow flex items-center gap-3 ${dark ? "text-silver" : "text-muted-foreground"}`}>
      {index && <span className={dark ? "text-paper" : "text-ink"}>{index}</span>}
      <span className={`h-px w-8 ${dark ? "bg-paper/30" : "bg-ink/20"}`} />
      <span>{children}</span>
    </div>
  );
}
