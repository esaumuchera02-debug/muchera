<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Browser builds explicitly embed only the managed public Cloud URL and publishable key, and reject missing settings before publishing. Why: a missing connection must fail the build rather than crash visitors' pages.
- Branded server PDFs paginate body content above the fixed footer and repeat document/table headers on continuation pages. Why: long scopes, receipt items and notes must retain totals without clipping.
- Project descriptions are processed by a sign-in-required server function through AI Gateway; validated catalogue recommendations and briefs are not persisted. Why: paid AI calls cannot be abused anonymously, and no enquiries are created.
- Share image pointers live in share-images and are 1200×630 crops of the corresponding visible photos; leaf heads resolve them against the official origin. Why: every service and project has crawler-readable imagery without changing its presentation.
- Shared site chrome (SiteHeader/SiteFooter) is mounted in `src/routes/__root.tsx`; site components live in `src/components/site/`. Why: one shell for every page across the phased build.
- Site-wide content (services list, nav links, contact info) lives in `src/lib/site.ts`. Why: nav, footer and pages stay in sync.
- Department content lives in `src/lib/departments.ts`; service records live in `src/lib/service-catalog.ts`. Services and department parents render Outlet with index leaves, and department-scoped dynamic service leaves use one ServicePage. Why: every service is shareable without duplicating pages or hiding children.
- Enquiries use one discriminated Zod schema on browser and public insert-only server function, with server-only private storage writes and no visitor read policies. Why: adaptable quote forms preserve customer privacy and never simulate delivery.
- Catalogue categories are derived in `src/lib/catalog-groups.ts` from the shared service records; ServicesCatalog provides filters and links to existing detail pages. Why: catalogue browsing and individual quotation pages cannot drift apart.
- Published service rates live in `src/lib/service-prices.ts` and are rendered by ServicePriceList on catalogue and detail pages. Why: prices and finishing supplements stay consistent across ordering paths.
- Reference printing pages use PrintServicePage with data-driven print-configs and pure print-order estimates; localStorage stores only unsent cart specifications, while uploaded enquiries retain the existing private submission flow. Why: service options, estimates and WhatsApp orders stay consistent without changing enquiry security.
- Bulk pages share BulkCalculator; selected document specifications flow through bulk-order into the existing turnaround/delivery controls and WhatsApp message. Why: one quotation includes the calculator estimate and fulfilment without duplicating order options.
- Design and motion details share CreativeServicePage using the printing page's photo-and-options layout and the existing EnquiryForm. Why: consistent service presentation preserves department-specific validation and private submissions.
- Portfolio records live in src/lib/portfolio.ts with explicit placeholder provenance; /work is an Outlet layout with index and dynamic project leaves. Why: homepage previews, filters and shareable case studies stay consistent and can later use admin-managed records without fabricated client claims.
- Admin lives under the managed `_authenticated` gate at /admin and reads enquiries with the browser client under admin-only RLS (`has_role`); the owner role is granted by a database trigger on confirmed signup of the owner email. Why: no privileged server code is needed and visitors still cannot read enquiries.
- Sitemap is router-derived: every route sets staticData.sitemap; dynamic service/work leaves are added from local collections in src/routes/sitemap[.]xml.ts. Why: sitemap stays in sync with pages.
- Public leaf metadata and structured data use `src/lib/seo.ts`; `src/lib/service-editorial.ts` supplies search topics and on-page answers for existing services. Why: official URLs, search descriptions, and visitor-facing content stay aligned without duplicating pages.
- Local business search data stays in the shared SEO helper; printing leaves retain their existing URLs and use confirmed contact information without guessed coordinates or hours. Why: local search signals stay truthful and do not create duplicate doorway pages.
- Service-specific photo pointers live in `src/lib/service-images.ts` and merge with reference photos before populating service records. Why: catalogue cards and detail pages use the same relevant photo without department-wide repetition.
- PrintCartProvider in the root shell owns the unsent print basket, header counter and shared dialog; print-cart validates storage and derives checkout messages. Why: cart contents remain consistent across page navigation without storing files or submitted enquiries.
- ServiceBrowse shares department navigation and search controls; service-search filters shared records. Why: catalogue and department browsing use one matching rule and existing shareable detail links.
- PaymentMethods and the FAQ read payment-methods without processing transactions. Why: accepted-method labels stay consistent without inventing checkout credentials or instructions.

- CookieConsentProvider owns the single privacy panel; consent.ts is the unchanged shared purpose-based module and consent-defaults.js runs first in root head scripts. Why: saved preferences and tracking signals remain consistent across pages and tabs.
- BannerPrintPage uses the shared print-order/cart flow and bannerTerms for its product layout; unknown rush fees produce quote-only totals. Why: banner-specific fulfilment does not inherit unrelated printing surcharges.
- Catalogue turnaround labels derive from service-turnaround using existing print configs and terms; homepage shortcuts resolve catalogue records and the brief CTA links to the existing Contact assistant. Why: discovery never invents service promises or duplicates the AI flow.
- Client projects use authenticated project pages, owner/admin RLS, authenticated write functions and private delivery storage; schema validation lives in project-schemas independently of browser queries. Why: briefs remain private, studio updates are authorized, and server code never imports browser session clients.
- New-project emails use the fixed studio recipient after authenticated submission saves, deduplicate by project ID and link to the private project; email failure never rolls back the brief. Why: owner notifications cannot be redirected by clients or lose submitted work.
