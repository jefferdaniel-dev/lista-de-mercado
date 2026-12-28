import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Purchase } from "@/lib/types";
import PurchaseHistory from "./PurchaseHistory";
import SectionNav from "./SectionNav";

const KEY = "lista-mercado:history";
const BACKUP = "lista-mercado:history-backup:";
const nbsp = (text: string | null | undefined) => text?.replace(/\s/g, " ");

const line = (over: Partial<Purchase["items"][number]> = {}): Purchase["items"][number] => ({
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
  ...over,
});

const march: Purchase = {
  id: "a",
  date: "2026-11-03",
  items: [line()],
  spent: 6000,
};
const december: Purchase = {
  id: "b",
  date: "2026-12-08",
  items: [
    line({ id: "l", name: "Leche", emoji: "🥛", amount: 1, unit: "und", price: 5000, priceMode: "total", total: 5000 }),
    line({ id: "s", name: "Sal", emoji: "🧂", price: null, total: null }),
  ],
  spent: 5000,
};

const store = (purchases: unknown[]) =>
  localStorage.setItem(KEY, JSON.stringify({ version: 2, purchases }));
const stored = (): Purchase[] => JSON.parse(localStorage.getItem(KEY) ?? "null").purchases;

async function mount() {
  render(<PurchaseHistory />);
  await screen.findByRole("heading", { name: "Historial de compras" });
}

const urlApi = {
  createObjectURL: Object.getOwnPropertyDescriptor(URL, "createObjectURL"),
  revokeObjectURL: Object.getOwnPropertyDescriptor(URL, "revokeObjectURL"),
};

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const [key, d] of Object.entries(urlApi)) {
    if (d) Object.defineProperty(URL, key, d);
    else Reflect.deleteProperty(URL, key);
  }
});

describe("navegación", () => {
  it("la pestaña Historial marca la página actual", () => {
    render(<SectionNav current="historial" />);
    expect(screen.getByRole("link", { name: /Historial/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /Historial/ })).toHaveAttribute("href", "/historial");
    expect(screen.getByRole("link", { name: /Mercado/ })).not.toHaveAttribute("aria-current");
  });

  it("la página de historial marca Historial en la navegación", async () => {
    await mount();
    expect(screen.getByRole("link", { name: /Historial/ })).toHaveAttribute("aria-current", "page");
  });
});

