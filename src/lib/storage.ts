import seed from "@/data/seed-items.json";
import { DEFAULT_FILTERS } from "./filters";
import { DAYS, MEALS, WEEKS, emptyMenu, type Meal, type Menu } from "./menu";
import { MAX_AMOUNT, parseQuantity } from "./quantity";
import {
  CATEGORIES,
  FREQUENCIES,
  UNITS,
  type Category,
  type Discount,
  type Filters,
  type Frequency,
  type Item,
  type Unit,
  type View,
} from "./types";

const KEYS = {
  items: "lista-mercado:items",
  itemsBackup: "lista-mercado:items-backup:",
  menu: "lista-mercado:menu",
  menuBackup: "lista-mercado:menu-backup:",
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
const MAX_PRICE = 100_000_000;

export const MAX_IMPORT_BYTES = 1_000_000;

const ITEMS_VERSION = 2;
const MENU_VERSION = 1;

type ItemBase = Pick<Item, "id" | "name" | "emoji" | "bought" | "frequency" | "category">;

const isText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;

const inRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

function toBase(value: Record<string, unknown>): ItemBase | null {
  if (
    isText(value.id, MAX_TEXT) &&
    value.id !== "" &&
    isText(value.name, MAX_TEXT) &&
    isText(value.emoji, MAX_EMOJI) &&
    typeof value.bought === "boolean" &&
    FREQUENCIES.includes(value.frequency as Frequency) &&
    CATEGORIES.includes(value.category as Category)
  ) {
    return {
      id: value.id,
      name: value.name,
      emoji: value.emoji,
      bought: value.bought,
      frequency: value.frequency as Frequency,
      category: value.category as Category,
    };
  }
  return null;
}

// undefined = inválido; null = sin descuento.
function toDiscount(value: unknown): Discount | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  if (value.type === "pct" && inRange(value.value, 0, 100)) return { type: "pct", value: value.value };
  if (value.type === "amount" && inRange(value.value, 0, MAX_PRICE)) {
    return { type: "amount", value: value.value };
  }
  return undefined;
}

export function toItem(value: unknown): Item | null {
  if (!isRecord(value)) return null;
  const base = toBase(value);
  const discount = toDiscount(value.discount);
  if (
    base &&
    inRange(value.amount, 0, MAX_AMOUNT) &&
    value.amount > 0 &&
    UNITS.includes(value.unit as Unit) &&
    isText(value.note, MAX_TEXT) &&
    (value.price === null || (Number.isInteger(value.price) && inRange(value.price, 0, MAX_PRICE))) &&
    (value.priceMode === "unit" || value.priceMode === "total") &&
    discount !== undefined
  ) {
    return {
      id: base.id,
      name: base.name,
      emoji: base.emoji,
      bought: base.bought,
      amount: value.amount,
      unit: value.unit as Unit,
      note: value.note,
      price: value.price as number | null,
      priceMode: value.priceMode,
      discount,
      frequency: base.frequency,
      category: base.category,
    };
  }
  return null;
}

function fromV1(value: unknown): Item | null {
  if (!isRecord(value) || !isText(value.quantity, MAX_TEXT)) return null;
  const base = toBase(value);
  if (!base) return null;
  const { amount, unit, note } = parseQuantity(value.quantity);
  return {
    id: base.id,
    name: base.name,
    emoji: base.emoji,
    bought: base.bought,
    amount,
    unit,
    note,
    price: null,
    priceMode: "unit",
    discount: null,
    frequency: base.frequency,
    category: base.category,
  };
}

// Un objeto con `amount` es v2: si no es válido se rechaza, nunca se lee como v1.
const anyVersion = (value: unknown): Item | null =>
  isRecord(value) && Object.hasOwn(value, "amount") ? toItem(value) : fromV1(value);

