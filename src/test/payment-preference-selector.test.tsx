import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PaymentPreferenceSelector } from "@/components/site/PaymentPreferenceSelector";

describe("PaymentPreferenceSelector", () => {
  it("renders each supported payment route with an icon-led accessible choice", () => {
    render(<PaymentPreferenceSelector value="direct" onValueChange={() => undefined} />);
    expect(screen.getByText("How would you like to pay?")).toBeTruthy();
    for (const label of ["50/50 direct", "100% upfront", "Escrow.com", "Upwork", "Fiverr", "Discuss after quote"]) {
      expect(screen.getByRole("radio", { name: new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\screen.getByLabelText(label)")) })).toBeTruthy();
    }
    expect(screen.getByText(/Upwork and Fiverr apply only when you choose to commission through those platforms/)).toBeTruthy();
  });

  it("forwards a selected payment preference", () => {
    let selected = "";
    render(<PaymentPreferenceSelector value="direct" onValueChange={value => { selected = value; }} />);
    fireEvent.click(screen.getByRole("radio", { name: /Escrow.com/ }));
    expect(selected).toBe("escrow");
  });
});