describe("historial vacío", () => {
  it("explica cómo guardar una compra y no ofrece descargar", async () => {
    await mount();
    expect(screen.getByText(/Terminar y guardar compra/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Descargar historial" })).not.toBeInTheDocument();
  });
});

describe("lista de compras", () => {
  it("va de la más reciente a la más antigua con fecha, productos y gasto", async () => {
    store([march, december]);
    await mount();
    const rows = screen.getAllByRole("listitem").map((li) => nbsp(li.textContent));
    expect(rows[0]).toContain("8 de diciembre de 2026");
    expect(rows[0]).toContain("2 productos");
    expect(rows[0]).toContain("$ 5.000");
    expect(rows[1]).toContain("3 de noviembre de 2026");
    expect(rows[1]).toContain("1 producto");
  });

  it("con la misma fecha, la última guardada va primero", async () => {
    store([{ ...march, id: "x", date: "2026-12-08" }, { ...december, id: "y" }]);
    await mount();
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("2 productos");
  });

  it("el detalle se despliega con sus productos y precios", async () => {
    store([december]);
    await mount();
    const toggle = screen.getByRole("button", { name: /^8 de diciembre de 2026/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Leche")).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const row = screen.getByText("Leche").closest("li")!;
    expect(nbsp(row.textContent)).toContain("$ 5.000");
    expect(nbsp(screen.getByText("Sal").closest("li")!.textContent)).toContain("Sin precio");
  });

  it("al plegar vuelve a ocultar el detalle", async () => {
    store([december]);
    await mount();
    const toggle = screen.getByRole("button", { name: /^8 de diciembre de 2026/ });
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    expect(screen.queryByText("Leche")).not.toBeInTheDocument();
  });
});

describe("borrar una compra", () => {
  it("la etiqueta del botón incluye fecha, productos y gasto", async () => {
    store([march, december]);
    await mount();
    expect(
      screen.getByRole("button", { name: (n) => nbsp(n) === "Borrar la compra del 8 de diciembre de 2026 (2 productos, $ 5.000)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: (n) => nbsp(n) === "Borrar la compra del 3 de noviembre de 2026 (1 producto, $ 6.000)" }),
    ).toBeInTheDocument();
  });

  it("confirma con la fecha, respalda y borra", async () => {
    store([march, december]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getAllByRole("button", { name: /Borrar/ })[0]);
    expect(nbsp(confirm.mock.calls[0][0])).toBe("¿Borrar la compra del 8 de diciembre de 2026 (2 productos, $ 5.000)?");
    expect(stored().map((p) => p.id)).toEqual(["a"]);
    const backup = Object.keys(localStorage).find((k) => k.startsWith(BACKUP));
    expect(JSON.parse(localStorage.getItem(backup!) ?? "null").purchases.map((p: Purchase) => p.id)).toEqual(["b"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("no pisa una compra guardada por fuera mientras la página estaba abierta", async () => {
    store([march, december]);
    await mount();
    const outside = { ...march, id: "fuera", date: "2026-12-09" };
    store([march, december, outside]);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getAllByRole("button", { name: /Borrar/ })[1]);
    expect(stored().map((p) => p.id)).toEqual(["b", "fuera"]);
  });

  it("si el guardado falla, no cambia la lista en pantalla", async () => {
    store([march, december]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
      if (key === KEY) throw new Error("cuota");
      return setItem.call(this, key, value);
    });
    fireEvent.click(screen.getAllByRole("button", { name: /Borrar/ })[0]);
    expect(screen.getByRole("alert")).toHaveTextContent(/No se pudo guardar/);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("si se cancela, no cambia nada", async () => {
    store([march, december]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getAllByRole("button", { name: /Borrar/ })[0]);
    expect(stored()).toHaveLength(2);
    expect(Object.keys(localStorage).some((k) => k.startsWith(BACKUP))).toBe(false);
  });

  it("si el respaldo falla, no borra", async () => {
    store([march]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
      if (key.startsWith(BACKUP)) throw new Error("cuota");
      return setItem.call(this, key, value);
    });
    fireEvent.click(screen.getByRole("button", { name: /Borrar/ }));
    expect(stored()).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveTextContent(/No se pudo respaldar/);
  });
});

describe("descargar historial", () => {
  it("baja un JSON con todas las compras", async () => {
    store([march, december]);
    let blob: Blob | undefined;
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: (b: Blob) => ((blob = b), "blob:historial"),
    });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Descargar historial" }));
    expect(JSON.parse(await blob!.text())).toEqual({ version: 2, purchases: [march, december] });
  });
});

describe("descargar lo guardado", () => {
  it("relee el historial: incluye una compra guardada por otra pestaña", async () => {
    store([march]);
    let blob: Blob | undefined;
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: (b: Blob) => ((blob = b), "blob:historial"),
    });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await mount();
    store([march, december]);
    fireEvent.click(screen.getByRole("button", { name: "Descargar historial" }));
    expect(JSON.parse(await blob!.text()).purchases).toEqual([march, december]);
  });
});

describe("datos dañados", () => {
  it("conserva las compras válidas y respalda el original", async () => {
    const text = JSON.stringify({ version: 2, purchases: [december, { id: "x" }] });
    localStorage.setItem(KEY, text);
    await mount();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    const backup = Object.keys(localStorage).find((k) => k.startsWith(BACKUP));
    expect(localStorage.getItem(backup!)).toBe(text);
    expect(within(screen.getByRole("main")).queryByRole("alert")).not.toBeInTheDocument();
  });

  it("si no se pudo respaldar, avisa y no deja borrar", async () => {
    localStorage.setItem(KEY, "{no es json");
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
      if (key.startsWith(BACKUP)) throw new Error("cuota");
      return setItem.call(this, key, value);
    });
    await mount();
    expect(screen.getByRole("alert")).toHaveTextContent(/No se pudo respaldar/);
  });
});

describe("aviso al descargar", () => {
  function stubDownload() {
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: () => "blob:historial" });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  }

  it("dice cuántas compras bajó y cómo restaurarlas", async () => {
    store([march, december]);
    stubDownload();
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Descargar historial" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Historial descargado: 2 compras. Para restaurarlo, usa Restaurar copia en Mercado.",
    );
  });

  it("usa el singular con una sola compra", async () => {
    store([march]);
    stubDownload();
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Descargar historial" }));
    expect(screen.getByRole("status")).toHaveTextContent("Historial descargado: 1 compra. Para");
  });
});

describe("ids de producto repetidos en una compra", () => {
  it("se conserva y se muestra completa sin claves duplicadas", async () => {
    const twice: Purchase = {
      ...march,
      items: [line({ name: "Papa A" }), line({ name: "Papa B" })],
    };
    store([twice]);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await mount();
    fireEvent.click(screen.getByRole("button", { name: /^3 de noviembre/ }));
    expect(screen.getByText(/Papa A/)).toBeInTheDocument();
    expect(screen.getByText(/Papa B/)).toBeInTheDocument();
    expect(error).not.toHaveBeenCalled();
  });
});

describe("volver con Atrás/Adelante a una página de la caché", () => {
  it("relee el historial guardado sin escribir", async () => {
    store([march]);
    await mount();
    store([march, december]);
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    act(() => {
      window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    });
    expect(screen.getByRole("button", { name: /^8 de diciembre/ })).toBeInTheDocument();
    expect(setItem).not.toHaveBeenCalled();
  });
});
