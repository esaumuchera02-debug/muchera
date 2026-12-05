const offerings = [
  "Brand identity",
  "Graphic design",
  "Business printing",
  "Bulk photocopying",
  "Video editing",
  "Social content",
  "Creative direction",
];

function OfferingSet({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div className="product-marquee__set" aria-hidden={duplicate || undefined}>
      {offerings.map((offering) => (
        <span className="product-marquee__item" key={offering}>
          <span className="product-marquee__dot" aria-hidden="true" />
          {offering}
        </span>
      ))}
    </div>
  );
}

/** A calm, continuously moving index of the studio's core capabilities. */
export function ProductMarquee() {
  return (
    <section className="product-marquee" aria-label="Explore our creative services">
      <style>{`
        @keyframes muchera-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .product-marquee__track {
          display: flex;
          width: max-content;
          animation: muchera-marquee 34s linear infinite;
        }
        .product-marquee:hover .product-marquee__track,
        .product-marquee:focus-within .product-marquee__track {
          animation-play-state: paused;
        }
        .product-marquee__set {
          display: flex;
          flex: none;
          align-items: center;
          gap: .75rem;
          padding-right: .75rem;
        }
        .product-marquee__item {
          display: inline-flex;
          align-items: center;
          gap: .65rem;
          white-space: nowrap;
          border: 1px solid hsl(var(--border));
          border-radius: 9999px;
          padding: .8rem 1.15rem;
          color: hsl(var(--foreground));
          background: hsl(var(--background));
          font-size: .875rem;
          font-weight: 500;
          letter-spacing: -.01em;
        }
        .product-marquee__dot {
          width: .38rem;
          height: .38rem;
          flex: none;
          border-radius: 9999px;
          background: currentColor;
          opacity: .45;
        }
        @media (prefers-reduced-motion: reduce) {
          .product-marquee__track { animation: none; }
          .product-marquee__set[aria-hidden="true"] { display: none; }
        }
      `}</style>
      <div className="container-x border-y border-line py-5 sm:py-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="text-eyebrow text-muted-foreground">What we bring to the table</p>
          <span className="hidden text-xs text-muted-foreground sm:block">Design · Print · Motion</span>
        </div>
        <div className="overflow-hidden">
          <div className="product-marquee__track">
            <OfferingSet />
            <OfferingSet duplicate />
          </div>
        </div>
      </div>
    </section>
  );
}
