import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_FILTERS } from "./filters";
import {
  MAX_IMPORT_BYTES,
  backupItems,
  itemsToJson,
  loadFilters,
  loadItems,
  loadView,
  parseItems,
  saveFilters,
  saveItems,
  saveView,
  toItem,
} from "./storage";
import type { Filters, Item } from "./types";

const valid: Item = {
  id: "x",
  name: "Leche",
  emoji: "🥛",
  bought: false,
  amount: 2,
  unit: "L",
  note: "",
  price: null,
  priceMode: "unit",
  discount: null,
  paused: false,
  frequency: "Semanal",
  category: "Lácteos y huevos",
};

const v1 = {
  id: "x",
  name: "Leche",
  emoji: "🥛",
  bought: true,
  quantity: "2 bolsas = 1.5 Kg",
  frequency: "Semanal",
  category: "Lácteos y huevos",
};

const migrated: Item = {
  id: "x",
  name: "Leche",
  emoji: "🥛",
  bought: true,
  amount: 1.5,
  unit: "kg",
  note: "2 bolsas",
  price: null,
  priceMode: "unit",
  discount: null,
  paused: false,
  frequency: "Semanal",
  category: "Lácteos y huevos",
};

const KEY = "lista-mercado:items";
const CATEGORIES = ["Carnes y pescado", "Otros"];
const PREFIX = "lista-mercado:items-backup:";
const backupKeys = () =>
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .sort();
const backups = () => backupKeys().map((k) => localStorage.getItem(k));

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("items", () => {
  it("sin datos guardados devuelve []", () => {
    expect(loadItems()).toEqual({ items: [], canSave: true });
  });

  it("guarda con versión 5, devuelve true y recarga devuelve los mismos items", () => {
    const withPrice: Item = { ...valid, price: 4500, discount: { type: "pct", value: 10 } };
    expect(saveItems([withPrice])).toBe(true);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ version: 5, items: [withPrice] });
    expect(loadItems()).toEqual({ items: [withPrice], canSave: true });
    expect(backups()).toEqual([]);
  });

  it("saveItems devuelve false si no se pudo escribir", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(saveItems([valid])).toBe(false);
    spy.mockRestore();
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
      version: 2,
      items: [valid, { ...valid, id: "y", category: "" }, { ...valid, id: "z" }],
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
    const raw = JSON.stringify({ version: 6, items: [valid] });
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

  it("claves de backup sin fecha ISO válida se ignoran al ordenar y podar", () => {
    localStorage.setItem(PREFIX + "zzz", "basura");
    localStorage.setItem(PREFIX + "9999-99-99T99:99:99.999Z", "otra");
    for (let i = 1; i <= 6; i++) {
      localStorage.setItem(KEY, `texto ${i}`);
      expect(loadItems().canSave).toBe(true);
    }
    const isoKeys = backupKeys().filter((k) => /^\d{4}-\d{2}-\d{2}T/.test(k.slice(PREFIX.length)) && !k.includes("9999-99"));
    expect(isoKeys.map((k) => localStorage.getItem(k))).toEqual([
      "texto 2",
      "texto 3",
      "texto 4",
      "texto 5",
      "texto 6",
    ]);
    expect(localStorage.getItem(PREFIX + "zzz")).toBe("basura");
    expect(localStorage.getItem(PREFIX + "9999-99-99T99:99:99.999Z")).toBe("otra");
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
    const raw = JSON.stringify({ version: 2, items: [valid, { ...valid, name: "Otra" }] });
    localStorage.setItem(KEY, raw);
    expect(loadItems().items).toEqual([valid]);
    expect(backups()).toEqual([raw]);
  });
});

