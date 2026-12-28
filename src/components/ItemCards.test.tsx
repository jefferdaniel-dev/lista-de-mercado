import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { classColor, contrast, token } from "@/test-utils/contrast";
import type { Item } from "@/lib/types";
import ItemCards from "./ItemCards";

const papa: Item = {
  id: "p",
  name: "Papa",
  emoji: "🥔",
  bought: false,
  amount: 2,
  unit: "kg",
  note: "",
  price: 3000,
  priceMode: "unit",
  discount: null,
  paused: false,
  frequency: "Semanal",
  category: "Verduras",
};

const renderCards = () => {
  render(<ItemCards items={[papa]} variant="cards" onToggle={() => {}} onOpen={() => {}} />);
  return screen.getByRole("listitem");
};

describe("tarjetas", () => {
  // El círculo del emoji es el botón de comprado: su borde tiene que verse (WCAG 1.4.11).
  const toggle = () => {
    renderCards();
    return screen.getByRole("button", { name: "Comprado: Papa" });
  };

  it("el borde del botón de comprado contrasta al menos 3:1 con el fondo de la fila", () => {
    const button = toggle();
    const row = classColor(button.closest("li")!, "bg", token("bg"));
    expect(contrast(classColor(button, "border", row), row)).toBeGreaterThanOrEqual(3);
  });

  it("el borde del botón de comprado contrasta al menos 3:1 con su propio relleno", () => {
    const button = toggle();
    const row = classColor(button.closest("li")!, "bg", token("bg"));
    const fill = classColor(button, "bg", row);
    expect(contrast(classColor(button, "border", row), fill)).toBeGreaterThanOrEqual(3);
  });

  it("van en una columna: la variante solo se muestra por debajo de 640 px", () => {
    renderCards();
    expect(screen.getByRole("list").className).not.toMatch(/sm:grid-cols/);
  });
});
