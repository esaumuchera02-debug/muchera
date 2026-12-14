import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import type { ReactNode } from "react";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

const defaultsScript = readFileSync(resolve(__dirname, "../lib/consent-defaults.js"), "utf8");

async function renderApp() {
  vi.resetModules(); // fresh region cache per visit
  const { CookieConsentProvider, CookieSettingsLink } = await import("@/components/site/CookieConsent");
  render(
    <CookieConsentProvider>
      <footer><CookieSettingsLink /></footer>
    </CookieConsentProvider>,
  );
  return { footer: screen.getByRole("contentinfo") };
}

beforeEach(() => {
  localStorage.clear();
  delete (window as { consentAskEverywhere?: boolean }).consentAskEverywhere;
  // Location lookup says the visitor is in Kenya, a country outside the default consent list.
  vi.stubGlobal("fetch", vi.fn(async () => new Response(`h=${location.hostname}\nloc=KE\n`)));
  new Function(defaultsScript).call(window);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("cookie banner", () => {
  it("asks every visitor, wherever they are", async () => {
    expect((window as { consentAskEverywhere?: boolean }).consentAskEverywhere).toBe(true);
    expect(readFileSync(resolve(__dirname, "../components/site/SiteFooter.tsx"), "utf8")).toContain("<CookieSettingsLink");
    await renderApp();
    expect(await screen.findByRole("button", { name: "Accept optional" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reject optional" })).toBeInTheDocument();
  });

  it("saves Accept optional and stays closed on the next visit", async () => {
    await renderApp();
    fireEvent.click(await screen.findByRole("button", { name: "Accept optional" }));
    expect(JSON.parse(localStorage.getItem("cookie_consent_analytics")!).choice).toBe("granted");
    expect(screen.queryByRole("complementary", { name: "Privacy choices" })).not.toBeInTheDocument();
    cleanup();
    await renderApp();
    await Promise.resolve();
    expect(screen.queryByRole("button", { name: "Accept optional" })).not.toBeInTheDocument();
  });

  it("saves Reject optional", async () => {
    await renderApp();
    fireEvent.click(await screen.findByRole("button", { name: "Reject optional" }));
    expect(JSON.parse(localStorage.getItem("cookie_consent_analytics")!).choice).toBe("denied");
    expect(screen.queryByRole("complementary", { name: "Privacy choices" })).not.toBeInTheDocument();
  });

  it("records rejection when a visitor closes the first-visit banner", async () => {
    await renderApp();
    fireEvent.click(await screen.findByRole("button", { name: "Reject optional and close" }));
    expect(JSON.parse(localStorage.getItem("cookie_consent_analytics")!).choice).toBe("denied");
    expect(screen.queryByRole("button", { name: "Accept optional" })).not.toBeInTheDocument();
  });

  it("reopens settings from the footer showing the saved choice", async () => {
    await renderApp();
    fireEvent.click(await screen.findByRole("button", { name: "Accept optional" }));
    const { footer } = { footer: screen.getByRole("contentinfo") };
    fireEvent.click(footer.querySelector("button")!);
    expect(screen.getByRole("heading", { name: "Cookie settings" })).toBeInTheDocument();
    const toggle = screen.getByRole("switch", { name: "Optional analytics" });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole("button", { name: "Save preferences" }));
    expect(JSON.parse(localStorage.getItem("cookie_consent_analytics")!).choice).toBe("denied");
  });
});
