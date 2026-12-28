import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Item } from "@/lib/types";
import { setViewport } from "@/test-utils/viewport";
import ShoppingList from "./ShoppingList";

const KEY = "lista-mercado:items";
const HISTORY = "lista-mercado:history";

const item = (over: Partial<Item>): Item => ({
  id: "x",
  name: "Leche",
  emoji: "🥛",
  bought: false,
  amount: 1,
  unit: "und",
  note: "",
  price: null,
  priceMode: "unit",
  discount: null,
  paused: false,
  frequency: "Semanal",
  category: "Nevera",
  ...over,
});

const papa = item({ id: "p", name: "Papa", emoji: "🥔", amount: 2, unit: "kg", price: 3000, category: "Verduras" });
const leche = item({ id: "l", name: "Leche", price: 5000, priceMode: "total", frequency: "Quincenal", paused: true });
const arroz = item({ id: "a", name: "Arroz", emoji: "🍚", category: "Abarrotes", frequency: "Ocasional", paused: true });

const store = (items: Item[]) => localStorage.setItem(KEY, JSON.stringify({ version: 4, items }));
const saved = (): Item[] => JSON.parse(localStorage.getItem(KEY) ?? "null").items;
const nbsp = (text: string | null | undefined) => text?.replace(/\s/g, " ");
const summary = (label: string) =>
  nbsp(
    within(screen.getByRole("region", { name: "Resumen de gasto" })).getByRole("definition", { name: label })
      .textContent,
  );
const pausedButton = (n: number) => screen.getByRole("button", { name: `Pausados (${n})` });
const expand = (n: number) => fireEvent.click(pausedButton(n));
// Las tarjetas de Organizar: pantalla angosta y esa vista elegida.
const showCards = () => {
  setViewport("narrow");
  setView("Organizar");
};
const setView = (name: "Organizar" | "Modo compra") => fireEvent.click(screen.getByRole("button", { name }));

async function mount() {
  render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("pausar desde el detalle", () => {
  function openDetail(name: string) {
    fireEvent.click(screen.getByRole("button", { name }));
    return within(screen.getByRole("dialog", { name: `Detalle de ${name}` }));
  }

  it("el detalle tiene el interruptor 'No lo compro por ahora', apagado por defecto", async () => {
    store([papa]);
    await mount();
    const form = openDetail("Papa");
    expect(form.getByRole("switch", { name: "No lo compro por ahora" })).not.toBeChecked();
  });

  it("encender el interruptor y guardar persiste paused: true", async () => {
    store([papa]);
    await mount();
    const form = openDetail("Papa");
    fireEvent.click(form.getByRole("switch", { name: "No lo compro por ahora" }));
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0].paused).toBe(true);
  });

  it("pausar un producto comprado lo desmarca", async () => {
    store([{ ...papa, bought: true }]);
    await mount();
    const form = openDetail("Papa");
    fireEvent.click(form.getByRole("switch", { name: "No lo compro por ahora" }));
    expect(form.getByRole("button", { name: "Comprado" })).toBeDisabled();
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0]).toMatchObject({ paused: true, bought: false });
  });

  it("pausar no deja comprado un producto que otra pestaña marcó", async () => {
    store([papa]);
    await mount();
    const form = openDetail("Papa");
    store([{ ...papa, bought: true }]);
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
    });
    fireEvent.click(form.getByRole("switch", { name: "No lo compro por ahora" }));
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0]).toMatchObject({ paused: true, bought: false });
  });

  it("si otra pestaña pausa el producto, Guardar sin tocar el interruptor lo deja pausado con la nota", async () => {
    store([papa]);
    await mount();
    const form = openDetail("Papa");
    store([{ ...papa, paused: true }]);
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
    });
    fireEvent.change(form.getByLabelText("Nota (opcional)"), { target: { value: "criolla" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0]).toMatchObject({ paused: true, bought: false, note: "criolla" });
  });

  it("si otra pestaña reactiva el producto, Guardar sin tocar el interruptor lo deja activo", async () => {
    store([leche]);
    await mount();
    expand(1);
    const form = openDetail("Leche");
    store([{ ...leche, paused: false }]);
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
    });
    fireEvent.change(form.getByLabelText("Nota (opcional)"), { target: { value: "entera" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0]).toMatchObject({ paused: false, bought: false, note: "entera" });
  });

  it("reactivar un pausado lo deja con bought: false", async () => {
    store([leche]);
    await mount();
    expand(1);
    const form = openDetail("Leche");
    fireEvent.click(form.getByRole("switch", { name: "No lo compro por ahora" }));
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0]).toMatchObject({ paused: false, bought: false });
  });

  it("el interruptor cuenta como cambio sin guardar al cerrar", async () => {
    store([papa]);
    await mount();
    const form = openDetail("Papa");
    fireEvent.click(form.getByRole("switch", { name: "No lo compro por ahora" }));
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(form.getByRole("button", { name: "Cerrar" }));
    expect(confirm).toHaveBeenCalledWith("¿Descartar los cambios?");
    expect(saved()[0].paused).toBe(false);
  });

  it("reactivar desde la sección de pausados devuelve el producto a la lista", async () => {
    store([papa, leche]);
    await mount();
    expand(1);
    const form = openDetail("Leche");
    expect(form.getByRole("switch", { name: "No lo compro por ahora" })).toBeChecked();
    fireEvent.click(form.getByRole("switch", { name: "No lo compro por ahora" }));
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved().find((i) => i.id === "l")?.paused).toBe(false);
    expect(screen.queryByRole("button", { name: /^Pausados/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Leche" })).toBeInTheDocument();
  });
});

