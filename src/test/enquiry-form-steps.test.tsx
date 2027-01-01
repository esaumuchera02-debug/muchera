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

const hidden = (text: string) => screen.getByText(text).closest("[hidden]") !== null;

describe("EnquiryForm steps", () => {
  afterEach(cleanup);
  for (const department of ["design", "motion"] as const) {
    it(`shows the ${department} payment preference and timing on step 2 only`, () => {
      const service = serviceCatalog.find(item => item.department === department && item.slug !== "website-design-development")!;
      render(<EnquiryForm service={service} />);
      const step = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));
      for (const [name, visible] of [[/Scope & details/, false], [/Style, timing & files/, true], [/Review & submit/, false]] as const) {
        step(name);
        for (const text of ["How would you like to pay?", "Turnaround expectation"]) expect(hidden(text)).toBe(!visible);
      }
    });
  }
});

describe("EnquiryForm Continue", () => {
  afterEach(cleanup);
  it("keeps step 1 fields on step 1 and checks them before moving on", () => {
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
    const service = serviceCatalog.find(item => item.slug === "logo-design")!;
    render(<EnquiryForm service={service} />);
    const next = () => fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
    next();
    expect(hidden("Project description *")).toBe(false);
    expect(screen.getByText("This field is required.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Project description *"), { target: { value: "A logo for a bakery" } });
    next();
    expect(hidden("Project description *")).toBe(true);
    expect(hidden("How would you like to pay?")).toBe(false);
    next();
    expect(hidden("How would you like to pay?")).toBe(false);
    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
  });
});
