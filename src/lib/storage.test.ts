import { beforeEach, describe, expect, it, vi } from "vitest";
import seed from "@/data/seed-items.json";
import { DEFAULT_FILTERS } from "./filters";
import {
  MAX_IMPORT_BYTES,
  loadFilters,
  loadItems,
  loadView,
  parseItems,
  saveFilters,
  saveItems,
  saveView,
} from "./storage";
import type { Item } from "./types";

const valid: Item = {
  id: "x",
  name: "Leche",
  emoji: "🥛",
  bought: false,
  quantity: "2 L",
  frequency: "Semanal",
  category: "Nevera",
};

beforeEach(() => localStorage.clear());

describe("items", () => {
  const KEY = "lista-mercado:items";
  const PREFIX = "lista-mercado:items-backup:";
  const backups = () =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .sort()
      .map((k) => localStorage.getItem(k));

  it("sin datos guardados devuelve []", () => {
    expect(loadItems()).toEqual({ items: [], canSave: true });
  });

  it("parseItems(seed) es válido y devuelve []", () => {
    expect(parseItems(seed)).toEqual([]);
  });

  it("guarda con versión y recarga devuelve los mismos items", () => {
    saveItems([valid]);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ version: 1, items: [valid] });
    expect(loadItems()).toEqual({ items: [valid], canSave: true });
    expect(backups()).toEqual([]);
  });

  it("una lista vacía guardada no se reemplaza por el seed", () => {
    saveItems([]);
    expect(loadItems().items).toEqual([]);
  });

  it("JSON corrupto devuelve [] y respalda el texto crudo", () => {
    localStorage.setItem(KEY, "{no es json");
    expect(loadItems()).toEqual({ items: [], canSave: true });
    expect(backups()).toEqual(["{no es json"]);
  });

  it("un item inválido se descarta, se conservan los demás y se respalda", () => {
    const raw = JSON.stringify({
      version: 1,
      items: [valid, { ...valid, id: "y", category: "Otra" }, { ...valid, id: "z" }],
    });
    localStorage.setItem(KEY, raw);
    expect(loadItems().items.map((i) => i.id)).toEqual(["x", "z"]);
    expect(backups()).toEqual([raw]);
  });

  it("forma inesperada sin items rescatables devuelve [] y respalda", () => {
    localStorage.setItem(KEY, JSON.stringify({ a: 1 }));
    expect(loadItems().items).toEqual([]);
    expect(backups()).toEqual(['{"a":1}']);
  });

  it("version no reconocida rescata y respalda, nunca devuelve el seed", () => {
    const raw = JSON.stringify({ version: 2, items: [valid] });
    localStorage.setItem(KEY, raw);
    expect(loadItems().items).toEqual([valid]);
    expect(backups()).toEqual([raw]);
  });

  it("dos incidentes distintos conservan ambos textos", () => {
    localStorage.setItem(KEY, "uno");
    loadItems();
    localStorage.setItem(KEY, "dos");
    loadItems();
    expect(backups()).toEqual(["uno", "dos"]);
  });

  it("el mismo texto no duplica el backup", () => {
    localStorage.setItem(KEY, "uno");
    loadItems();
    loadItems();
    expect(backups()).toEqual(["uno"]);
  });

  it("conserva solo los 5 backups más recientes", () => {
    for (let i = 1; i <= 7; i++) {
      localStorage.setItem(KEY, `texto ${i}`);
      loadItems();
    }
    expect(backups()).toEqual(["texto 3", "texto 4", "texto 5", "texto 6", "texto 7"]);
  });

  it("si el backup falla, canSave es false y no se escribe nada", () => {
    localStorage.setItem(KEY, "###");
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(loadItems()).toEqual({ items: [], canSave: false });
    spy.mockRestore();
    expect(localStorage.getItem(KEY)).toBe("###");
  });

  it("descarta ids duplicados y respalda", () => {
    const raw = JSON.stringify({ version: 1, items: [valid, { ...valid, name: "Otra" }] });
    localStorage.setItem(KEY, raw);
    expect(loadItems().items).toEqual([valid]);
    expect(backups()).toEqual([raw]);
  });
});

