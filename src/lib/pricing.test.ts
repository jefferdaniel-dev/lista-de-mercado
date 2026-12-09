import { describe, expect, it } from "vitest";
import { formatCOP, itemTotal, spendSummary } from "./pricing";
import type { Item } from "./types";

const base: Item = {
  id: "a",
  name: "Papa",
  emoji: "🥔",
  bought: false,
  amount: 2,
  unit: "kg",
  note: "",
  price: null,
  priceMode: "unit",
  discount: null,
  paused: false,
  frequency: "Semanal",
  category: "Verduras",
};

describe("itemTotal", () => {
  it("sin precio devuelve null", () => {
    expect(itemTotal(base)).toBeNull();
  });

  it("unit multiplica precio por cantidad; total usa el precio", () => {
    expect(itemTotal({ ...base, price: 3000 })).toBe(6000);
    expect(itemTotal({ ...base, price: 3000, priceMode: "total" })).toBe(3000);
    expect(itemTotal({ ...base, amount: 0.5, price: 4999 })).toBe(2500);
  });

  it("resta descuento en porcentaje o en pesos, redondeado y nunca negativo", () => {
    expect(itemTotal({ ...base, price: 3000, discount: { type: "pct", value: 10 } })).toBe(5400);
    expect(itemTotal({ ...base, price: 3333, priceMode: "total", discount: { type: "pct", value: 15 } })).toBe(2833);
    expect(itemTotal({ ...base, price: 3000, discount: { type: "amount", value: 1000 } })).toBe(5000);
    expect(itemTotal({ ...base, price: 3000, discount: { type: "amount", value: 9000 } })).toBe(0);
    expect(itemTotal({ ...base, price: 3000, discount: { type: "pct", value: 100 } })).toBe(0);
  });

  it("devuelve null si el subtotal o el descuento no son finitos", () => {
    expect(itemTotal({ ...base, amount: Number.NaN, price: 3000 })).toBeNull();
    expect(itemTotal({ ...base, price: Number.POSITIVE_INFINITY })).toBeNull();
    expect(itemTotal({ ...base, price: 3000, discount: { type: "amount", value: Number.NaN } })).toBeNull();
  });
});

describe("spendSummary", () => {
  it("suma comprados y pendientes con precio y cuenta los sin precio", () => {
    const items: Item[] = [
      { ...base, id: "1", bought: true, price: 1000 },
      { ...base, id: "2", bought: true, price: null },
      { ...base, id: "3", bought: false, price: 2500, priceMode: "total" },
      { ...base, id: "4", bought: false, price: null },
    ];
    expect(spendSummary(items)).toEqual({ spent: 2000, pending: 2500, total: 4500, missingPrice: 2 });
  });

  it("lista vacía", () => {
    expect(spendSummary([])).toEqual({ spent: 0, pending: 0, total: 0, missingPrice: 0 });
  });
});

describe("formatCOP", () => {
  it("formatea en pesos colombianos sin decimales", () => {
    expect(formatCOP(4500)).toBe("$ 4.500");
    expect(formatCOP(1234567)).toBe("$ 1.234.567");
    expect(formatCOP(0)).toBe("$ 0");
    expect(formatCOP(999.6)).toBe("$ 1.000");
  });
});
