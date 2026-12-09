import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CheckCircle } from "./itemParts";

describe("CheckCircle", () => {
  it("el círculo sin marcar usa el borde fg-dark", () => {
    render(<CheckCircle checked={false} label="Comprado" onToggle={() => {}} />);
    expect(screen.getByRole("button", { name: "Comprado" })).toHaveClass("border-fg-dark");
  });
});
