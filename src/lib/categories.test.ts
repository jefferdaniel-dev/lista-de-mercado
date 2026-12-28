import { describe, expect, it } from "vitest";
import {
  DEFAULT_CATEGORIES,
  MAX_STORED_CATEGORIES,
  categoryNameError,
  defaultCategory,
  guessCategory,
  migrateCategory,
  migrateCategoryListV5,
  migrateItemCategoryV5,
  moveCategory,
  reconcileCategories,
  removeCategory,
  renameCategory,
} from "./categories";
import type { Item } from "./types";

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

describe("categorías de fábrica", () => {
  it("son las once, en el orden pedido, sin Nevera ni Congelados", () => {
    expect(DEFAULT_CATEGORIES).toEqual([
      "Frutas y verduras",
      "Carnes y pescado",
      "Lácteos y huevos",
      "Panadería",
      "Despensa",
      "Bebidas",
      "Aseo del hogar",
      "Cuidado personal",
      "Cuidado del bebé",
      "Mascotas",
      "Otros",
    ]);
  });
});

describe("migrateCategory", () => {
  it("convierte los nombres viejos y deja Nevera y los demás igual", () => {
    expect(["Frutas", "Verduras", "Carnes", "Abarrotes", "Limpieza"].map(migrateCategory)).toEqual([
      "Frutas y verduras",
      "Frutas y verduras",
      "Carnes y pescado",
      "Despensa",
      "Aseo del hogar",
    ]);
    expect(migrateCategory("Bebé")).toBe("Cuidado del bebé");
    expect(migrateCategory("Nevera")).toBe("Nevera");
    expect(migrateCategory("Panadería")).toBe("Panadería");
  });
});

describe("migración de la versión 5", () => {
  it("adivina la categoría por el nombre, sin tildes ni mayúsculas, y si no sabe usa Otros", () => {
    expect(guessCategory("Leche deslactosada")).toBe("Lácteos y huevos");
    expect(guessCategory("HUEVOS AA")).toBe("Lácteos y huevos");
    expect(guessCategory("Atún en lata")).toBe("Carnes y pescado");
    expect(guessCategory("Pulpa de maracuyá")).toBe("Frutas y verduras");
    expect(guessCategory("Aguacate")).toBe("Frutas y verduras");
    expect(guessCategory("Jugo de naranja")).toBe("Bebidas");
    expect(guessCategory("Helado")).toBe("Otros");
  });

  it("compara palabras enteras por su comienzo: «res» no se confunde dentro de otra palabra", () => {
    expect(guessCategory("Carne de res")).toBe("Carnes y pescado");
    expect(guessCategory("Fresas")).toBe("Frutas y verduras");
    expect(guessCategory("Cerezas en almíbar")).toBe("Otros");
  });

  it("mueve los productos de Nevera y Congelados, renombra Bebé y deja las demás", () => {
    expect(migrateItemCategoryV5("Nevera", "Queso campesino")).toBe("Lácteos y huevos");
    expect(migrateItemCategoryV5("Congelados", "Pechuga")).toBe("Carnes y pescado");
    expect(migrateItemCategoryV5("Congelados", "Hielo")).toBe("Otros");
    expect(migrateItemCategoryV5("Bebé", "Pañales")).toBe("Cuidado del bebé");
    expect(migrateItemCategoryV5("Snacks", "Leche")).toBe("Snacks");
  });

  it("la lista guardada pierde Nevera y Congelados, renombra Bebé y no repite", () => {
    expect(migrateCategoryListV5(["Otros", "Nevera", "Bebé", "Congelados", "Cuidado del bebé", "Snacks"])).toEqual([
      "Otros",
      "Cuidado del bebé",
      "Snacks",
    ]);
  });
});

