import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { bulkCalculatorRates as r, servicePrices } from "@/lib/service-prices";
import { contact } from "@/lib/site";
import { BulkCalculator } from "@/components/site/BulkCalculator";

const kes = (n: number) => `KES ${n.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;

export const Route = createFileRoute("/photocopy-prices")({
  staticData: { sitemap: true },
  head: () =>
    pageHead(
      "/photocopy-prices",
      "Photocopy Price per Page in Nairobi | MUCHERA ORIGIN",
      "How much is photocopy per page in Ngara, Nairobi? Black & white and colour rates for small jobs and bulk copying, with paper, binding and turnaround conditions.",
      "article",
    ),
  component: PhotocopyPrices,
});

function PhotocopyPrices() {
  const single = servicePrices["photocopying"]?.options ?? [];
  const wa = `${contact.whatsapp}?text=${encodeURIComponent("Hi Muchera, I'd like a photocopy quote.")}`;

  return (
    <section className="container-x section-y">
      <div className="max-w-3xl">
        <p className="text-eyebrow text-muted-foreground">Ngara, Nairobi</p>
        <h1 className="mt-6 font-display text-4xl sm:text-5xl">How much is photocopy per page?</h1>
        <p className="mt-6 leading-relaxed text-muted-foreground">
          At MUCHERA ORIGIN, small photocopy jobs cost{" "}
          {single.map((o) => `${kes(o.amount)} per ${o.unit} (${o.label.toLowerCase()})`).join(" and ")}. Bulk jobs of{" "}
          {r.minimumPages}+ printed pages drop to as little as {kes(r.blackWhite.double)} per page.
        </p>
        <div className="mt-10 space-y-10 text-muted-foreground [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-foreground [&_table]:mt-4 [&_table]:w-full [&_td]:border-t [&_td]:border-border [&_td]:py-2 [&_th]:py-2 [&_th]:text-left [&_th]:text-foreground">
          <section>
            <h2>Everyday photocopying</h2>
            <table>
              <thead>
                <tr>
                  <th>Copy type</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {single.map((o) => (
                  <tr key={o.label}>
                    <td>{o.label}</td>
                    <td>
                      {kes(o.amount)} per {o.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section>
            <h2>Bulk photocopying ({r.minimumPages}+ printed pages)</h2>
            <p>Printed pages are counted as pages × copies, and the price is per printed page, not per sheet.</p>
            <table>
              <thead>
                <tr>
                  <th>Option</th>
                  <th>Single-sided</th>
                  <th>Double-sided</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Black & white</td>
                  <td>{kes(r.blackWhite.single)}</td>
                  <td>{kes(r.blackWhite.double)}</td>
                </tr>
                <tr>
                  <td>Colour</td>
                  <td>{kes(r.colour.single)}</td>
                  <td>{kes(r.colour.double)}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-4">
              Example: 300 pages of black & white, single-sided = 300 × {kes(r.blackWhite.single)} ={" "}
              {kes(300 * r.blackWhite.single)}. Minimum bulk charge is {kes(r.minimum)}.
            </p>
          </section>
          <section>
            <h2>Paper and binding extras (bulk)</h2>
            <ul className="mt-4 list-disc space-y-1 pl-5">
              {Object.values(r.papers).map((p) => (
                <li key={p.name}>
                  {p.name}:{" "}
                  {p.extra[0] === 0
                    ? "no extra charge"
                    : `+${kes(p.extra[0])} single / +${kes(p.extra[1])} double per page`}
                </li>
              ))}
              {Object.values(r.bindings)
                .filter((b) => b.fee > 0)
                .map((b) => (
                  <li key={b.name}>
                    {b.name}: {kes(b.fee)} per copy{b.maxSheets ? ` (up to ${b.maxSheets} sheets)` : ""}
                  </li>
                ))}
            </ul>
          </section>
          <section>
            <h2>Turnaround and conditions</h2>
            <p>
              Standard turnaround (3 days) is free. Rush (24 hours) adds 30% (minimum KES 300, Nairobi only) and Express
              (2 days) adds 15% (minimum KES 150). Delivery fees and anything not listed here are confirmed on WhatsApp,
              and the final price is confirmed before printing.
            </p>
          </section>
          <section>
            <h2>Get your copies done</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to="/services/printing/$service"
                params={{ service: "bulk-photocopying" }}
                className="underline underline-offset-4 text-foreground"
              >
                Bulk photocopy calculator
              </Link>
              <Link
                to="/services/printing/$service"
                params={{ service: "photocopying" }}
                className="underline underline-offset-4 text-foreground"
              >
                Photocopying service
              </Link>
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 text-foreground"
              >
                Ask on WhatsApp
              </a>
            </div>
          </section>
        </div>
        <div className="mt-12 rounded-2xl border border-line bg-paper p-5 text-foreground sm:p-8">
          <BulkCalculator service="Bulk photocopying" />
        </div>
      </div>
    </section>
  );

  return <section className="container-x section-y"><div className="max-w-3xl">
    <p className="text-eyebrow text-muted-foreground">Ngara, Nairobi</p>
    <h1 className="mt-6 font-display text-4xl sm:text-5xl">How much is photocopy per page?</h1>
    <p className="mt-6 leading-relaxed text-muted-foreground">At MUCHERA ORIGIN, small photocopy jobs cost {single.map(o => `${kes(o.amount)} per ${o.unit} (${o.label.toLowerCase()})`).join(" and ")}. Bulk jobs of {r.minimumPages}+ printed pages drop to as little as {kes(r.blackWhite.double)} per page.</p>
    <div className="mt-10 space-y-10 text-muted-foreground [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-foreground [&_table]:mt-4 [&_table]:w-full [&_td]:border-t [&_td]:border-border [&_td]:py-2 [&_th]:py-2 [&_th]:text-left [&_th]:text-foreground">
      <section><h2>Everyday photocopying</h2><table><thead><tr><th>Copy type</th><th>Price</th></tr></thead><tbody>{single.map(o => <tr key={o.label}><td>{o.label}</td><td>{kes(o.amount)} per {o.unit}</td></tr>)}</tbody></table></section>
      <section><h2>Bulk photocopying ({r.minimumPages}+ printed pages)</h2><p>Printed pages are counted as pages × copies, and the price is per printed page, not per sheet.</p>
        <table><thead><tr><th>Option</th><th>Single-sided</th><th>Double-sided</th></tr></thead><tbody>
          <tr><td>Black & white</td><td>{kes(r.blackWhite.single)}</td><td>{kes(r.blackWhite.double)}</td></tr>
          <tr><td>Colour</td><td>{kes(r.colour.single)}</td><td>{kes(r.colour.double)}</td></tr>
        </tbody></table>
        <p className="mt-4">Example: 300 pages of black & white, single-sided = 300 × {kes(r.blackWhite.single)} = {kes(300 * r.blackWhite.single)}. Minimum bulk charge is {kes(r.minimum)}.</p></section>
      <section><h2>Paper and binding extras (bulk)</h2><ul className="mt-4 list-disc space-y-1 pl-5">
        {Object.values(r.papers).map(p => <li key={p.name}>{p.name}: {p.extra[0] === 0 ? "no extra charge" : `+${kes(p.extra[0])} single / +${kes(p.extra[1])} double per page`}</li>)}
        {Object.values(r.bindings).filter(b => b.fee > 0).map(b => <li key={b.name}>{b.name}: {kes(b.fee)} per copy{b.maxSheets ? ` (up to ${b.maxSheets} sheets)` : ""}</li>)}
      </ul></section>
      <section><h2>Turnaround and conditions</h2><p>Standard turnaround (3 days) is free. Rush (24 hours) adds 30% (minimum KES 300, Nairobi only) and Express (2 days) adds 15% (minimum KES 150). Delivery fees and anything not listed here are confirmed on WhatsApp, and the final price is confirmed before printing.</p></section>
      <section><h2>Get your copies done</h2><div className="mt-4 flex flex-wrap gap-3">
        <Link to="/services/printing/$service" params={{ service: "bulk-photocopying" }} className="underline underline-offset-4 text-foreground">Bulk photocopy calculator</Link>
        <Link to="/services/printing/$service" params={{ service: "photocopying" }} className="underline underline-offset-4 text-foreground">Photocopying service</Link>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 text-foreground">Ask on WhatsApp</a>
      </div></section>
    </div>
    <div className="mt-12 rounded-2xl border border-line bg-paper p-5 text-foreground sm:p-8"><BulkCalculator service="Bulk photocopying" /></div>
  </div></section>;

}
