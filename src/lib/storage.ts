import seed from "@/data/seed-items.json";
import { DEFAULT_FILTERS } from "./filters";
import {
  CATEGORIES,
  FREQUENCIES,
  type Category,
  type Filters,
  type Frequency,
  type Item,
  type View,
} from "./types";

const KEYS = {
  items: "lista-mercado:items",
  itemsBackup: "lista-mercado:items-backup:",
  filters: "lista-mercado:filters",
  view: "lista-mercado:view",
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const MAX_ITEMS = 2000;
const MAX_TEXT = 200;
const MAX_EMOJI = 16;
const MAX_SEARCH = 100;
const MAX_BACKUPS = 5;

export const MAX_IMPORT_BYTES = 1_000_000;

function toItem(value: unknown): Item | null {
  if (
    isRecord(value) &&
    typeof value.id === "string" &&
    value.id !== "" &&
    typeof value.name === "string" &&
    value.name.length <= MAX_TEXT &&
    typeof value.emoji === "string" &&
    value.emoji.length <= MAX_EMOJI &&
    typeof value.bought === "boolean" &&
    typeof value.quantity === "string" &&
    value.quantity.length <= MAX_TEXT &&
    FREQUENCIES.includes(value.frequency as Frequency) &&
    CATEGORIES.includes(value.category as Category)
  ) {
    return {
      id: value.id,
      name: value.name,
      emoji: value.emoji,
      bought: value.bought,
      quantity: value.quantity,
      frequency: value.frequency as Frequency,
      category: value.category as Category,
    };
  }
  return null;
}

export function parseItems(data: unknown): Item[] | null {
  if (!Array.isArray(data) || data.length > MAX_ITEMS) return null;
  const items: Item[] = [];
  const ids = new Set<string>();
  for (const entry of data) {
    const item = toItem(entry);
    if (!item || ids.has(item.id)) return null;
    ids.add(item.id);
    items.push(item);
  }
  return items;
}

function rescueItems(data: unknown): Item[] {
  if (!Array.isArray(data)) return [];
  const items: Item[] = [];
  const ids = new Set<string>();
  for (const entry of data) {
    const item = toItem(entry);
    if (item && !ids.has(item.id) && items.length < MAX_ITEMS) {
      ids.add(item.id);
      items.push(item);
    }
  }
  return items;
}

function parseFilters(data: unknown): Filters | null {
  if (
    isRecord(data) &&
    typeof data.search === "string" &&
    data.search.length <= MAX_SEARCH &&
    typeof data.hideBought === "boolean" &&
    (data.category === "" || CATEGORIES.includes(data.category as Category)) &&
    (data.frequency === "" || FREQUENCIES.includes(data.frequency as Frequency))
  ) {
    return {
      search: data.search,
      hideBought: data.hideBought,
      category: data.category as Category | "",
      frequency: data.frequency as Frequency | "",
    };
  }
  return null;
}

function parseView(data: unknown): View | null {
  return data === "table" || data === "cards" ? data : null;
}

function read<T>(key: string, parse: (data: unknown) => T | null): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Cuota llena o almacenamiento bloqueado: la app sigue sin persistir.
  }
}

const ITEMS_VERSION = 1;

function seedItems(): Item[] {
  return parseItems(seed) ?? [];
}

// Guarda el texto crudo en su propia clave; devuelve false si no se pudo.
function backupRaw(raw: string): boolean {
  try {
    const storage = window.localStorage;
    const keys = Object.keys(storage)
      .filter((k) => k.startsWith(KEYS.itemsBackup))
      .sort();
    const latest = keys.length ? storage.getItem(keys[keys.length - 1]) : null;
    if (latest === raw) return true;
    // Estrictamente posterior al último backup para que el orden por clave sea el cronológico.
    const lastTime = keys.length
      ? Date.parse(keys[keys.length - 1].slice(KEYS.itemsBackup.length))
      : 0;
    const key =
      KEYS.itemsBackup + new Date(Math.max(Date.now(), lastTime + 1)).toISOString();
    storage.setItem(key, raw);
    for (const old of [...keys, key].sort().slice(0, -MAX_BACKUPS)) {
      storage.removeItem(old);
    }
    return true;
  } catch {
    return false;
  }
}

// Con datos guardados nunca se devuelve el seed: se rescatan los items válidos
// y el texto original se respalda. canSave=false si había datos inválidos y no
// se pudo respaldar: la UI no debe sobrescribir el original.
export function loadItems(): { items: Item[]; canSave: boolean } {
  if (typeof window === "undefined") return { items: seedItems(), canSave: true };
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(KEYS.items);
  } catch {
    return { items: seedItems(), canSave: false };
  }
  if (raw === null) return { items: seedItems(), canSave: true };

  let candidates: unknown = null;
  try {
    const data: unknown = JSON.parse(raw);
    if (isRecord(data) && data.version === ITEMS_VERSION) {
      const items = parseItems(data.items);
      if (items) return { items, canSave: true };
    }
    candidates = isRecord(data) ? data.items : data;
  } catch {
    // JSON corrupto: no hay nada que rescatar.
  }
  return { items: rescueItems(candidates), canSave: backupRaw(raw) };
}

export const saveItems = (items: Item[]): void => write(KEYS.items, { version: ITEMS_VERSION, items });

export const loadFilters = (): Filters =>
  read(KEYS.filters, parseFilters) ?? DEFAULT_FILTERS;
export const saveFilters = (filters: Filters): void =>
  write(KEYS.filters, filters);

export const loadView = (): View => read(KEYS.view, parseView) ?? "table";
export const saveView = (view: View): void => write(KEYS.view, view);