describe("migración v2 → v3", () => {
  const { paused: _paused, ...v2Item } = valid;
  void _paused;

  it("agrega paused: false a cada item, sin perder datos, y respalda el v2 crudo", () => {
    const withPrice = { ...v2Item, id: "y", price: 4500, bought: true, discount: { type: "pct", value: 10 } };
    const raw = JSON.stringify({ version: 2, items: [v2Item, withPrice] });
    localStorage.setItem(KEY, raw);
    expect(loadItems()).toEqual({
      items: [valid, { ...withPrice, paused: false }],
      canSave: true,
    });
    expect(backups()).toEqual([raw]);
    expect(localStorage.getItem(KEY)).toBe(raw);
  });

  it("guardar tras migrar deja v5 y el v2 original sigue en el backup", () => {
    const raw = JSON.stringify({ version: 2, items: [v2Item] });
    localStorage.setItem(KEY, raw);
    saveItems(loadItems().items);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ version: 5, items: [valid] });
    expect(backups()).toEqual([raw]);
  });

  it("si no se puede respaldar el v2, migra pero canSave es false", () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 2, items: [v2Item] }));
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(loadItems()).toEqual({ items: [valid], canSave: false });
  });

  it("v1 llega a v3 con paused: false", () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, items: [v1] }));
    expect(loadItems().items).toEqual([{ ...migrated, paused: false }]);
  });

  it("un v3 con paused: true se conserva sin respaldo", () => {
    const paused = { ...valid, paused: true };
    saveItems([paused]);
    expect(loadItems()).toEqual({ items: [paused], canSave: true });
    expect(backups()).toEqual([]);
  });

  it("un v3 con paused: true y bought: true carga desmarcado y sin perder otros campos", () => {
    const both = { ...valid, paused: true, bought: true, note: "sin sal", price: 1500 };
    localStorage.setItem(KEY, JSON.stringify({ version: 3, items: [both] }));
    expect(loadItems()).toEqual({ items: [{ ...both, bought: false }], canSave: true });
  });

  it("paused que no es booleano invalida el item", () => {
    expect(toItem({ ...valid, paused: "si" })).toBeNull();
  });

  it("parseItems acepta v2 sin paused y v3 con paused", () => {
    expect(parseItems({ version: 2, items: [v2Item] })).toEqual([valid]);
    expect(parseItems([v2Item])).toEqual([valid]);
    expect(parseItems({ version: 3, items: [{ ...valid, paused: true }] })).toEqual([{ ...valid, paused: true }]);
  });
});

describe("migración v1 → v2", () => {
  it("convierte cada item con parseQuantity, sin precio, y respalda el v1 crudo", () => {
    const raw = JSON.stringify({
      version: 1,
      items: [v1, { ...v1, id: "y", bought: false, quantity: "al gusto" }],
    });
    localStorage.setItem(KEY, raw);
    expect(loadItems()).toEqual({
      items: [
        migrated,
        { ...migrated, id: "y", bought: false, amount: 1, unit: "und", note: "al gusto" },
      ],
      canSave: true,
    });
    expect(backups()).toEqual([raw]);
    expect(localStorage.getItem(KEY)).toBe(raw);
  });

  it("guardar tras migrar deja v5 y el original sigue en el backup", () => {
    const raw = JSON.stringify({ version: 1, items: [v1] });
    localStorage.setItem(KEY, raw);
    const { items } = loadItems();
    saveItems(items);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ version: 5, items: [migrated] });
    expect(backups()).toEqual([raw]);
    expect(loadItems()).toEqual({ items: [migrated], canSave: true });
  });

  it("si no se puede respaldar el v1, migra pero canSave es false", () => {
    const raw = JSON.stringify({ version: 1, items: [v1] });
    localStorage.setItem(KEY, raw);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(loadItems()).toEqual({ items: [migrated], canSave: false });
    spy.mockRestore();
    expect(localStorage.getItem(KEY)).toBe(raw);
  });

  it("v1 con un item inválido conserva y migra los válidos", () => {
    const raw = JSON.stringify({ version: 1, items: [v1, { ...v1, id: "y", category: "" }] });
    localStorage.setItem(KEY, raw);
    expect(loadItems().items).toEqual([migrated]);
    expect(backups()).toEqual([raw]);
  });
});

