import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_CATEGORIES } from "./categories";
import { DEFAULT_FILTERS } from "./filters";
import {
  backupCategories,
  exportJson,
  loadCategories,
  loadFilters,
  loadHistory,
  loadItems,
  parseImport,
  parseItems,
  saveCategories,
  saveItems,
} from "./storage";
import type { Item } from "./types";

const ITEMS = "lista-mercado:items";
const CATS = "lista-mercado:categories";
const HISTORY = "lista-mercado:history";
const FILTERS = "lista-mercado:filters";
const backups = (prefix: string) => Object.keys(localStorage).filter((k) => k.startsWith(prefix));

const item = (id: string, category: string): Item => ({
  id,
  name: id,
  emoji: "🛒",
  bought: false,
  amount: 1,
  unit: "und",
  note: "",
  price: null,
  priceMode: "unit",
  discount: null,
  paused: false,
  frequency: "Semanal",
  category,
});

const OLD = ["Frutas", "Verduras", "Carnes", "Nevera", "Abarrotes", "Limpieza"];
// En la v5 Nevera sale: su producto pasa a la categoría que diga el nombre ("i3" no dice nada: Otros).
const NEW = ["Frutas y verduras", "Frutas y verduras", "Carnes y pescado", "Otros", "Despensa", "Aseo del hogar"];
const oldItems = OLD.map((c, i) => item(`i${i}`, c));

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("migración de la lista", () => {
  it("convierte los nombres de una lista v3 guardada y respalda el original", () => {
    const raw = JSON.stringify({ version: 3, items: oldItems });
    localStorage.setItem(ITEMS, raw);
    const loaded = loadItems();
    expect(loaded.canSave).toBe(true);
    expect(loaded.items.map((i) => i.category)).toEqual(NEW);
    expect(backups("lista-mercado:items-backup:").map((k) => localStorage.getItem(k))).toEqual([raw]);
    expect(localStorage.getItem(ITEMS)).toBe(raw);
  });

  it("guarda en versión 5 y un v5 no se vuelve a convertir, aunque use Nevera", () => {
    saveItems([item("a", "Carnes"), item("b", "Nevera")]);
    expect(JSON.parse(localStorage.getItem(ITEMS) ?? "null").version).toBe(5);
    expect(loadItems().items.map((i) => i.category)).toEqual(["Carnes", "Nevera"]);
    expect(backups("lista-mercado:items-backup:")).toEqual([]);
  });

  it("un v4 guardado mueve Nevera y Congelados según el nombre, renombra Bebé, respalda y no toca lo demás", () => {
    const named = (id: string, name: string, category: string) => ({ ...item(id, category), name });
    const raw = JSON.stringify({
      version: 4,
      items: [
        named("a", "Yogur griego", "Nevera"),
        named("b", "Camarones", "Congelados"),
        named("c", "Pañales", "Bebé"),
        named("d", "Hielo", "Congelados"),
        named("e", "Leche", "Carnes"),
      ],
    });
    localStorage.setItem(ITEMS, raw);
    const loaded = loadItems();
    expect(loaded.canSave).toBe(true);
    expect(loaded.items.map((i) => i.category)).toEqual([
      "Lácteos y huevos",
      "Carnes y pescado",
      "Cuidado del bebé",
      "Otros",
      "Carnes",
    ]);
    expect(backups("lista-mercado:items-backup:").map((k) => localStorage.getItem(k))).toEqual([raw]);
    expect(localStorage.getItem(ITEMS)).toBe(raw);
  });

  it("convierte también un respaldo JSON v3, v2, v1 y un arreglo suelto", () => {
    const v1 = { id: "x", name: "Arroz", emoji: "🍚", bought: false, quantity: "2 kg", frequency: "Semanal", category: "Abarrotes" };
    expect(parseItems({ version: 3, items: oldItems })?.map((i) => i.category)).toEqual(NEW);
    expect(parseItems({ version: 2, items: oldItems })?.map((i) => i.category)).toEqual(NEW);
    expect(parseItems({ version: 1, items: [v1] })?.[0].category).toBe("Despensa");
    expect(parseItems(oldItems)?.map((i) => i.category)).toEqual(NEW);
    expect(parseItems({ version: 4, items: oldItems })?.map((i) => i.category)).toEqual([...OLD.slice(0, 3), "Otros", ...OLD.slice(4)]);
    expect(parseItems({ version: 5, items: oldItems })?.map((i) => i.category)).toEqual(OLD);
  });

  it("acepta categorías propias de 1 a 40 caracteres y rechaza el resto", () => {
    expect(parseItems({ version: 5, items: [item("a", "Snacks")] })).toHaveLength(1);
    expect(parseItems({ version: 5, items: [item("a", "a".repeat(40))] })).toHaveLength(1);
    expect(parseItems({ version: 5, items: [item("a", "")] })).toBeNull();
    expect(parseItems({ version: 5, items: [item("a", "a".repeat(41))] })).toBeNull();
  });
});