function parseList(data: unknown, convert: (value: unknown) => Item | null): Item[] | null {
  if (!Array.isArray(data) || data.length > MAX_ITEMS) return null;
  const items: Item[] = [];
  const ids = new Set<string>();
  for (const entry of data) {
    const item = convert(entry);
    if (!item || ids.has(item.id)) return null;
    ids.add(item.id);
    items.push(item);
  }
  return items;
}

// Estricto (para Cargar JSON): v2 o v1 (migrado), como arreglo o { version, items }.
export function parseItems(data: unknown): Item[] | null {
  if (Array.isArray(data)) return parseList(data, anyVersion);
  if (isRecord(data) && data.version === ITEMS_VERSION) return parseList(data.items, toItem);
  if (isRecord(data) && data.version === 1) return parseList(data.items, fromV1);
  return null;
}

function rescueItems(data: unknown): Item[] {
  if (!Array.isArray(data)) return [];
  const items: Item[] = [];
  const ids = new Set<string>();
  for (const entry of data) {
    const item = anyVersion(entry);
    if (item && !ids.has(item.id) && items.length < MAX_ITEMS) {
      ids.add(item.id);
      items.push(item);
    }
  }
  return items;
}

// Antes el filtro guardaba una sola frecuencia en texto ("" = todas).
function parseFrequencies(data: unknown): Frequency[] {
  const values = Array.isArray(data) ? data : [data];
  return FREQUENCIES.filter((f) => values.includes(f));
}

function parseFilters(data: unknown): Filters | null {
  if (
    isRecord(data) &&
    typeof data.search === "string" &&
    data.search.length <= MAX_SEARCH &&
    typeof data.hideBought === "boolean" &&
    (data.category === "" || CATEGORIES.includes(data.category as Category))
  ) {
    return {
      search: data.search,
      hideBought: data.hideBought,
      category: data.category as Category | "",
      frequency: parseFrequencies(data.frequency),
    };
  }
  return null;
}

