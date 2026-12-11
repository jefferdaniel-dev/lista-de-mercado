import { MAX_ITEMS, type Item } from "./types";

export const DEFAULT_CATEGORIES = [
  "Frutas y verduras",
  "Carnes y pescado",
  "Lácteos y huevos",
  "Panadería",
  "Despensa",
  "Bebidas",
  "Congelados",
  "Aseo del hogar",
  "Cuidado personal",
  "Bebé",
  "Mascotas",
  "Otros",
];

export const MAX_CATEGORY_NAME = 40;
export const MAX_CATEGORIES = 50;
// Tope de lo guardado: las de la interfaz más una por producto, para que quepan todas las que están en uso.
export const MAX_STORED_CATEGORIES = MAX_CATEGORIES + MAX_ITEMS;

// Nombres de fábrica anteriores a la versión 4 de la lista. "Nevera" no está: se conserva tal cual.
const LEGACY: Record<string, string> = {
  Frutas: "Frutas y verduras",
  Verduras: "Frutas y verduras",
  Carnes: "Carnes y pescado",
  Abarrotes: "Despensa",
  Limpieza: "Aseo del hogar",
};

export const migrateCategory = (name: string): string => LEGACY[name] ?? name;

export const isCategoryName = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "" && value.length <= MAX_CATEGORY_NAME;

const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase("es") === b.trim().toLocaleLowerCase("es");

// `ignore` es el nombre actual al renombrar: escribirlo igual (o con otras mayúsculas) no es repetido.
// El máximo de categorías solo aplica al agregar (sin `ignore`).
export function categoryNameError(name: string, existing: string[], ignore?: string): string | null {
  if (ignore === undefined && existing.length >= MAX_CATEGORIES) {
    return `Máximo ${MAX_CATEGORIES} categorías. Elimina alguna para agregar otra.`;
  }
  const clean = name.trim();
  if (clean === "") return "Escribe un nombre para la categoría.";
  if (clean.length > MAX_CATEGORY_NAME) return `El nombre admite hasta ${MAX_CATEGORY_NAME} caracteres.`;
  if (existing.some((c) => c !== ignore && sameName(c, clean))) return "Ya existe una categoría con ese nombre.";
  return null;
}

// Toda categoría en uso debe estar en la lista; devuelve la misma si ya estaban todas y cabe en el tope.
// Si pasa el tope, quita categorías sin uso desde el final: así lo guardado siempre se puede volver a leer.
export function reconcileCategories(categories: string[], items: Item[]): string[] {
  const used = new Set(items.map((i) => i.category));
  const missing = [...used].filter((c) => !categories.includes(c));
  if (missing.length === 0 && categories.length <= MAX_STORED_CATEGORIES) return categories;
  const all = [...categories, ...missing];
  let extra = all.length - MAX_STORED_CATEGORIES;
  for (let i = all.length - 1; i >= 0 && extra > 0; i--) {
    if (!used.has(all[i])) {
      all.splice(i, 1);
      extra--;
    }
  }
  return all;
}

export function renameCategory(categories: string[], items: Item[], from: string, to: string) {
  return {
    categories: categories.map((c) => (c === from ? to : c)),
    items: items.map((i) => (i.category === from ? { ...i, category: to } : i)),
  };
}

export function moveCategory(categories: string[], name: string, delta: -1 | 1): string[] {
  const from = categories.indexOf(name);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= categories.length) return categories;
  const next = [...categories];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function removeCategory(categories: string[], items: Item[], name: string, destination: string | null) {
  const used = items.some((i) => i.category === name);
  return {
    categories: categories.filter((c) => c !== name),
    items:
      used && destination !== null
        ? items.map((i) => (i.category === name ? { ...i, category: destination } : i))
        : items,
  };
}

export const defaultCategory = (categories: string[]): string =>
  categories.includes("Otros") ? "Otros" : categories[0];