describe("lista de categorías", () => {
  it("sin nada guardado es la de fábrica más las que usan los productos", () => {
    expect(loadCategories([])).toEqual(DEFAULT_CATEGORIES);
    expect(loadCategories([item("a", "Nevera"), item("b", "Otros")])).toEqual([...DEFAULT_CATEGORIES, "Nevera"]);
  });

  it("guarda y lee nombre y orden", () => {
    expect(saveCategories(["B", "A"])).toBe(true);
    expect(JSON.parse(localStorage.getItem(CATS) ?? "null")).toEqual({ version: 2, categories: ["B", "A"] });
    expect(loadCategories([])).toEqual(["B", "A"]);
  });

  it("agrega las categorías en uso que la lista guardada no trae", () => {
    saveCategories(["A"]);
    expect(loadCategories([item("1", "Z")])).toEqual(["A", "Z"]);
  });

  it("una lista v1 guardada pierde Nevera y Congelados, renombra Bebé y se respalda", () => {
    const raw = JSON.stringify({ version: 1, categories: ["Otros", "Nevera", "Congelados", "Bebé", "Snacks"] });
    localStorage.setItem(CATS, raw);
    expect(loadCategories([])).toEqual(["Otros", "Cuidado del bebé", "Snacks"]);
    expect(backups("lista-mercado:categories-backup:").map((k) => localStorage.getItem(k))).toEqual([raw]);
  });

  it("si la guardada es inválida se rescatan los nombres válidos, se respalda y no se pierde nada", () => {
    const raw = JSON.stringify({ version: 2, categories: ["A", "", " A ", 3, "B"] });
    localStorage.setItem(CATS, raw);
    expect(loadCategories([])).toEqual(["A", "B"]);
    expect(backups("lista-mercado:categories-backup:").map((k) => localStorage.getItem(k))).toEqual([raw]);
    expect(localStorage.getItem(CATS)).toBe(raw);
  });

  it("si no queda ninguna válida, vuelve a la de fábrica", () => {
    localStorage.setItem(CATS, "{no es json");
    expect(loadCategories([])).toEqual(DEFAULT_CATEGORIES);
  });

  it("backupCategories guarda copia de la lista actual", () => {
    expect(backupCategories(["A"])).toBe(true);
    expect(backups("lista-mercado:categories-backup:")).toHaveLength(1);
  });
});

describe("filtro guardado", () => {
  it("convierte un nombre viejo si existe en la lista", () => {
    localStorage.setItem(FILTERS, JSON.stringify({ search: "", hideBought: false, category: "Abarrotes", frequency: [] }));
    expect(loadFilters(DEFAULT_CATEGORIES).category).toBe("Despensa");
  });

  it("respeta una categoría propia que coincide con un nombre viejo si está en la lista", () => {
    localStorage.setItem(FILTERS, JSON.stringify({ search: "", hideBought: false, category: "Abarrotes", frequency: [] }));
    expect(loadFilters(["Abarrotes"]).category).toBe("Abarrotes");
  });

  it("conserva Nevera y descarta una categoría que ya no existe sin perder la búsqueda", () => {
    localStorage.setItem(FILTERS, JSON.stringify({ search: "a", hideBought: true, category: "Nevera", frequency: [] }));
    expect(loadFilters([...DEFAULT_CATEGORIES, "Nevera"]).category).toBe("Nevera");
    expect(loadFilters(DEFAULT_CATEGORIES)).toEqual({ ...DEFAULT_FILTERS, search: "a", hideBought: true });
  });
});

describe("historial", () => {
  const purchase = (category: string) => ({
    id: "c",
    date: "2026-12-01",
    spent: 0,
    items: [{ id: "p", name: "Papa", emoji: "🥔", category, amount: 1, unit: "kg", price: null, priceMode: "unit", discount: null, total: null }],
  });

  it("v1 se convierte, se respalda y se guarda como v2", () => {
    const raw = JSON.stringify({ version: 1, purchases: [purchase("Verduras")] });
    localStorage.setItem(HISTORY, raw);
    const loaded = loadHistory();
    expect(loaded.canSave).toBe(true);
    expect(loaded.purchases[0].items[0].category).toBe("Frutas y verduras");
    expect(backups("lista-mercado:history-backup:").map((k) => localStorage.getItem(k))).toEqual([raw]);
  });

  it("v2 conserva el nombre aunque ya no esté en la lista", () => {
    localStorage.setItem(HISTORY, JSON.stringify({ version: 2, purchases: [purchase("Verduras")] }));
    expect(loadHistory().purchases[0].items[0].category).toBe("Verduras");
    expect(backups("lista-mercado:history-backup:")).toEqual([]);
  });
});

