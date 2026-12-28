import seed from "@/data/seed-items.json";
import {
  DEFAULT_CATEGORIES,
  MAX_STORED_CATEGORIES,
  isCategoryName,
  migrateCategory,
  migrateCategoryListV5,
  migrateItemCategoryV5,
  reconcileCategories,
} from "./categories";
import { DEFAULT_FILTERS } from "./filters";
import { DAYS, MEALS, WEEKS, emptyMenu, type Meal, type Menu } from "./menu";
import { MAX_AMOUNT, parseQuantity } from "./quantity";
import {
  FREQUENCIES,
  MAX_ITEMS,
  UNITS,
  type Discount,
  type Filters,
  type Frequency,
  type Item,
  type Purchase,
  type PurchaseItem,
  type Session,
  type Unit,
  type View,
} from "./types";

export const KEYS = {
  items: "lista-mercado:items",
  itemsBackup: "lista-mercado:items-backup:",
  menu: "lista-mercado:menu",
  menuBackup: "lista-mercado:menu-backup:",
  menuWeek: "lista-mercado:menu-week",
  categories: "lista-mercado:categories",
  categoriesBackup: "lista-mercado:categories-backup:",
  history: "lista-mercado:history",
  historyBackup: "lista-mercado:history-backup:",
  // Filtros de Modo compra (la clave de siempre) y de Organizar, que van por separado.
  filters: "lista-mercado:filters",
  listFilters: "lista-mercado:filters-list",
  view: "lista-mercado:view",
  session: "lista-mercado:session",
  guestNotice: "lista-mercado:guest-notice-seen",
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// El máximo de la interfaz es 50, pero toda categoría en uso debe caber en la lista guardada.
const MAX_TEXT = 200;
const MAX_EMOJI = 16;
const MAX_SEARCH = 100;
const MAX_BACKUPS = 5;
const MAX_PRICE = 100_000_000;

export const MAX_IMPORT_BYTES = 5_000_000;

const ITEMS_VERSION = 5;
const CATEGORIES_VERSION = 2;
const MENU_VERSION = 1;
const HISTORY_VERSION = 2;
export const MAX_PURCHASES = 500;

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
    isCategoryName(value.category)
  ) {
    return {
      id: value.id,
      name: value.name,
      emoji: value.emoji,
      bought: value.bought,
      frequency: value.frequency as Frequency,
      category: value.category.trim(),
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
    discount !== undefined &&
    // Un v2 no tiene `paused`: se lee como no pausado.
    (value.paused === undefined || typeof value.paused === "boolean")
  ) {
    return {
      id: base.id,
      name: base.name,
      emoji: base.emoji,
      // Pausado y comprado a la vez no es válido: gana la pausa.
      bought: base.bought && value.paused !== true,
      amount: value.amount,
      unit: value.unit as Unit,
      note: value.note,
      price: value.price as number | null,
      priceMode: value.priceMode,
      discount,
      paused: value.paused === true,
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
    paused: false,
    frequency: base.frequency,
    category: base.category,
  };
}

// Un objeto con `amount` es v2 o posterior: si no es válido se rechaza, nunca se lee como v1.
const anyVersion = (value: unknown): Item | null =>
  isRecord(value) && Object.hasOwn(value, "amount") ? toItem(value) : fromV1(value);

// Hasta la v3 las categorías eran seis nombres fijos: se convierten a las de fábrica actuales.
// En la v5 salen Nevera y Congelados, y Bebé pasa a Cuidado del bebé.
const withV5Category = (item: Item | null): Item | null =>
  item && { ...item, category: migrateItemCategoryV5(item.category, item.name) };
const withNewCategory = (item: Item | null): Item | null =>
  withV5Category(item && { ...item, category: migrateCategory(item.category) });
const toItemV4 = (value: unknown) => withV5Category(toItem(value));
const anyVersionV4 = (value: unknown) => withV5Category(anyVersion(value));
const toItemV3 = (value: unknown) => withNewCategory(toItem(value));
const fromV1Migrated = (value: unknown) => withNewCategory(fromV1(value));
const anyOldVersion = (value: unknown) => withNewCategory(anyVersion(value));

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

// Estricto (para Cargar JSON): v5, o v4, v3, v2 y v1 (migrados), como arreglo o { version, items }.
export function parseItems(data: unknown): Item[] | null {
  if (Array.isArray(data)) return parseList(data, anyOldVersion);
  if (isRecord(data) && data.version === ITEMS_VERSION) return parseList(data.items, toItem);
  if (isRecord(data) && data.version === 4) return parseList(data.items, toItemV4);
  if (isRecord(data) && (data.version === 3 || data.version === 2)) return parseList(data.items, toItemV3);
  if (isRecord(data) && data.version === 1) return parseList(data.items, fromV1Migrated);
  return null;
}

function rescueItems(data: unknown, convert: (value: unknown) => Item | null): Item[] {
  if (!Array.isArray(data)) return [];
  const items: Item[] = [];
  const ids = new Set<string>();
  for (const entry of data) {
    const item = convert(entry);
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

function parseFilters(data: unknown, categories: string[]): Filters | null {
  if (
    isRecord(data) &&
    typeof data.search === "string" &&
    data.search.length <= MAX_SEARCH &&
    typeof data.hideBought === "boolean" &&
    (data.category === "" || isCategoryName(data.category))
  ) {
    const old = (data.category as string).trim();
    return {
      search: data.search,
      hideBought: data.hideBought,
      // Una categoría que ya no existe se descarta; un nombre de fábrica antiguo se convierte.
      category: categories.includes(old) ? old : categories.includes(migrateCategory(old)) ? migrateCategory(old) : "",
      frequency: parseFrequencies(data.frequency),
    };
  }
  return null;
}

function parseView(data: unknown): View | null {
  // Los valores viejos ("list", "table", "cards") caen al valor por defecto, Modo compra.
  return data === "organize" || data === "shop" ? data : null;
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

// Sin nada guardado (primera visita) se devuelven los productos de ejemplo. Con datos guardados
// nunca: se rescatan los items válidos y el texto original se respalda. Una versión vieja se migra y
// también se respalda, así la primera escritura en la nueva no borra el original. canSave=false si
// había que respaldar y no se pudo: la UI no debe sobrescribir lo guardado.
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
  let convert = anyOldVersion;
  try {
    const data: unknown = JSON.parse(raw);
    if (isRecord(data) && data.version === ITEMS_VERSION) {
      const items = parseList(data.items, toItem);
      if (items) return { items, canSave: true };
      convert = anyVersion;
    } else if (isRecord(data) && data.version === 4) {
      convert = anyVersionV4;
    }
    candidates = isRecord(data) ? data.items : data;
  } catch {
    // JSON corrupto: no hay nada que rescatar.
  }
  return { items: rescueItems(candidates, convert), canSave: backupRaw(raw, KEYS.itemsBackup) };
}

export const saveItems = (items: Item[]): boolean =>
  write(KEYS.items, { version: ITEMS_VERSION, items });

export const itemsToJson = (items: Item[]): string =>
  JSON.stringify({ version: ITEMS_VERSION, items });

export const backupItems = (items: Item[]): boolean =>
  typeof window !== "undefined" && backupRaw(itemsToJson(items), KEYS.itemsBackup);

const filtersKey = (view: View) => (view === "shop" ? KEYS.filters : KEYS.listFilters);

// Cada vista guarda sus filtros: Organizar arranca limpio aunque Modo compra tenga filtros puestos.
export const loadFilters = (categories: string[], view: View = "shop"): Filters =>
  read(filtersKey(view), (data) => parseFilters(data, categories)) ?? DEFAULT_FILTERS;

// Lista ordenada de nombres. Sin datos o inválida: la de fábrica (o lo rescatable), siempre con las
// categorías que usan los productos. Una v1 válida se migra a la v2.
function parseCategories(data: unknown): string[] | null {
  if (!isRecord(data) || (data.version !== CATEGORIES_VERSION && data.version !== 1)) return null;
  if (!Array.isArray(data.categories)) return null;
  const list = data.categories as unknown[];
  if (list.length === 0 || list.length > MAX_STORED_CATEGORIES || !list.every(isCategoryName)) return null;
  const names = (list as string[]).map((c) => c.trim());
  if (new Set(names).size !== names.length) return null;
  if (data.version === CATEGORIES_VERSION) return names;
  const migrated = migrateCategoryListV5(names);
  return migrated.length > 0 ? migrated : [...DEFAULT_CATEGORIES];
}

function rescueCategories(data: unknown): string[] {
  const entries = isRecord(data) && Array.isArray(data.categories) ? (data.categories as unknown[]) : [];
  const seen = new Set<string>();
  const names: string[] = [];
  for (const entry of entries) {
    if (!isCategoryName(entry) || names.length >= MAX_STORED_CATEGORIES) continue;
    const name = entry.trim();
    if (!seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
  }
  return names;
}

export function loadCategories(items: Item[]): string[] {
  const fallback = () => reconcileCategories(DEFAULT_CATEGORIES, items);
  if (typeof window === "undefined") return fallback();
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEYS.categories);
  } catch {
    return fallback();
  }
  if (raw === null) return fallback();
  let data: unknown = null;
  try {
    data = JSON.parse(raw);
    const list = parseCategories(data);
    // Una v1 se respalda antes de migrar, como los productos.
    if (list && isRecord(data) && data.version !== CATEGORIES_VERSION) backupRaw(raw, KEYS.categoriesBackup);
    if (list) return reconcileCategories(list, items);
  } catch {
    // JSON corrupto: se reconstruye.
  }
  backupRaw(raw, KEYS.categoriesBackup);
  const found = rescueCategories(data);
  const rescued = isRecord(data) && data.version === CATEGORIES_VERSION ? found : migrateCategoryListV5(found);
  return rescued.length > 0 ? reconcileCategories(rescued, items) : fallback();
}

const categoriesToJson = (categories: string[]) => ({ version: CATEGORIES_VERSION, categories });

export const saveCategories = (categories: string[]): boolean => write(KEYS.categories, categoriesToJson(categories));

export const backupCategories = (categories: string[]): boolean =>
  typeof window !== "undefined" && backupRaw(JSON.stringify(categoriesToJson(categories)), KEYS.categoriesBackup);
export const saveFilters = (filters: Filters, view: View = "shop"): void => {
  write(filtersKey(view), filters);
};

export const loadView = (): View => read(KEYS.view, parseView) ?? "shop";
export const saveView = (view: View): void => {
  write(KEYS.view, view);
};

export const loadMenuWeek = (): number =>
  read(KEYS.menuWeek, (data) =>
    typeof data === "number" && Number.isInteger(data) && data >= 0 && data < WEEKS.length ? data : null,
  ) ?? 0;
export const saveMenuWeek = (week: number): void => {
  write(KEYS.menuWeek, week);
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

function toPurchaseItem(value: unknown, legacy: boolean): PurchaseItem | null {
  if (!isRecord(value)) return null;
  const discount = toDiscount(value.discount);
  if (
    isText(value.id, MAX_TEXT) &&
    value.id !== "" &&
    isText(value.name, MAX_TEXT) &&
    isText(value.emoji, MAX_EMOJI) &&
    isCategoryName(value.category) &&
    inRange(value.amount, 0, MAX_AMOUNT) &&
    value.amount > 0 &&
    UNITS.includes(value.unit as Unit) &&
    (value.price === null || (Number.isInteger(value.price) && inRange(value.price, 0, MAX_PRICE))) &&
    (value.priceMode === "unit" || value.priceMode === "total") &&
    discount !== undefined &&
    (value.total === null || inRange(value.total, 0, MAX_PRICE * MAX_AMOUNT))
  ) {
    return {
      id: value.id,
      name: value.name,
      emoji: value.emoji,
      category: legacy ? migrateCategory(value.category.trim()) : value.category.trim(),
      amount: value.amount,
      unit: value.unit as Unit,
      price: value.price as number | null,
      priceMode: value.priceMode,
      discount,
      total: value.total as number | null,
    };
  }
  return null;
}

function isLocalDate(text: unknown): text is string {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

function toPurchase(value: unknown, legacy: boolean): Purchase | null {
  if (
    !isRecord(value) ||
    !isText(value.id, MAX_TEXT) ||
    value.id === "" ||
    !isLocalDate(value.date) ||
    !Array.isArray(value.items) ||
    value.items.length > MAX_ITEMS ||
    !inRange(value.spent, 0, MAX_PRICE * MAX_AMOUNT * MAX_ITEMS)
  ) {
    return null;
  }
  const items: PurchaseItem[] = [];
  for (const entry of value.items as unknown[]) {
    const item = toPurchaseItem(entry, legacy);
    if (!item) return null;
    items.push(item);
  }
  return { id: value.id, date: value.date, items, spent: value.spent };
}

// El historial v1 usaba los nombres de categoría antiguos; desde la v2 el nombre es el que tenía al comprar.
function rescuePurchases(data: unknown, legacy: boolean): Purchase[] {
  const entries = isRecord(data) && Array.isArray(data.purchases) ? (data.purchases as unknown[]) : [];
  const purchases: Purchase[] = [];
  const ids = new Set<string>();
  for (const entry of entries) {
    const purchase = toPurchase(entry, legacy);
    if (purchase && !ids.has(purchase.id) && purchases.length < MAX_PURCHASES) {
      ids.add(purchase.id);
      purchases.push(purchase);
    }
  }
  return purchases;
}

// Estricto (para Cargar JSON): cualquier registro inválido rechaza todo el historial.
export function parseHistory(data: unknown): Purchase[] | null {
  if (!isRecord(data) || (data.version !== HISTORY_VERSION && data.version !== 1) || !Array.isArray(data.purchases)) {
    return null;
  }
  const purchases = rescuePurchases(data, data.version === 1);
  return purchases.length === data.purchases.length ? purchases : null;
}

// Mismas reglas que loadItems: con datos guardados nunca se pierde nada sin respaldo.
export function loadHistory(): { purchases: Purchase[]; canSave: boolean } {
  if (typeof window === "undefined") return { purchases: [], canSave: true };
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(KEYS.history);
  } catch {
    return { purchases: [], canSave: false };
  }
  if (raw === null) return { purchases: [], canSave: true };

  let data: unknown = null;
  try {
    data = JSON.parse(raw);
    // Una v1 se migra en memoria y se respalda: la primera escritura ya sería v2.
    const purchases = isRecord(data) && data.version === HISTORY_VERSION ? parseHistory(data) : null;
    if (purchases) return { purchases, canSave: true };
  } catch {
    // JSON corrupto: no hay nada que rescatar.
  }
  const legacy = !(isRecord(data) && data.version === HISTORY_VERSION);
  return { purchases: rescuePurchases(data, legacy), canSave: backupRaw(raw, KEYS.historyBackup) };
}

export const saveHistory = (purchases: Purchase[]): boolean =>
  purchases.length <= MAX_PURCHASES && write(KEYS.history, { version: HISTORY_VERSION, purchases });

export const historyToJson = (purchases: Purchase[]): string =>
  JSON.stringify({ version: HISTORY_VERSION, purchases });

export const backupHistory = (purchases: Purchase[]): boolean =>
  typeof window !== "undefined" && backupRaw(historyToJson(purchases), KEYS.historyBackup);

// Archivo de respaldo: lista, menú y historial actuales juntos.
export function exportJson(items: Item[]): string {
  const { purchases } = loadHistory();
  return JSON.stringify({
    version: ITEMS_VERSION,
    items,
    menu: { version: MENU_VERSION, weeks: loadMenu().menu },
    categories: categoriesToJson(loadCategories(items)),
    ...(purchases.length > 0 && { history: { version: HISTORY_VERSION, purchases } }),
  });
}

// menu e history faltan si el archivo no los trae; si trae alguno inválido, todo es null.
export function parseImport(
  data: unknown,
): { items: Item[]; menu: Menu | null; history?: Purchase[]; categories?: string[] } | null {
  const items = parseItems(data);
  if (!items || !isRecord(data)) return items ? { items, menu: null } : null;
  const menu = Object.hasOwn(data, "menu") ? parseMenu(data.menu) : null;
  if (Object.hasOwn(data, "menu") && !menu) return null;
  let categories: string[] | undefined;
  if (Object.hasOwn(data, "categories")) {
    const list = parseCategories(data.categories);
    if (!list) return null;
    categories = reconcileCategories(list, items);
  }
  const extra = categories ? { categories } : {};
  if (!Object.hasOwn(data, "history")) return { items, menu, ...extra };
  const history = parseHistory(data.history);
  return history ? { items, menu, history, ...extra } : null;
}

const SESSION_EVENT = "lista-mercado:session-change";

export function parseSession(data: unknown): Session | null {
  if (!isRecord(data)) return null;
  if (data.kind === "guest") return { kind: "guest" };
  if (data.kind === "test" && isText(data.email, MAX_TEXT) && data.email !== "") return { kind: "test", email: data.email };
  return null;
}

export const loadSession = (): Session | null => read(KEYS.session, parseSession);

export function saveSession(session: Session | null): void {
  if (typeof window === "undefined") return;
  try {
    if (session) write(KEYS.session, session);
    else window.localStorage.removeItem(KEYS.session);
  } finally {
    window.dispatchEvent(new Event(SESSION_EVENT));
  }
}

export const loadGuestNoticeSeen = (): boolean =>
  read(KEYS.guestNotice, (data) => (data === true ? true : null)) ?? false;

export function saveGuestNoticeSeen(): void {
  if (typeof window === "undefined") return;
  write(KEYS.guestNotice, true);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

// Para useSyncExternalStore: el texto crudo es un valor estable que React puede comparar.
export function readSessionRaw(): string {
  try {
    return `${window.localStorage.getItem(KEYS.session)}|${window.localStorage.getItem(KEYS.guestNotice)}`;
  } catch {
    return "null|null";
  }
}

export function subscribeSession(callback: () => void): () => void {
  window.addEventListener(SESSION_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SESSION_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
