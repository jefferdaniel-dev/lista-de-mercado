import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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
});
