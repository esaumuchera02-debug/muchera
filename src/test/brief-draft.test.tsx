import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { serviceCatalog } from "@/lib/service-catalog";

vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: ReactNode }) => <a>{children}</a> }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => vi.fn() }));
vi.mock("@/lib/enquiries.functions", () => ({ submitEnquiry: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getUser: () => Promise.resolve({ data: { user: null } }) } } }));
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

const service = serviceCatalog.find(item => item.slug === "logo-design")!;
const description = () => screen.getByLabelText("Project description *") as HTMLTextAreaElement;

describe("unsent brief draft", () => {
  afterEach(() => { cleanup(); window.localStorage.clear(); });
  it("stores nothing for an untouched form", () => {
    render(<EnquiryForm service={service} />);
    expect(window.localStorage.length).toBe(0);
  });
  it("restores the brief after a reload without keeping contact details", () => {
    const first = render(<EnquiryForm service={service} />);
    fireEvent.change(screen.getByLabelText("Your name *"), { target: { value: "Test Person" } });
    fireEvent.change(description(), { target: { value: "A logo for a bakery" } });
    fireEvent.click(screen.getByRole("radio", { name: /A coordinated set/ }));
    fireEvent.click(screen.getByRole("radio", { name: /Escrow.com/, hidden: true }));
    first.unmount();
    expect(window.localStorage.getItem("muchera-brief-draft:logo-design")).not.toContain("Test Person");
    render(<EnquiryForm service={service} />);
    expect(description().value).toBe("A logo for a bakery");
    expect(screen.getByRole("radio", { name: /A coordinated set/ }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: /Escrow.com/, hidden: true }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText(/We restored your unsent brief/)).toBeTruthy();
  });
  it("drops a draft older than 7 days", () => {
    window.localStorage.setItem("muchera-brief-draft:logo-design", JSON.stringify({ savedAt: 0, choices: {}, fields: { description: "old" }, checks: {} }));
    render(<EnquiryForm service={service} />);
    expect(description().value).toBe("");
  });
});