describe("parseItems estricto", () => {
  it("acepta v2 como arreglo o como { version: 2, items }", () => {
    expect(parseItems([valid])).toEqual([valid]);
    expect(parseItems({ version: 2, items: [valid] })).toEqual([valid]);
  });

  it("acepta v1 como arreglo o como { version: 1, items } y lo migra", () => {
    expect(parseItems([v1])).toEqual([migrated]);
    expect(parseItems({ version: 1, items: [v1] })).toEqual([migrated]);
  });

  it("en un arreglo plano, un objeto con amount nunca se interpreta como v1", () => {
    expect(parseItems([{ ...v1, amount: 0 }])).toBeNull();
    expect(parseItems([{ ...v1, amount: "2" }])).toBeNull();
  });

  it("toItem valida un item suelto con los mismos límites", () => {
    expect(toItem(valid)).toEqual(valid);
    expect(toItem({ ...valid, amount: 0 })).toBeNull();
    expect(toItem({ ...valid, price: 1.5 })).toBeNull();
  });

  it("no mezcla versiones en un objeto versionado", () => {
    expect(parseItems({ version: 1, items: [valid] })).toBeNull();
    expect(parseItems({ version: 2, items: [v1] })).toBeNull();
    expect(parseItems({ version: 6, items: [valid] })).toBeNull();
  });

  it("construye objetos nuevos solo con los campos del modelo", () => {
    const [item] = parseItems([{ ...valid, extra: "x", discount: { type: "pct", value: 5, x: 1 } }])!;
    expect(Object.keys(item).sort()).toEqual([
      "amount",
      "bought",
      "category",
      "discount",
      "emoji",
      "frequency",
      "id",
      "name",
      "note",
      "paused",
      "price",
      "priceMode",
      "unit",
    ]);
    expect(item.discount).toEqual({ type: "pct", value: 5 });
  });

  it("ignora __proto__ del JSON sin contaminar", () => {
    const data = JSON.parse(
      '[{"id":"x","name":"a","emoji":"e","bought":false,"amount":1,"unit":"und","note":"","price":null,"priceMode":"unit","discount":null,"frequency":"Semanal","category":"Frutas","__proto__":{"x":1}}]',
    );
    const [item] = parseItems(data)!;
    expect(Object.getPrototypeOf(item)).toBe(Object.prototype);
    expect(Object.keys(item)).not.toContain("__proto__");
    expect(({} as Record<string, unknown>).x).toBeUndefined();
  });

  it("rechaza id vacío, duplicado o de más de 200 caracteres", () => {
    expect(parseItems([{ ...valid, id: "" }])).toBeNull();
    expect(parseItems([valid, { ...valid }])).toBeNull();
    expect(parseItems([{ ...valid, id: "a".repeat(201) }])).toBeNull();
    expect(parseItems([{ ...v1, id: "a".repeat(201) }])).toBeNull();
    expect(parseItems([{ ...valid, id: "a".repeat(200) }])).not.toBeNull();
  });

  it("aplica topes de longitud y cantidad", () => {
    expect(parseItems([{ ...valid, name: "a".repeat(201) }])).toBeNull();
    expect(parseItems([{ ...valid, note: "a".repeat(201) }])).toBeNull();
    expect(parseItems([{ ...v1, quantity: "a".repeat(201) }])).toBeNull();
    expect(parseItems([{ ...valid, emoji: "a".repeat(17) }])).toBeNull();
    expect(
      parseItems([{ ...valid, name: "a".repeat(200), emoji: "a".repeat(16), note: "a".repeat(200) }]),
    ).not.toBeNull();
    const many = Array.from({ length: 2001 }, (_, i) => ({ ...valid, id: String(i) }));
    expect(parseItems(many)).toBeNull();
    expect(parseItems(many.slice(0, 2000))).toHaveLength(2000);
  });

  it("aplica topes de amount, unit, price, priceMode y discount", () => {
    const bad: Partial<Record<keyof Item, unknown>>[] = [
      { amount: 0 },
      { amount: -1 },
      { amount: 100001 },
      { amount: Number.NaN },
      { amount: "2" },
      { unit: "kilo" },
      { price: -1 },
      { price: 100000001 },
      { price: 10.5 },
      { price: "100" },
      { priceMode: "otro" },
      { discount: { type: "pct", value: 101 } },
      { discount: { type: "pct", value: -1 } },
      { discount: { type: "amount", value: 100000001 } },
      { discount: { type: "otro", value: 1 } },
      { discount: { type: "pct" } },
      { discount: "10%" },
    ];
    for (const patch of bad) {
      expect(parseItems([{ ...valid, ...patch }]), JSON.stringify(patch)).toBeNull();
    }
    const good: Partial<Item>[] = [
      { amount: 100000 },
      { amount: 0.25 },
      { price: 0 },
      { price: 100000000 },
      { priceMode: "total" },
      { discount: { type: "pct", value: 100 } },
      { discount: { type: "pct", value: 0 } },
      { discount: { type: "amount", value: 100000000 } },
    ];
    for (const patch of good) {
      expect(parseItems([{ ...valid, ...patch }]), JSON.stringify(patch)).toEqual([{ ...valid, ...patch }]);
    }
  });

  it("devuelve null si no es arreglo o algún item es inválido", () => {
    expect(parseItems({})).toBeNull();
    expect(parseItems("x")).toBeNull();
    expect(parseItems([valid, { ...valid, id: "y", frequency: "Nunca" }])).toBeNull();
  });

  it("exporta el tope de bytes de importación", () => {
    expect(MAX_IMPORT_BYTES).toBe(5_000_000);
  });
});

