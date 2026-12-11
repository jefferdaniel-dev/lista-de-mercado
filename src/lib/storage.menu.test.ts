import { DEFAULT_CATEGORIES } from "./categories";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyMenu, withMeal } from "./menu";
import { backupMenu, exportJson, loadMenu, loadMenuWeek, saveMenuWeek, parseImport, parseMenu, saveMenu } from "./storage";

const KEY = "lista-mercado:menu";
const BACKUP = "lista-mercado:menu-backup:";
const backups = () => Object.keys(localStorage).filter((k) => k.startsWith(BACKUP));
const planned = withMeal(emptyMenu(), 1, 2, 3, { adult: "Sopa", baby: "Puré" });

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("menu storage", () => {
  it("returns an empty menu when nothing is saved", () => {
    expect(loadMenu()).toEqual({ menu: emptyMenu(), canSave: true });
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("saves and loads the menu with its own version", () => {
    expect(saveMenu(planned)).toBe(true);
    expect(JSON.parse(localStorage.getItem(KEY) ?? "null").version).toBe(1);
    expect(loadMenu()).toEqual({ menu: planned, canSave: true });
  });

  it("backs up corrupt JSON and keeps an empty menu", () => {
    localStorage.setItem(KEY, "{no es json");
    expect(loadMenu()).toEqual({ menu: emptyMenu(), canSave: true });
    expect(backups().map((k) => localStorage.getItem(k))).toEqual(["{no es json"]);
    expect(localStorage.getItem(KEY)).toBe("{no es json");
  });

  it("keeps the valid meals, drops extra fields and backs up the original", () => {
    const raw = JSON.parse(JSON.stringify({ version: 1, weeks: planned }));
    raw.weeks[0][0][0] = { adult: "Arepa", baby: "", extra: 1 };
    raw.weeks[0][0][1] = { adult: 5, baby: "" };
    const text = JSON.stringify(raw);
    localStorage.setItem(KEY, text);
    const { menu, canSave } = loadMenu();
    expect(canSave).toBe(true);
    expect(menu[0][0][0]).toEqual({ adult: "Arepa", baby: "" });
    expect(menu[0][0][1]).toEqual({ adult: "", baby: "" });
    expect(menu[1][2][3]).toEqual({ adult: "Sopa", baby: "Puré" });
    expect(backups().map((k) => localStorage.getItem(k))).toEqual([text]);
  });

  it("rejects dishes over 200 characters", () => {
    const raw = JSON.parse(JSON.stringify({ version: 1, weeks: emptyMenu() }));
    raw.weeks[0][0][0] = { adult: "a".repeat(201), baby: "" };
    raw.weeks[0][0][1] = { adult: "a".repeat(200), baby: "" };
    localStorage.setItem(KEY, JSON.stringify(raw));
    const { menu } = loadMenu();
    expect(menu[0][0][0].adult).toBe("");
    expect(menu[0][0][1].adult).toHaveLength(200);
  });

  it("does not overwrite unreadable data when the backup fails", () => {
    localStorage.setItem(KEY, "{no es json");
    const set = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, k, v) {
      if (k.startsWith(BACKUP)) throw new Error("full");
      set.call(this, k, v);
    });
    expect(loadMenu().canSave).toBe(false);
  });

  it("reports a failed save", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(saveMenu(planned)).toBe(false);
  });
});

type RawMenu = { version: number; weeks: Record<string, unknown>[][][] };

describe("parseMenu", () => {
  const file = (): RawMenu => JSON.parse(JSON.stringify({ version: 1, weeks: planned }));

  it("accepts a valid menu", () => {
    expect(parseMenu(file())).toEqual(planned);
  });

  it("rebuilds meals with only adult and baby", () => {
    const raw = file();
    raw.weeks[0][0][0] = { adult: "Arepa", baby: "", extra: 1 };
    expect(parseMenu(raw)?.[0][0][0]).toEqual({ adult: "Arepa", baby: "" });
  });

  it.each([
    ["wrong version", (m: RawMenu) => { m.version = 2; }],
    ["a missing week", (m: RawMenu) => { m.weeks.pop(); }],
    ["a missing day", (m: RawMenu) => { m.weeks[0].pop(); }],
    ["a missing meal", (m: RawMenu) => { m.weeks[0][0].pop(); }],
    ["a non-text dish", (m: RawMenu) => { m.weeks[0][0][0].adult = 5; }],
    ["a dish over 200 characters", (m: RawMenu) => { m.weeks[0][0][0].baby = "a".repeat(201); }],
  ])("rejects %s", (_name, mutate) => {
    const raw = file();
    mutate(raw);
    expect(parseMenu(raw)).toBeNull();
  });

  it("rejects non-objects", () => {
    expect(parseMenu(null)).toBeNull();
    expect(parseMenu([])).toBeNull();
  });
});

describe("backupMenu", () => {
  it("stores the menu in a backup key", () => {
    expect(backupMenu(planned)).toBe(true);
    expect(backups().map((k) => JSON.parse(localStorage.getItem(k) ?? "null"))).toEqual([
      { version: 1, weeks: planned },
    ]);
  });
});

describe("parseImport", () => {
  const items = { version: 2, items: [] };

  it("returns a null menu when the file has none", () => {
    expect(parseImport(items)).toEqual({ items: [], menu: null });
  });

  it("returns the menu when it is valid", () => {
    expect(parseImport({ ...items, menu: { version: 1, weeks: planned } })).toEqual({
      items: [],
      menu: planned,
    });
  });

  it("returns null when the menu is invalid", () => {
    expect(parseImport({ ...items, menu: { version: 1, weeks: [] } })).toBeNull();
  });

  it("returns null when the menu is null", () => {
    expect(parseImport({ ...items, menu: null })).toBeNull();
  });
});

describe("exportJson", () => {
  it("includes the items and the saved menu", () => {
    saveMenu(planned);
    expect(JSON.parse(exportJson([]))).toEqual({
      version: 4,
      items: [],
      menu: { version: 1, weeks: planned },
      categories: { version: 1, categories: DEFAULT_CATEGORIES },
    });
  });
});

describe("menu week storage", () => {
  it("defaults to week 1 when nothing is saved", () => {
    expect(loadMenuWeek()).toBe(0);
  });

  it("saves and loads the chosen week under its own key", () => {
    saveMenuWeek(1);
    expect(localStorage.getItem("lista-mercado:menu-week")).toBe("1");
    expect(loadMenuWeek()).toBe(1);
  });

  it.each(["7", "-1", "1.5", "\"1\"", "null", "{oops"])("treats %s as week 1", (raw) => {
    localStorage.setItem("lista-mercado:menu-week", raw);
    expect(loadMenuWeek()).toBe(0);
  });
});
