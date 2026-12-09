import { describe, expect, it } from "vitest";
import { DEFAULT_FILTERS, filterItems } from "./filters";
import type { Item } from "./types";

const items: Item[] = [
  { id: "brocoli", name: "Brócoli", emoji: "🥦", bought: false, amount: 1, unit: "und", note: "", price: null, priceMode: "unit", discount: null, paused: false, frequency: "Semanal", category: "Verduras" },
  { id: "manzanas", name: "Manzanas", emoji: "🍎", bought: true, amount: 6, unit: "und", note: "", price: null, priceMode: "unit", discount: null, paused: false, frequency: "Semanal", category: "Frutas" },
  { id: "pollo", name: "Pollo", emoji: "🍗", bought: false, amount: 2, unit: "kg", note: "", price: null, priceMode: "unit", discount: null, paused: false, frequency: "Quincenal", category: "Carnes" },
  { id: "pera", name: "Pera", emoji: "🍐", bought: false, amount: 4, unit: "und", note: "", price: null, priceMode: "unit", discount: null, paused: false, frequency: "Quincenal", category: "Frutas" },
];

describe("filterItems", () => {
  it("con los filtros por defecto devuelve todo", () => {
    expect(filterItems(items, DEFAULT_FILTERS)).toEqual(items);
  });

  it("busca sin distinguir mayúsculas ni tildes", () => {
    const result = filterItems(items, { ...DEFAULT_FILTERS, search: "brocoli" });
    expect(result.map((i) => i.name)).toEqual(["Brócoli"]);
    expect(filterItems(items, { ...DEFAULT_FILTERS, search: "MANZ" })).toHaveLength(1);
  });

  it("oculta comprados", () => {
    const result = filterItems(items, { ...DEFAULT_FILTERS, hideBought: true });
    expect(result.map((i) => i.id)).toEqual(["brocoli", "pollo", "pera"]);
  });

  it("filtra por categoría y por frecuencia", () => {
    expect(filterItems(items, { ...DEFAULT_FILTERS, category: "Frutas" })).toHaveLength(2);
    expect(filterItems(items, { ...DEFAULT_FILTERS, frequency: ["Quincenal"] })).toHaveLength(2);
  });

  it("muestra los productos de cualquiera de las frecuencias elegidas", () => {
    const result = filterItems(items, { ...DEFAULT_FILTERS, frequency: ["Semanal", "Quincenal"] });
    expect(result).toHaveLength(4);
    expect(filterItems(items, { ...DEFAULT_FILTERS, frequency: ["Ocasional"] })).toHaveLength(0);
  });

  it("sin frecuencias elegidas muestra todos", () => {
    expect(filterItems(items, { ...DEFAULT_FILTERS, frequency: [] })).toHaveLength(4);
  });

  it("'Ocultar comprados' no oculta un pausado", () => {
    const paused: Item = { ...items[1], id: "pausada", paused: true };
    const result = filterItems([...items, paused], { ...DEFAULT_FILTERS, hideBought: true });
    expect(result.map((i) => i.id)).toEqual(["brocoli", "pollo", "pera", "pausada"]);
  });

  it("búsqueda, categoría y frecuencia sí filtran un pausado", () => {
    const paused: Item = { ...items[0], id: "pausado", paused: true };
    expect(filterItems([paused], { ...DEFAULT_FILTERS, search: "zzz" })).toEqual([]);
    expect(filterItems([paused], { ...DEFAULT_FILTERS, category: "Frutas" })).toEqual([]);
    expect(filterItems([paused], { ...DEFAULT_FILTERS, frequency: ["Quincenal"] })).toEqual([]);
  });

  it("combina todos los filtros", () => {
    const result = filterItems(items, {
      search: "pe",
      hideBought: true,
      category: "Frutas",
      frequency: ["Quincenal"],
    });
    expect(result.map((i) => i.id)).toEqual(["pera"]);
  });
});