describe("filtros", () => {
  it("default sin datos", () => {
    expect(loadFilters(CATEGORIES)).toEqual(DEFAULT_FILTERS);
  });

  it("guarda y recupera", () => {
    const f: Filters = { search: "pol", hideBought: true, category: "Carnes y pescado", frequency: ["Semanal", "Ocasional"] };
    saveFilters(f);
    expect(loadFilters(CATEGORIES)).toEqual(f);
  });

  it("corrupto o inválido devuelve default", () => {
    localStorage.setItem("lista-mercado:filters", "###");
    expect(loadFilters(CATEGORIES)).toEqual(DEFAULT_FILTERS);
    localStorage.setItem(
      "lista-mercado:filters",
      JSON.stringify({ search: "", hideBought: false, category: "Otra", frequency: [] }),
    );
    expect(loadFilters(CATEGORIES)).toEqual(DEFAULT_FILTERS);
  });

  it.each([
    ["texto vacío", "", []],
    ["una frecuencia en texto", "Semanal", ["Semanal"]],
    ["un arreglo con duplicados e inválidos", ["Quincenal", "Nunca", "Quincenal", 3], ["Quincenal"]],
    ["un valor desconocido", "Nunca", []],
    ["un número", 7, []],
  ])("convierte frequency guardada como %s", (_name, stored, expected) => {
    localStorage.setItem(
      "lista-mercado:filters",
      JSON.stringify({ search: "", hideBought: false, category: "", frequency: stored }),
    );
    expect(loadFilters(CATEGORIES).frequency).toEqual(expected);
  });

  it("construye un objeto nuevo con los 4 campos y rechaza búsquedas largas", () => {
    localStorage.setItem(
      "lista-mercado:filters",
      JSON.stringify({ ...DEFAULT_FILTERS, extra: 1 }),
    );
    expect(Object.keys(loadFilters(CATEGORIES)).sort()).toEqual(
      ["category", "frequency", "hideBought", "search"],
    );
    saveFilters({ ...DEFAULT_FILTERS, search: "a".repeat(101) });
    expect(loadFilters(CATEGORIES)).toEqual(DEFAULT_FILTERS);
  });
});

describe("vista", () => {
  const stored = (value: unknown) => localStorage.setItem("lista-mercado:view", JSON.stringify(value));

  it("sin nada guardado devuelve shop", () => {
    expect(loadView()).toBe("shop");
  });

  it("guarda y recupera organize y shop", () => {
    saveView("organize");
    expect(loadView()).toBe("organize");
    saveView("shop");
    expect(loadView()).toBe("shop");
  });

  it.each(["list", "table", "cards"])("lee el valor viejo %s como shop", (old) => {
    stored(old);
    expect(loadView()).toBe("shop");
  });

  it("deja intacta la clave guardada al leer un valor viejo", () => {
    stored("list");
    loadView();
    expect(localStorage.getItem("lista-mercado:view")).toBe(JSON.stringify("list"));
  });

  it("valor inválido, vacío o JSON corrupto cae a shop", () => {
    for (const raw of [JSON.stringify("grid"), JSON.stringify(""), "", "{{"]) {
      localStorage.setItem("lista-mercado:view", raw);
      expect(loadView()).toBe("shop");
    }
  });

  it("los filtros de Organizar se siguen leyendo de filters-list y los de Modo compra de filters", () => {
    const organize = { ...DEFAULT_FILTERS, search: "papa" };
    const shop = { ...DEFAULT_FILTERS, search: "leche" };
    localStorage.setItem("lista-mercado:filters-list", JSON.stringify(organize));
    localStorage.setItem("lista-mercado:filters", JSON.stringify(shop));
    expect(loadFilters(CATEGORIES, "organize")).toEqual(organize);
    expect(loadFilters(CATEGORIES, "shop")).toEqual(shop);
  });
});

describe("exportar y respaldar", () => {
  it("itemsToJson usa el mismo formato v5 que se guarda y parseItems lo lee", () => {
    const json = itemsToJson([valid]);
    expect(JSON.parse(json)).toEqual({ version: 5, items: [valid] });
    expect(parseItems(JSON.parse(json))).toEqual([valid]);
  });

  it("backupItems guarda la lista actual en una clave de backup", () => {
    expect(backupItems([valid])).toBe(true);
    expect(backups()).toEqual([itemsToJson([valid])]);
  });

  it("backupItems devuelve false si no se pudo escribir", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(backupItems([valid])).toBe(false);
  });
});
