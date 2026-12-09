import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  backupHistory,
  exportJson,
  historyToJson,
  MAX_IMPORT_BYTES,
  loadHistory,
  parseHistory,
  parseImport,
  saveHistory,
} from "./storage";
import type { Purchase } from "./types";

const KEY = "lista-mercado:history";
const BACKUP = "lista-mercado:history-backup:";
const backups = () => Object.keys(localStorage).filter((k) => k.startsWith(BACKUP));

const purchase = (over: Partial<Purchase> = {}): Purchase => ({
  id: "c1",
  date: "2026-12-08",
  items: [
    {
      id: "p",
      name: "Papa",
      emoji: "🥔",
      category: "Verduras",
      amount: 2,
      unit: "kg",
      price: 3000,
      priceMode: "unit",
      discount: null,
      total: 6000,
    },
  ],
  spent: 6000,
  ...over,
});

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("history storage", () => {
  it("returns no purchases when nothing is saved", () => {
    expect(loadHistory()).toEqual({ purchases: [], canSave: true });
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("saves with its own version and loads the same purchases", () => {
    expect(saveHistory([purchase()])).toBe(true);
    expect(JSON.parse(localStorage.getItem(KEY) ?? "null").version).toBe(1);
    expect(loadHistory()).toEqual({ purchases: [purchase()], canSave: true });
  });

  it("accepts a purchase with an unpriced product", () => {
    const unpriced = purchase({
      items: [{ ...purchase().items[0], price: null, total: null }],
      spent: 0,
    });
    saveHistory([unpriced]);
    expect(loadHistory().purchases).toEqual([unpriced]);
  });

  it("backs up corrupt JSON, keeps it in place and returns no purchases", () => {
    localStorage.setItem(KEY, "{no es json");
    expect(loadHistory()).toEqual({ purchases: [], canSave: true });
    expect(backups().map((k) => localStorage.getItem(k))).toEqual(["{no es json"]);
    expect(localStorage.getItem(KEY)).toBe("{no es json");
  });

  it("keeps the valid purchases, drops the invalid ones and backs up the original", () => {
    const text = JSON.stringify({
      version: 1,
      purchases: [
        purchase(),
        purchase({ id: "c2", date: "mañana" }),
        { id: "c3", date: "2026-12-09", items: "x", spent: 0 },
        purchase({ id: "c4", spent: -5 }),
        purchase({ id: "c1" }),
      ],
    });
    localStorage.setItem(KEY, text);
    expect(loadHistory()).toEqual({ purchases: [purchase()], canSave: true });
    expect(backups().map((k) => localStorage.getItem(k))).toEqual([text]);
  });

  it("drops a purchase with an invalid product", () => {
    const bad = purchase({ items: [{ ...purchase().items[0], unit: "libras" as never }] });
    localStorage.setItem(KEY, JSON.stringify({ version: 1, purchases: [bad] }));
    expect(loadHistory().purchases).toEqual([]);
    expect(backups()).toHaveLength(1);
  });

  it("reports canSave=false when invalid data cannot be backed up", () => {
    localStorage.setItem(KEY, "{no es json");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("cuota");
    });
    expect(loadHistory().canSave).toBe(false);
  });

  it("backs up the current purchases on demand", () => {
    expect(backupHistory([purchase()])).toBe(true);
    expect(backups().map((k) => JSON.parse(localStorage.getItem(k) ?? "null"))).toEqual([
      { version: 1, purchases: [purchase()] },
    ]);
  });

  it("historyToJson writes the versioned format", () => {
    expect(JSON.parse(historyToJson([purchase()]))).toEqual({ version: 1, purchases: [purchase()] });
  });
});

describe("history limits", () => {
  it("refuses to save more than 500 purchases and keeps what was saved", () => {
    const many = Array.from({ length: 500 }, (_, i) => purchase({ id: `c${i}` }));
    expect(saveHistory(many)).toBe(true);
    const before = localStorage.getItem(KEY);
    expect(saveHistory([...many, purchase({ id: "extra" })])).toBe(false);
    expect(localStorage.getItem(KEY)).toBe(before);
  });

  it("saves and reloads a purchase whose spent is far above one product price", () => {
    const big = purchase({ spent: 1e12 });
    expect(saveHistory([big])).toBe(true);
    expect(loadHistory().purchases).toEqual([big]);
  });

  it("a large exported backup (over 1 MB) is accepted again by parseImport", () => {
    const many = Array.from({ length: 500 }, (_, i) =>
      purchase({
        id: `c${i}`,
        items: Array.from({ length: 12 }, (_, j) => ({ ...purchase().items[0], id: `p${j}`, name: "x".repeat(150) })),
      }),
    );
    saveHistory(many);
    const text = exportJson([]);
    expect(text.length).toBeGreaterThan(1_000_000);
    expect(text.length).toBeLessThan(MAX_IMPORT_BYTES);
    expect(parseImport(JSON.parse(text))?.history).toHaveLength(500);
  });
});

describe("parseHistory", () => {
  it("accepts the versioned format", () => {
    expect(parseHistory({ version: 1, purchases: [purchase()] })).toEqual([purchase()]);
  });

  it("rejects a file with any invalid purchase", () => {
    expect(parseHistory({ version: 1, purchases: [purchase(), { id: "x" }] })).toBeNull();
    expect(parseHistory({ version: 2, purchases: [] })).toBeNull();
    expect(parseHistory([])).toBeNull();
  });
});

describe("general backup with history", () => {
  const items = { version: 2, items: [] };

  it("parseImport leaves history out when the file has none", () => {
    expect(parseImport(items)).toEqual({ items: [], menu: null });
    expect(parseImport(items)?.history).toBeUndefined();
  });

  it("parseImport returns the history when it is valid", () => {
    const data = { ...items, history: { version: 1, purchases: [purchase()] } };
    expect(parseImport(data)?.history).toEqual([purchase()]);
  });

  it("parseImport rejects the file when its history is invalid", () => {
    expect(parseImport({ ...items, history: { version: 1, purchases: [{ id: "x" }] } })).toBeNull();
  });

  it("exportJson includes the saved history", () => {
    saveHistory([purchase()]);
    expect(JSON.parse(exportJson([])).history).toEqual({ version: 1, purchases: [purchase()] });
  });

  it("exportJson has no history field when there are no purchases", () => {
    expect(Object.keys(JSON.parse(exportJson([])))).not.toContain("history");
  });
});