describe("sección Pausados", () => {
  it("sin pausados no hay sección", async () => {
    store([papa]);
    await mount();
    expect(screen.queryByRole("button", { name: /^Pausados/ })).not.toBeInTheDocument();
  });

  it("empieza plegada", async () => {
    store([papa, leche]);
    await mount();
    expect(pausedButton(1)).toHaveAttribute("aria-expanded", "false");
  });

  it("plegada, no muestra los pausados", async () => {
    store([papa, leche]);
    await mount();
    expect(screen.queryByRole("button", { name: "Leche" })).not.toBeInTheDocument();
  });

  it("los pausados no salen en la lista principal", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
    expand(1);
    const [main] = screen.getAllByRole("table");
    expect(within(main).getByRole("button", { name: "Papa" })).toBeInTheDocument();
    expect(within(main).queryByRole("button", { name: "Leche" })).not.toBeInTheDocument();
  });

  it("al tocarla se despliega y muestra los pausados", async () => {
    store([papa, leche]);
    await mount();
    expand(1);
    expect(pausedButton(1)).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Leche" })).toBeInTheDocument();
  });

  it("al volver a tocarla se pliega y oculta los pausados", async () => {
    store([papa, leche]);
    await mount();
    expand(1);
    expand(1);
    expect(pausedButton(1)).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: "Leche" })).not.toBeInTheDocument();
  });

  it("el número cuenta los pausados", async () => {
    store([papa, leche, arroz]);
    await mount();
    expect(pausedButton(2)).toBeInTheDocument();
  });

  it("en tabla, el pausado no tiene casilla de comprado", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
    expand(1);
    expect(screen.queryByRole("checkbox", { name: "Comprado: Leche" })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Comprado: Papa" })).toBeInTheDocument();
  });

  async function mountPausedIn(show: () => void) {
    store([papa, leche]);
    await mount();
    show();
    expand(1);
  }
  const showShop = () => setView("Modo compra");

  it.each([
    ["Organizar en pantalla angosta", showCards],
    ["Modo compra", showShop],
  ])("en %s, el pausado no tiene botón ✓", async (_name, show) => {
    await mountPausedIn(show);
    expect(screen.queryByRole("button", { name: "Comprado: Leche" })).not.toBeInTheDocument();
  });

  it.each([
    ["Organizar en pantalla angosta", showCards],
    ["Modo compra", showShop],
  ])("en %s, tocar el pausado abre su detalle", async (_name, show) => {
    await mountPausedIn(show);
    fireEvent.click(screen.getByRole("button", { name: "Leche" }));
    expect(screen.getByRole("dialog", { name: "Detalle de Leche" })).toBeInTheDocument();
  });

  it("en Organizar, los pausados usan tabla desde 640 px y tarjetas por debajo", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
    expand(1);
    const section = pausedButton(1).parentElement!;
    expect(section.querySelector("div[class~='max-sm:hidden'] table")).not.toBeNull();
    expect(section.querySelector("div[class~='sm:hidden'] > ul")).not.toBeNull();
  });

  it("las dos tablas usan columnas fijas para alinearse en escritorio", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
    expand(1);
    const tables = screen.getAllByRole("table");
    expect(tables).toHaveLength(2);
    for (const table of tables) expect(table).toHaveClass("table-fixed");
  });

  it("las dos tablas declaran los mismos anchos de columna", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
    expand(1);
    const widths = screen
      .getAllByRole("table")
      .map((table) => [...table.querySelectorAll("col")].map((col) => col.className));
    expect(widths[0]).toHaveLength(7);
    expect(widths[1]).toEqual(widths[0]);
  });

  it("la tabla sigue desplazándose en horizontal en anchos intermedios", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
    expand(1);
    for (const table of screen.getAllByRole("table")) {
      expect(table.parentElement).toHaveClass("overflow-x-auto");
      expect(table.className).toMatch(/min-w-\[/);
    }
  });

  it("con todos pausados no dice que los filtros no encuentran nada", async () => {
    store([leche]);
    await mount();
    expect(screen.getByText("Todos los productos están pausados.")).toBeInTheDocument();
    expect(pausedButton(1)).toBeInTheDocument();
  });
});

