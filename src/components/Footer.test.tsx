import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { classColor, contrast, token } from "@/test-utils/contrast";
import Footer from "./Footer";

describe("Footer", () => {
  it("links the author profile", () => {
    render(<Footer />);
    const link = screen.getByRole("link", { name: "jefferdaniel-dev" });
    expect(link).toHaveAttribute("href", "https://github.com/jefferdaniel-dev");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("links the MIT license file", () => {
    render(<Footer />);
    const link = screen.getByRole("link", { name: "Licencia MIT" });
    expect(link).toHaveAttribute(
      "href",
      "https://github.com/jefferdaniel-dev/lista-de-mercado/blob/main/LICENSE",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("shows the copyright line", () => {
    render(<Footer />);
    expect(screen.getByRole("contentinfo")).toHaveTextContent("© 2026 jefferdaniel-dev · Licencia MIT");
  });

  it("the text contrasts at least 4.5:1 with the page background", () => {
    render(<Footer />);
    const page = token("bg");
    expect(contrast(classColor(screen.getByRole("contentinfo"), "text", page), page)).toBeGreaterThanOrEqual(4.5);
  });
});