describe("respaldo JSON", () => {
  it("exporta versión 5 con la lista de categorías", () => {
    saveCategories(["B", "A"]);
    const out = JSON.parse(exportJson([item("a", "A")]));
    expect(out.version).toBe(5);
    expect(out.categories).toEqual({ version: 2, categories: ["B", "A"] });
  });

  it("un respaldo sin categorías sigue cargando", () => {
    expect(parseImport({ version: 3, items: oldItems })?.categories).toBeUndefined();
  });

  it("un respaldo con categorías las trae y suma las que usan los productos", () => {
    const parsed = parseImport({ version: 4, items: [item("a", "Z")], categories: { version: 1, categories: ["B", "A"] } });
    expect(parsed?.categories).toEqual(["B", "A", "Z"]);
  });

  it("un respaldo con categorías inválidas se rechaza", () => {
    expect(parseImport({ version: 4, items: [], categories: { version: 1, categories: ["A", " A "] } })).toBeNull();
    expect(parseImport({ version: 4, items: [], categories: { version: 1, categories: [] } })).toBeNull();
    expect(parseImport({ version: 4, items: [], categories: [] })).toBeNull();
  });

  it("un respaldo cuya lista, sumada a las de los productos, pasa el tope queda dentro del tope y se vuelve a leer sin copia", () => {
    const list = Array.from({ length: 2050 }, (_, i) => `L${i}`);
    const items = Array.from({ length: 2000 }, (_, i) => item(`i${i}`, `P${i}`));
    const parsed = parseImport({ version: 4, items, categories: { version: 1, categories: list } });
    expect(parsed?.items).toHaveLength(2000);
    expect(parsed?.categories).toHaveLength(2050);
    saveCategories(parsed!.categories!);
    expect(loadCategories(parsed!.items)).toEqual(parsed!.categories);
    expect(backups("lista-mercado:categories-backup:")).toEqual([]);
  });

  it("ida y vuelta conserva nombre y orden", () => {
    saveCategories(["B", "A"]);
    const parsed = parseImport(JSON.parse(exportJson([item("a", "A")])));
    expect(parsed?.categories).toEqual(["B", "A"]);
  });
});

describe("nombres que solo cambian en mayúsculas o espacios", () => {
  const used = [item("a", "otros"), item("b", " Otros"), item("c", "Otros ")];

  it("recorta la categoría del producto, del historial y del filtro", () => {
    expect(parseItems({ version: 5, items: [item("a", " Snacks ")] })?.[0].category).toBe("Snacks");
    localStorage.setItem(
      HISTORY,
      JSON.stringify({ version: 2, purchases: [{ id: "c", date: "2026-12-01", spent: 0, items: [{ id: "p", name: "P", emoji: "x", category: " Bebé ", amount: 1, unit: "kg", price: null, priceMode: "unit", discount: null, total: null }] }] }),
    );
    expect(loadHistory().purchases[0].items[0].category).toBe("Bebé");
    localStorage.setItem(FILTERS, JSON.stringify({ search: "", hideBought: false, category: " Bebé ", frequency: [] }));
    expect(loadFilters(["Bebé"]).category).toBe("Bebé");
  });

  it("la ida y vuelta del respaldo no da null y la lista guardada no genera copia", () => {
    saveCategories(["Otros"]);
    const loaded = parseItems({ version: 5, items: used })!;
    expect(loaded.map((i) => i.category)).toEqual(["otros", "Otros", "Otros"]);
    const parsed = parseImport(JSON.parse(exportJson(loaded)));
    expect(parsed).not.toBeNull();
    expect(parsed?.categories).toEqual(["Otros", "otros"]);
    saveCategories(parsed!.categories!);
    expect(loadCategories(parsed!.items)).toEqual(["Otros", "otros"]);
    expect(loadCategories(parsed!.items)).toEqual(["Otros", "otros"]);
    expect(backups("lista-mercado:categories-backup:")).toEqual([]);
  });

  it("repetidos solo se detectan tras recortar, sin pasar a minúsculas, y se guardan recortados", () => {
    const parsed = parseImport({ version: 4, items: [], categories: { version: 1, categories: [" Otros ", "otros"] } });
    expect(parsed?.categories).toEqual(["Otros", "otros"]);
    expect(parseImport({ version: 4, items: [], categories: { version: 1, categories: ["Otros", " Otros "] } })).toBeNull();
    localStorage.setItem(CATS, JSON.stringify({ version: 2, categories: ["A", " A", "B "] }));
    expect(loadCategories([])).toEqual(["A", "B"]);
  });

  it("acepta más categorías en uso que el máximo de la interfaz (hasta 2000 productos distintos) al guardar, leer y exportar", () => {
    const many = Array.from({ length: 2000 }, (_, i) => item(`i${i}`, `C${i}`));
    const list = loadCategories(many);
    expect(list.length).toBe(DEFAULT_CATEGORIES.length + 2000);
    expect(saveCategories(list)).toBe(true);
    expect(loadCategories(many)).toEqual(list);
    expect(backups("lista-mercado:categories-backup:")).toEqual([]);
    expect(parseImport(JSON.parse(exportJson(many)))?.categories).toEqual(list);
  });
});