describe("parseItems estricto", () => {
  it("construye objetos nuevos solo con los campos del modelo", () => {
    const [item] = parseItems([{ ...valid, extra: "x" }])!;
    expect(Object.keys(item).sort()).toEqual(
      ["bought", "category", "emoji", "frequency", "id", "name", "quantity"],
    );
  });

  it("ignora __proto__ del JSON sin contaminar", () => {
    const data = JSON.parse(
      '[{"id":"x","name":"a","emoji":"e","bought":false,"quantity":"1","frequency":"Semanal","category":"Frutas","__proto__":{"x":1}}]',
    );
    const [item] = parseItems(data)!;
    expect(Object.getPrototypeOf(item)).toBe(Object.prototype);
    expect(Object.keys(item)).not.toContain("__proto__");
    expect(({} as Record<string, unknown>).x).toBeUndefined();
  });

  it("rechaza id vacío o duplicado", () => {
    expect(parseItems([{ ...valid, id: "" }])).toBeNull();
    expect(parseItems([valid, { ...valid }])).toBeNull();
  });

  it("aplica topes de longitud y cantidad", () => {
    expect(parseItems([{ ...valid, name: "a".repeat(201) }])).toBeNull();
    expect(parseItems([{ ...valid, quantity: "a".repeat(201) }])).toBeNull();
    expect(parseItems([{ ...valid, emoji: "a".repeat(17) }])).toBeNull();
    expect(parseItems([{ ...valid, name: "a".repeat(200), emoji: "a".repeat(16) }])).not.toBeNull();
    const many = Array.from({ length: 2001 }, (_, i) => ({ ...valid, id: String(i) }));
    expect(parseItems(many)).toBeNull();
    expect(parseItems(many.slice(0, 2000))).toHaveLength(2000);
  });

  it("exporta el tope de bytes de importación", () => {
    expect(MAX_IMPORT_BYTES).toBe(1_000_000);
  });
});

describe("filtros", () => {
  it("default sin datos", () => {
    expect(loadFilters()).toEqual(DEFAULT_FILTERS);
  });

  it("guarda y recupera", () => {
    const f = { search: "pol", hideBought: true, category: "Carnes", frequency: "" } as const;
    saveFilters(f);
    expect(loadFilters()).toEqual(f);
  });

  it("corrupto o inválido devuelve default", () => {
    localStorage.setItem("lista-mercado:filters", "###");
    expect(loadFilters()).toEqual(DEFAULT_FILTERS);
    localStorage.setItem(
      "lista-mercado:filters",
      JSON.stringify({ search: "", hideBought: false, category: "Otra", frequency: "" }),
    );
    expect(loadFilters()).toEqual(DEFAULT_FILTERS);
  });
});

describe("filtros: forma", () => {
  it("construye un objeto nuevo con los 4 campos y rechaza búsquedas largas", () => {
    localStorage.setItem(
      "lista-mercado:filters",
      JSON.stringify({ ...DEFAULT_FILTERS, extra: 1 }),
    );
    expect(Object.keys(loadFilters()).sort()).toEqual(
      ["category", "frequency", "hideBought", "search"],
    );
    saveFilters({ ...DEFAULT_FILTERS, search: "a".repeat(101) });
    expect(loadFilters()).toEqual(DEFAULT_FILTERS);
  });
});

describe("vista", () => {
  it("default table, guarda y recupera", () => {
    expect(loadView()).toBe("table");
    saveView("cards");
    expect(loadView()).toBe("cards");
  });

  it("valor inválido devuelve table", () => {
    localStorage.setItem("lista-mercado:view", JSON.stringify("grid"));
    expect(loadView()).toBe("table");
    localStorage.setItem("lista-mercado:view", "{{");
    expect(loadView()).toBe("table");
  });
});

describe("parseItems", () => {
  it("devuelve los items si todos son válidos", () => {
    expect(parseItems([valid])).toEqual([valid]);
  });

  it("devuelve null si no es arreglo o algún item es inválido", () => {
    expect(parseItems({})).toBeNull();
    expect(parseItems("x")).toBeNull();
    expect(parseItems([valid, { ...valid, frequency: "Nunca" }])).toBeNull();
  });
});
