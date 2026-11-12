import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Reveal } from "./Reveal";
import { SectionLabel } from "./SectionLabel";

export function PageStub({ label, title, text }: { label: string; title: string; text: string }) {
  return (
    <section className="container-x section-y min-h-[70vh]">
      <Reveal>
        <SectionLabel>{label}</SectionLabel>
        <h1 className="text-display mt-8 max-w-5xl">{title}</h1>
        <p className="mt-8 max-w-xl text-lg text-muted-foreground">{text}</p>
        <Button asChild variant="brand" size="xl" className="mt-10">
          <Link to="/contact">Start a Project</Link>
        </Button>
      </Reveal>
    </section>
  );
}
