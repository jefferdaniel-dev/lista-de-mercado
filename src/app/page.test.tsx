import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page from "@/app/page";

describe("Page", () => {
  it("shows the main heading", () => {
    render(<Page />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Lista del mercado" }),
    ).toBeInTheDocument();
  });
});
