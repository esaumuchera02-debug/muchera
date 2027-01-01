import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { CookieSettingsLink } from "@/components/site/CookieConsent";
import { contact } from "@/lib/site";

export const Route = createFileRoute("/cookies")({
  staticData: { sitemap: true },
  head: () => pageHead("/cookies", "Cookie Policy & Preferences | MUCHERA ORIGIN", "Learn how Muchera Origin uses browser storage, optional analytics and privacy signals, and how to change your preferences."),
  component: CookiesPage,
});

function CookiesPage() {
  return <section className="container-x section-y"><div className="max-w-3xl">
    <p className="text-eyebrow text-muted-foreground">MUCHERA ORIGIN / PRIVACY</p>
    <h1 className="mt-6 font-display text-4xl sm:text-5xl">Cookie policy</h1>
    <p className="mt-5 text-sm text-muted-foreground">Last updated: 14 December 2026</p>
    <div className="mt-10 space-y-9 text-muted-foreground [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-foreground [&_p]:mt-3 [&_p]:leading-relaxed">
      <section><h2>What we mean by cookies</h2><p>Cookies are small files stored by a website in your browser. Similar technologies include local storage and session storage. This website uses browser storage for essential functions and stores your cookie/privacy choices so they can be respected on later visits.</p></section>
      <section><h2>Essential storage</h2><p>Essential storage supports functions you request, such as remembering cookie preferences, keeping an unsent print basket available while you browse, saving an unsent project brief on your device for up to 7 days, and maintaining a secure signed-in session. These functions are not used to create advertising profiles. If you clear browser storage, some website features may need to be set up again.</p></section>
      <section><h2>Optional analytics</h2><p>Optional analytics measures interactions such as clicks to help us understand how visitors use the website. It is controlled by the consent panel. Analytics is off until you accept it in the consent flow; rejecting it does not prevent you from browsing, requesting a quote or placing an order. The website also has aggregate, cookie-free operational measurement; see the Privacy Policy for the current description of service telemetry.</p></section>
      <section><h2>Your choices</h2><p>You can accept, reject or customise optional analytics using the consent panel shown on the site. You can reopen your choice at any time using <CookieSettingsLink />. Where your browser sends Global Privacy Control, optional tracking remains off.</p></section>
      <section><h2>Third-party services</h2><p>Some pages link to external services or load resources from providers such as Google Fonts. When your browser connects to those services, they may receive technical request information under their own policies. External links may set their own cookies after you leave our website; our preferences do not control those external sites.</p></section>
      <section><h2>Contact</h2><p>For questions about this policy, contact {contact.email} or review our <a className="underline underline-offset-4" href="/privacy">Privacy Policy</a>.</p></section>
    </div>
  </div></section>;
}
