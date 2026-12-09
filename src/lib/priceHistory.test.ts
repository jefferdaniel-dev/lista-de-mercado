import { describe, expect, it } from "vitest";
import { priceHistory } from "./priceHistory";
import type { Purchase, PurchaseItem } from "./types";

const line = (over: Partial<PurchaseItem> = {}): PurchaseItem => ({
  id: "p",
  name: "Papa",
  emoji: "🥔",
  category: "Verduras",
  amount: 2,
  unit: "kg",
  price: null,
  priceMode: "total",
  discount: null,
  total: 6000,
  ...over,
});

let seq = 0;
const buy = (date: string, over: Partial<PurchaseItem> = {}): Purchase => ({
  id: `c${seq++}`,
  date,
  items: [line(over)],
  spent: 0,
});

// total / amount (2 kg) = precio por kg
const perKg = (date: string, kg: number) => buy(date, { total: kg * 2 });

describe("priceHistory", () => {
  it("devuelve null sin compras", () => {
    expect(priceHistory([], "p", "kg", null)).toBeNull();
  });

  it("devuelve null si el producto no aparece por id", () => {
    expect(priceHistory([buy("2026-01-01", { id: "otro" })], "p", "kg", null)).toBeNull();
  });

  it("ignora registros con otra unidad", () => {
    expect(priceHistory([buy("2026-01-01", { unit: "und" })], "p", "kg", null)).toBeNull();
  });

  it("ignora registros sin precio", () => {
    expect(priceHistory([buy("2026-01-01", { total: null })], "p", "kg", null)).toBeNull();
  });

  it("cuenta un registro con total 0", () => {
    const h = priceHistory([buy("2026-01-01", { total: 0 })], "p", "kg", null);
    expect(h?.entries).toEqual([{ date: "2026-01-01", unitPrice: 0 }]);
  });

  it("con un registro da solo la última compra", () => {
    const h = priceHistory([perKg("2026-01-01", 3000)], "p", "kg", null);
    expect(h?.entries).toEqual([{ date: "2026-01-01", unitPrice: 3000 }]);
    expect(h?.stats).toBeNull();
    expect(h?.trend).toBeNull();
  });

  it("usa el precio unitario efectivo (total / cantidad)", () => {
    const h = priceHistory([buy("2026-01-01", { amount: 4, total: 10000 })], "p", "kg", null);
    expect(h?.entries[0].unitPrice).toBe(2500);
  });

  it("con dos registros da mínimo, máximo y promedio con fechas", () => {
    const h = priceHistory([perKg("2026-01-01", 4000), perKg("2026-02-01", 2000)], "p", "kg", null);
    expect(h?.stats).toEqual({
      min: { date: "2026-02-01", unitPrice: 2000 },
      max: { date: "2026-01-01", unitPrice: 4000 },
      average: 3000,
    });
    expect(h?.trend).toBeNull();
  });

  it("ordena por fecha, más reciente primero, y limita a 5", () => {
    const purchases = [1, 2, 3, 4, 5, 6, 7].map((m) => perKg(`2026-0${m}-01`, 1000 * m)).reverse();
    const h = priceHistory(purchases, "p", "kg", null);
    expect(h?.recent.map((e) => e.date)).toEqual([
      "2026-07-01",
      "2026-06-01",
      "2026-05-01",
      "2026-04-01",
      "2026-03-01",
    ]);
    expect(h?.entries).toHaveLength(7);
  });

  it("dos compras el mismo día cuentan por separado, la guardada después primero", () => {
    const h = priceHistory([perKg("2026-01-01", 1000), perKg("2026-01-01", 3000)], "p", "kg", null);
    expect(h?.recent.map((e) => e.unitPrice)).toEqual([3000, 1000]);
    expect(h?.stats?.average).toBe(2000);
  });

  it("compara con el promedio: más caro", () => {
    const h = priceHistory([perKg("2026-01-01", 1000), perKg("2026-02-01", 3000)], "p", "kg", 2500);
    expect(h?.comparison).toEqual({ kind: "pricier", percent: 25 });
  });

  it("compara con el promedio: más barato", () => {
    const h = priceHistory([perKg("2026-01-01", 1000), perKg("2026-02-01", 3000)], "p", "kg", 1000);
    expect(h?.comparison).toEqual({ kind: "cheaper", percent: 50 });
  });

  it("compara con el promedio: igual dentro de ±1 %", () => {
    const h = priceHistory([perKg("2026-01-01", 1000), perKg("2026-02-01", 3000)], "p", "kg", 2010);
    expect(h?.comparison).toEqual({ kind: "same", percent: 0 });
  });

  it("no compara sin precio actual", () => {
    const h = priceHistory([perKg("2026-01-01", 1000), perKg("2026-02-01", 3000)], "p", "kg", null);
    expect(h?.comparison).toBeNull();
  });

  it("no compara con un solo registro", () => {
    expect(priceHistory([perKg("2026-01-01", 1000)], "p", "kg", 2000)?.comparison).toBeNull();
  });

  const trendOf = (prices: number[]) =>
    priceHistory(
      prices.map((p, i) => perKg(`2026-0${i + 1}-01`, p)),
      "p",
      "kg",
      null,
    )?.trend;

  it("tendencia sube con 3 registros", () => {
    expect(trendOf([1000, 1100, 1500])).toBe("up");
  });

  it("tendencia baja con 3 registros", () => {
    expect(trendOf([1500, 1100, 1000])).toBe("down");
  });

  it("tendencia estable dentro de ±5 %", () => {
    expect(trendOf([1000, 5000, 1050])).toBe("flat");
  });

  it("5 % exacto cuenta como estable", () => {
    expect(trendOf([1000, 1050])).toBeNull();
    expect(trendOf([1000, 1000, 1050])).toBe("flat");
  });

  it("usa la mediana de cada mitad con 4 registros", () => {
    // antigua: mediana(1000, 9000) = 5000; reciente: mediana(2000, 2100) = 2050 → baja
    expect(trendOf([1000, 9000, 2000, 2100])).toBe("down");
  });
});