describe("reconcileCategories", () => {
  it("agrega al final las categorías en uso que faltan, en orden de aparición", () => {
    const list = reconcileCategories(["A", "B"], [item("1", "Nevera"), item("2", "A"), item("3", "Z"), item("4", "Nevera")]);
    expect(list).toEqual(["A", "B", "Nevera", "Z"]);
  });

  it("no cambia la lista si todas están", () => {
    const list = ["A", "B"];
    expect(reconcileCategories(list, [item("1", "B")])).toBe(list);
  });

  it("nunca pasa el tope: quita categorías sin uso desde el final y conserva todas las usadas", () => {
    const unused = Array.from({ length: MAX_STORED_CATEGORIES }, (_, i) => `L${i}`);
    const items = Array.from({ length: 2000 }, (_, i) => item(`${i}`, `P${i}`));
    const list = reconcileCategories(unused, items);
    expect(list.length).toBe(MAX_STORED_CATEGORIES);
    expect(list.slice(0, 50)).toEqual(unused.slice(0, 50));
    expect(items.every((i) => list.includes(i.category))).toBe(true);
  });
});

describe("categoryNameError", () => {
  const existing = ["Bebé", "Otros"];
  it("acepta un nombre válido", () => {
    expect(categoryNameError("Snacks", existing)).toBeNull();
    expect(categoryNameError("a".repeat(40), existing)).toBeNull();
  });
  it("rechaza vacío, solo espacios y demasiado largo", () => {
    expect(categoryNameError("", existing)).toMatch(/nombre/i);
    expect(categoryNameError("   ", existing)).toMatch(/nombre/i);
    expect(categoryNameError("a".repeat(41), existing)).toMatch(/40/);
  });
  it("al agregar rechaza el nombre número 51, pero no al renombrar", () => {
    const fifty = Array.from({ length: 50 }, (_, i) => `C${i}`);
    expect(categoryNameError("Nueva", fifty) ?? "").toMatch(/máximo 50/i);
    expect(categoryNameError("Nueva", fifty.slice(1))).toBeNull();
    expect(categoryNameError("Nueva", fifty, "C0")).toBeNull();
  });
  it("rechaza repetidos sin distinguir mayúsculas, salvo la propia al renombrar", () => {
    expect(categoryNameError("otros", existing)).toMatch(/ya existe/i);
    expect(categoryNameError(" BEBÉ ", existing)).toMatch(/ya existe/i);
    expect(categoryNameError("otros", existing, "Otros")).toBeNull();
  });
});

describe("operaciones", () => {
  const items = [item("1", "A"), item("2", "B"), item("3", "A")];

  it("renombrar cambia la categoría de sus productos", () => {
    const result = renameCategory(["A", "B"], items, "A", "C");
    expect(result.categories).toEqual(["C", "B"]);
    expect(result.items.map((i) => i.category)).toEqual(["C", "B", "C"]);
  });

  it("subir y bajar cambian el orden y no pasan los bordes", () => {
    expect(moveCategory(["A", "B", "C"], "B", -1)).toEqual(["B", "A", "C"]);
    expect(moveCategory(["A", "B", "C"], "B", 1)).toEqual(["A", "C", "B"]);
    expect(moveCategory(["A", "B", "C"], "A", -1)).toEqual(["A", "B", "C"]);
    expect(moveCategory(["A", "B", "C"], "C", 1)).toEqual(["A", "B", "C"]);
  });

  it("eliminar pasa los productos al destino", () => {
    const result = removeCategory(["A", "B"], items, "A", "B");
    expect(result.categories).toEqual(["B"]);
    expect(result.items.map((i) => i.category)).toEqual(["B", "B", "B"]);
  });

  it("eliminar una categoría sin productos no toca los productos", () => {
    const result = removeCategory(["A", "B", "C"], items, "C", null);
    expect(result.categories).toEqual(["A", "B"]);
    expect(result.items).toBe(items);
  });
});

describe("defaultCategory", () => {
  it("es Otros, o la primera si Otros no existe", () => {
    expect(defaultCategory(["A", "Otros"])).toBe("Otros");
    expect(defaultCategory(["A", "B"])).toBe("A");
  });
});