describe("pausados fuera de las cuentas", () => {
  it("no suman a gastado, por comprar ni total", async () => {
    store([{ ...papa, bought: true }, item({ id: "m", name: "Maíz", price: 1000, priceMode: "total" }), leche]);
    await mount();
    expect(summary("Gastado")).toBe("$ 6.000");
    expect(summary("Por comprar")).toBe("$ 1.000");
    expect(summary("Total lista")).toBe("$ 7.000");
  });

  it("no cuentan como producto visible ni por comprar", async () => {
    store([papa, leche]);
    await mount();
    expect(screen.getByText(/1 de 1 productos visibles · 1 por comprar/)).toBeInTheDocument();
  });

  it("el progreso del modo compra no los cuenta", async () => {
    store([{ ...papa, bought: true }, leche]);
    await mount();
    setView("Modo compra");
    expect(screen.getByRole("progressbar", { name: "Productos comprados" })).toHaveAttribute("aria-valuemax", "1");
    expect(screen.getByText("1/1")).toBeInTheDocument();
  });

  it("no cuentan en el resumen móvil", async () => {
    store([{ ...papa, bought: true }, leche]);
    await mount();
    expect(screen.getByText(/\$ 6\.000 gastado · \$ 0 falta · 1\/1/, { normalizer: (t) => nbsp(t) ?? "" })).toBeInTheDocument();
  });

  it("Desmarcar todos no cuenta un pausado, que ya carga desmarcado", async () => {
    store([{ ...papa, bought: true }, { ...leche, bought: true }]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(confirm).toHaveBeenCalledWith("¿Desmarcar 1 producto comprado?");
    expect(saved().map((i) => [i.id, i.bought])).toEqual([
      ["p", false],
      ["l", false],
    ]);
  });

  it("Guardar compra de hoy no incluye pausados", async () => {
    store([{ ...papa, bought: true }, { ...leche, bought: true }]);
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Guardar compra de hoy" }));
    const [purchase] = JSON.parse(localStorage.getItem(HISTORY) ?? "null").purchases;
    expect(purchase.items.map((i: { id: string }) => i.id)).toEqual(["p"]);
    expect(purchase.spent).toBe(6000);
  });

  it("Guardar compra de hoy sigue deshabilitado si lo único comprado está pausado", async () => {
    store([papa, { ...leche, bought: true }]);
    await mount();
    expect(screen.getByRole("button", { name: "Guardar compra de hoy" })).toBeDisabled();
  });

  it("el JSON descargado conserva los pausados", async () => {
    store([papa, leche]);
    const blobs: Blob[] = [];
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: (b: Blob) => (blobs.push(b), "blob:x") });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: () => {} });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Guardar copia de seguridad" }));
    const data = JSON.parse(await blobs[0].text());
    expect(data.version).toBe(4);
    expect(data.items.map((i: Item) => [i.id, i.paused])).toEqual([
      ["p", false],
      ["l", true],
    ]);
  });
});

describe("filtros sobre pausados", () => {
  const search = (value: string) => fireEvent.change(screen.getByLabelText("Buscar"), { target: { value } });

  it("la búsqueda también filtra los pausados", async () => {
    store([papa, leche, arroz]);
    await mount();
    search("arr");
    expect(pausedButton(1)).toBeInTheDocument();
    expand(1);
    expect(screen.getByRole("button", { name: "Arroz" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Leche" })).not.toBeInTheDocument();
  });

  it("la categoría también filtra los pausados", async () => {
    store([papa, leche, arroz]);
    await mount();
    fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: "Nevera" } });
    expect(pausedButton(1)).toBeInTheDocument();
    expand(1);
    expect(screen.getByRole("button", { name: "Leche" })).toBeInTheDocument();
  });

  it("la frecuencia también filtra los pausados", async () => {
    store([papa, leche, arroz]);
    await mount();
    fireEvent.click(within(screen.getByRole("group", { name: "Frecuencia" })).getByRole("checkbox", { name: "De vez en cuando" }));
    expand(1);
    expect(screen.getByRole("button", { name: "Arroz" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Leche" })).not.toBeInTheDocument();
  });

  it("si el filtro no deja pausados, la sección no se muestra", async () => {
    store([papa, leche]);
    await mount();
    search("papa");
    expect(screen.queryByRole("button", { name: /^Pausados/ })).not.toBeInTheDocument();
  });

  it("'Ocultar comprados' no oculta los pausados", async () => {
    store([papa, { ...leche, bought: true }]);
    await mount();
    fireEvent.click(screen.getByRole("checkbox", { name: "Ocultar comprados" }));
    expect(pausedButton(1)).toBeInTheDocument();
  });

  it("los pausados no suman a 'Filtros'", async () => {
    store([papa, leche]);
    await mount();
    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();
  });
});

describe("cargar un JSON v2", () => {
  it("lo importa con los productos activos", async () => {
    const { paused: _paused, ...v2 } = papa;
    void _paused;
    store([]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const file = new File([JSON.stringify({ version: 2, items: [v2] })], "lista.json", { type: "application/json" });
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Archivo JSON"), { target: { files: [file] } });
    });
    expect(screen.getByRole("button", { name: "Papa" })).toBeInTheDocument();
    expect(saved()).toEqual([{ ...papa, category: "Frutas y verduras" }]);
  });
});