function parseView(data: unknown): View | null {
  return data === "table" || data === "cards" || data === "shop" ? data : null;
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

function write(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function seedItems(): Item[] {
  return parseItems(seed) ?? [];
}

function isIsoDate(text: string): boolean {
  const time = Date.parse(text);
  return !Number.isNaN(time) && new Date(time).toISOString() === text;
}

// Guarda el texto crudo en su propia clave; devuelve false si no se pudo.
// Las claves cuyo sufijo no es una fecha ISO no son nuestras: no se ordenan ni se borran.
function backupRaw(raw: string, prefix: string): boolean {
  try {
    const storage = window.localStorage;
    const keys = Object.keys(storage)
      .filter((k) => k.startsWith(prefix) && isIsoDate(k.slice(prefix.length)))
      .sort();
    const latest = keys.length ? storage.getItem(keys[keys.length - 1]) : null;
    if (latest === raw) return true;
    // Estrictamente posterior al último backup para que el orden por clave sea el cronológico.
    const lastTime = keys.length
      ? Date.parse(keys[keys.length - 1].slice(prefix.length))
      : 0;
    const key =
      prefix + new Date(Math.max(Date.now(), lastTime + 1)).toISOString();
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
// y el texto original se respalda. Un v1 se migra y también se respalda, así la
// primera escritura en v2 no borra el original. canSave=false si había que
// respaldar y no se pudo: la UI no debe sobrescribir lo guardado.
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
      const items = parseList(data.items, toItem);
      if (items) return { items, canSave: true };
    }
    candidates = isRecord(data) ? data.items : data;
  } catch {
    // JSON corrupto: no hay nada que rescatar.
  }
  return { items: rescueItems(candidates), canSave: backupRaw(raw, KEYS.itemsBackup) };
}

export const saveItems = (items: Item[]): boolean =>
  write(KEYS.items, { version: ITEMS_VERSION, items });

export const itemsToJson = (items: Item[]): string =>
  JSON.stringify({ version: ITEMS_VERSION, items });

export const backupItems = (items: Item[]): boolean =>
  typeof window !== "undefined" && backupRaw(itemsToJson(items), KEYS.itemsBackup);

export const loadFilters = (): Filters =>
  read(KEYS.filters, parseFilters) ?? DEFAULT_FILTERS;
export const saveFilters = (filters: Filters): void => {
  write(KEYS.filters, filters);
};

export const loadView = (fallback: View = "table"): View =>
  read(KEYS.view, parseView) ?? fallback;
export const saveView = (view: View): void => {
  write(KEYS.view, view);
};

function toMeal(value: unknown): Meal | null {
  return isRecord(value) && isText(value.adult, MAX_TEXT) && isText(value.baby, MAX_TEXT)
    ? { adult: value.adult, baby: value.baby }
    : null;
}

export function parseMenu(data: unknown): Menu | null {
  if (!isRecord(data) || data.version !== MENU_VERSION || !Array.isArray(data.weeks)) return null;
  const weeks = data.weeks as unknown[];
  if (weeks.length !== WEEKS.length) return null;
  const menu: Menu = [];
  for (const week of weeks) {
    if (!Array.isArray(week) || week.length !== DAYS.length) return null;
    const days: Meal[][] = [];
    for (const day of week as unknown[]) {
      if (!Array.isArray(day) || day.length !== MEALS.length) return null;
      const meals: Meal[] = [];
      for (const entry of day as unknown[]) {
        const meal = toMeal(entry);
        if (!meal) return null;
        meals.push(meal);
      }
      days.push(meals);
    }
    menu.push(days);
  }
  return menu;
}

function rescueMenu(data: unknown): Menu {
  const menu = emptyMenu();
  const weeks = isRecord(data) && Array.isArray(data.weeks) ? (data.weeks as unknown[]) : [];
  menu.forEach((week, w) =>
    week.forEach((day, d) =>
      day.forEach((_, m) => {
        const source = weeks[w];
        const column = Array.isArray(source) ? (source as unknown[])[d] : null;
        const meal = Array.isArray(column) ? toMeal((column as unknown[])[m]) : null;
        if (meal) menu[w][d][m] = meal;
      }),
    ),
  );
  return menu;
}

// Mismas reglas que loadItems: con datos guardados nunca se pierde nada sin respaldo.
export function loadMenu(): { menu: Menu; canSave: boolean } {
  if (typeof window === "undefined") return { menu: emptyMenu(), canSave: true };
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(KEYS.menu);
  } catch {
    return { menu: emptyMenu(), canSave: false };
  }
  if (raw === null) return { menu: emptyMenu(), canSave: true };

  let data: unknown = null;
  try {
    data = JSON.parse(raw);
    const menu = parseMenu(data);
    if (menu) return { menu, canSave: true };
  } catch {
    // JSON corrupto: no hay nada que rescatar.
  }
  return { menu: rescueMenu(data), canSave: backupRaw(raw, KEYS.menuBackup) };
}

export const saveMenu = (menu: Menu): boolean =>
  write(KEYS.menu, { version: MENU_VERSION, weeks: menu });

export const backupMenu = (menu: Menu): boolean =>
  typeof window !== "undefined" &&
  backupRaw(JSON.stringify({ version: MENU_VERSION, weeks: menu }), KEYS.menuBackup);

// Archivo de respaldo: lista y menú actual juntos.
export const exportJson = (items: Item[]): string =>
  JSON.stringify({
    version: ITEMS_VERSION,
    items,
    menu: { version: MENU_VERSION, weeks: loadMenu().menu },
  });

// menu es null si el archivo no trae menú; si lo trae y es inválido, todo es null.
export function parseImport(data: unknown): { items: Item[]; menu: Menu | null } | null {
  const items = parseItems(data);
  if (!items) return null;
  if (!isRecord(data) || !Object.hasOwn(data, "menu")) return { items, menu: null };
  const menu = parseMenu(data.menu);
  return menu ? { items, menu } : null;
}
