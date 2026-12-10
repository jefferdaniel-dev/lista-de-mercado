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
  it("el borde contrasta al menos 3:1 con el fondo de la página", () => {
    const card = renderCards();
    const page = token("bg");
    const fill = classColor(card, "bg", page);
    expect(contrast(classColor(card, "border", fill), page)).toBeGreaterThanOrEqual(3);
  });

  it("el borde contrasta al menos 3:1 con el relleno de la tarjeta", () => {
    const card = renderCards();
    const fill = classColor(card, "bg", token("bg"));
    expect(contrast(classColor(card, "border", fill), fill)).toBeGreaterThanOrEqual(3);
  });

  it("van en una columna: la variante solo se muestra por debajo de 640 px", () => {
    renderCards();
    expect(screen.getByRole("list").className).not.toMatch(/sm:grid-cols/);
  });
});
