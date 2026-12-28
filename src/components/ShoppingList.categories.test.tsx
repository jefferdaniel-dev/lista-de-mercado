import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_CATEGORIES } from "@/lib/categories";
import type { Item } from "@/lib/types";
import { setViewport } from "@/test-utils/viewport";
import ShoppingList from "./ShoppingList";

const ITEMS = "lista-mercado:items";
const CATS = "lista-mercado:categories";
const FILTERS = "lista-mercado:filters";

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
  category: "Lácteos y huevos",
  ...over,
});

const leche = item({ id: "l", name: "Leche" });
const pan = item({ id: "p", name: "Pan", emoji: "🍞", category: "Panadería" });
const queso = item({ id: "q", name: "Queso", emoji: "🧀" });

const store = (items: unknown[], version = 4) => localStorage.setItem(ITEMS, JSON.stringify({ version, items }));
const savedItems = (): Item[] => JSON.parse(localStorage.getItem(ITEMS) ?? "null").items;
const savedCategories = (): string[] => JSON.parse(localStorage.getItem(CATS) ?? "null").categories;

async function mount() {
  render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
}

const optionsOf = (select: HTMLElement) => within(select).getAllByRole("option").map((o) => o.textContent);
const openPanel = () => {
  fireEvent.click(screen.getByRole("button", { name: "Categorías" }));
  return within(screen.getByRole("dialog", { name: "Categorías" }));
};
const newOption = (detail: ReturnType<typeof within>) =>
  (detail.getByRole("option", { name: "+ Nueva categoría" }) as HTMLOptionElement).value;
const openNew = () => {
  fireEvent.click(screen.getAllByRole("button", { name: /Agregar producto/ })[0]);
  return within(screen.getByRole("dialog", { name: "Agregar producto" }));
};

beforeEach(() => {
  setViewport("wide");
  localStorage.clear();
  store([leche, pan, queso]);
});
afterEach(() => vi.restoreAllMocks());

describe("categorías en la lista", () => {
  it("el filtro ofrece las de fábrica en su orden", async () => {
    await mount();
    expect(optionsOf(screen.getByLabelText("Categoría"))).toEqual(["Categoría: todas", ...DEFAULT_CATEGORIES]);
  });

  it("una lista v3 se migra: nombres nuevos, Nevera al final con sus productos y copia antes", async () => {
    const raw = JSON.stringify({
      version: 3,
      items: [
        item({ id: "a", name: "Arroz", category: "Abarrotes" }),
        item({ id: "v", name: "Zanahoria", category: "Verduras" }),
        item({ id: "n", name: "Yogur", category: "Nevera" }),
      ],
    });
    localStorage.setItem(ITEMS, raw);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Organizar" }));
    const table = within(screen.getByRole("table"));
    expect(table.getByText("Despensa")).toBeInTheDocument();
    expect(table.getByText("Frutas y verduras")).toBeInTheDocument();
    expect(table.getByText("Nevera")).toBeInTheDocument();
    expect(optionsOf(screen.getByLabelText("Categoría")).at(-1)).toBe("Nevera");
    const backups = Object.keys(localStorage).filter((k) => k.startsWith("lista-mercado:items-backup:"));
    expect(backups.map((k) => localStorage.getItem(k))).toEqual([raw]);
  });

  it("muestra las categorías nuevas en las tarjetas y en Modo compra", async () => {
    setViewport("narrow");
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Organizar" }));
    expect(screen.getAllByText("Panadería").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Modo compra" }));
    expect(screen.getAllByText("Panadería").length).toBeGreaterThan(0);
  });

  it("un filtro guardado con un nombre viejo se convierte", async () => {
    store([item({ id: "a", name: "Arroz", category: "Despensa" })], 4);
    localStorage.setItem(FILTERS, JSON.stringify({ search: "", hideBought: false, category: "Abarrotes", frequency: [] }));
    await mount();
    expect(screen.getByLabelText("Categoría")).toHaveValue("Despensa");
  });
});

describe("panel Categorías", () => {
  it("se abre desde el menú ⋯ en pantallas angostas y devuelve el foco al cerrar", async () => {
    setViewport("narrow");
    await mount();
    const more = screen.getByRole("button", { name: "Más acciones" });
    fireEvent.click(more);
    fireEvent.click(within(document.getElementById(more.getAttribute("aria-controls")!)!).getByRole("button", { name: "Categorías" }));
    expect(screen.getByRole("dialog", { name: "Categorías" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Categorías" }), { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Categorías" })).not.toBeInTheDocument();
    expect(more).toHaveFocus();
  });

  it("agrega una categoría y queda guardada con su orden", async () => {
    await mount();
    const panel = openPanel();
    fireEvent.change(panel.getByLabelText("Nueva categoría"), { target: { value: "Snacks" } });
    fireEvent.click(panel.getByRole("button", { name: "Agregar" }));
    expect(savedCategories()).toEqual([...DEFAULT_CATEGORIES, "Snacks"]);
    expect(optionsOf(screen.getByLabelText("Categoría")).at(-1)).toBe("Snacks");
  });

  it("renombrar cambia la categoría de sus productos, guarda y ajusta el filtro activo", async () => {
    await mount();
    fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: "Lácteos y huevos" } });
    const panel = openPanel();
    fireEvent.click(panel.getByRole("button", { name: "Renombrar Lácteos y huevos" }));
    const field = panel.getByLabelText("Nuevo nombre de Lácteos y huevos");
    fireEvent.change(field, { target: { value: "Lácteos" } });
    fireEvent.click(panel.getByRole("button", { name: "Guardar nombre" }));
    expect(savedItems().filter((i) => i.category === "Lácteos").map((i) => i.id)).toEqual(["l", "q"]);
    expect(savedCategories()[2]).toBe("Lácteos");
    expect(screen.getByLabelText("Categoría")).toHaveValue("Lácteos");
    expect(JSON.parse(localStorage.getItem(FILTERS)!).category).toBe("Lácteos");
  });

  it("subir y bajar cambian el orden del filtro", async () => {
    await mount();
    const panel = openPanel();
    fireEvent.click(panel.getByRole("button", { name: "Bajar Frutas y verduras" }));
    expect(savedCategories().slice(0, 2)).toEqual(["Carnes y pescado", "Frutas y verduras"]);
    expect(optionsOf(screen.getByLabelText("Categoría")).slice(1, 3)).toEqual(["Carnes y pescado", "Frutas y verduras"]);
  });

  it("eliminar con productos pide destino, mueve y guarda", async () => {
    await mount();
    const panel = openPanel();
    fireEvent.click(panel.getByRole("button", { name: "Eliminar Lácteos y huevos" }));
    fireEvent.change(panel.getByLabelText("2 productos pasan a…"), { target: { value: "Despensa" } });
    fireEvent.click(panel.getByRole("button", { name: "Mover y eliminar" }));
    expect(savedItems().map((i) => i.category)).toEqual(["Despensa", "Panadería", "Despensa"]);
    expect(savedCategories()).not.toContain("Lácteos y huevos");
  });

  it("eliminar la categoría del filtro activo lo deja en todas", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Organizar" }));
    fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: "Panadería" } });
    const panel = openPanel();
    fireEvent.click(panel.getByRole("button", { name: "Eliminar Panadería" }));
    fireEvent.click(panel.getByRole("button", { name: "Mover y eliminar" }));
    expect(screen.getByLabelText("Categoría")).toHaveValue("");
    expect(screen.getByRole("table")).toHaveTextContent("Pan");
  });

  it("eliminar una vacía no pide destino", async () => {
    await mount();
    const panel = openPanel();
    fireEvent.click(panel.getByRole("button", { name: "Eliminar Mascotas" }));
    expect(panel.queryByRole("button", { name: "Mover y eliminar" })).not.toBeInTheDocument();
    expect(savedCategories()).not.toContain("Mascotas");
    expect(savedItems()).toHaveLength(3);
  });
});

describe("el historial no cambia al editar categorías", () => {
  const HISTORY = "lista-mercado:history";
  const seedHistory = () => {
    const raw = JSON.stringify({
      version: 2,
      purchases: [
        {
          id: "h",
          date: "2026-12-01",
          spent: 0,
          items: [{ id: "l", name: "Leche", emoji: "🥛", category: "Lácteos y huevos", amount: 1, unit: "und", price: null, priceMode: "unit", discount: null, total: null }],
        },
      ],
    });
    localStorage.setItem(HISTORY, raw);
    return raw;
  };

  it("renombrar y eliminar dejan lista-mercado:history idéntico", async () => {
    const raw = seedHistory();
    await mount();
    const panel = openPanel();
    fireEvent.click(panel.getByRole("button", { name: "Renombrar Lácteos y huevos" }));
    fireEvent.change(panel.getByLabelText("Nuevo nombre de Lácteos y huevos"), { target: { value: "Lácteos" } });
    fireEvent.click(panel.getByRole("button", { name: "Guardar nombre" }));
    expect(localStorage.getItem(HISTORY)).toBe(raw);
    fireEvent.click(panel.getByRole("button", { name: "Eliminar Lácteos" }));
    fireEvent.click(panel.getByRole("button", { name: "Mover y eliminar" }));
    expect(localStorage.getItem(HISTORY)).toBe(raw);
    expect(Object.keys(localStorage).filter((k) => k.startsWith("lista-mercado:history-backup:"))).toEqual([]);
  });
});

describe("categoría en el detalle", () => {
  it("un producto nuevo empieza en Otros y el selector lista en orden y termina en + Nueva categoría", () => {
    return mount().then(() => {
      const detail = openNew();
      const select = detail.getByLabelText("Categoría");
      expect(select).toHaveValue("Otros");
      expect(optionsOf(select)).toEqual([...DEFAULT_CATEGORIES, "+ Nueva categoría"]);
    });
  });

  it("empieza en la primera si Otros no existe", async () => {
    localStorage.setItem(CATS, JSON.stringify({ version: 1, categories: ["Zeta", "Alfa"] }));
    store([item({ category: "Zeta" })]);
    await mount();
    expect(openNew().getByLabelText("Categoría")).toHaveValue("Zeta");
  });

  it("+ Nueva categoría crea una, la deja elegida y la guarda", async () => {
    await mount();
    const detail = openNew();
    fireEvent.change(detail.getByLabelText("Categoría"), { target: { value: newOption(detail) } });
    fireEvent.change(detail.getByLabelText("Nombre de la nueva categoría"), { target: { value: "Snacks" } });
    fireEvent.click(detail.getByRole("button", { name: "Crear categoría" }));
    expect(detail.getByLabelText("Categoría")).toHaveValue("Snacks");
    fireEvent.change(detail.getByLabelText("Nombre"), { target: { value: "Papas" } });
    fireEvent.click(detail.getByRole("button", { name: "Guardar" }));
    expect(savedCategories()).toContain("Snacks");
    expect(savedItems().find((i) => i.name === "Papas")?.category).toBe("Snacks");
  });

  it("muestra el error si la nueva categoría está repetida", async () => {
    await mount();
    const detail = openNew();
    fireEvent.change(detail.getByLabelText("Categoría"), { target: { value: newOption(detail) } });
    fireEvent.change(detail.getByLabelText("Nombre de la nueva categoría"), { target: { value: "bebidas" } });
    fireEvent.click(detail.getByRole("button", { name: "Crear categoría" }));
    expect(detail.getByRole("alert")).toHaveTextContent(/ya existe/i);
    expect(detail.getByLabelText("Nombre de la nueva categoría")).toHaveAccessibleDescription(/ya existe/i);
  });
});

describe("respaldo JSON con categorías", () => {
  const loadFile = async (content: string) => {
    const file = new File([content], "lista.json", { type: "application/json" });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Archivo JSON"), { target: { files: [file] } });
    });
  };

  it("un respaldo antiguo carga con nombres nuevos y sigue sin lista de categorías", async () => {
    await mount();
    await loadFile(JSON.stringify({ version: 3, items: [item({ id: "a", name: "Arroz", category: "Abarrotes" })] }));
    expect(savedItems()[0].category).toBe("Despensa");
    fireEvent.click(screen.getByRole("button", { name: "Organizar" }));
    expect(screen.getByRole("table")).toHaveTextContent("Despensa");
  });

  it("un respaldo con lista de categorías la reemplaza (con copia de la actual) y suma las usadas", async () => {
    await mount();
    await loadFile(
      JSON.stringify({
        version: 4,
        items: [item({ id: "a", name: "Arroz", category: "Granos" })],
        categories: { version: 1, categories: ["Zeta", "Alfa"] },
      }),
    );
    expect(savedCategories()).toEqual(["Zeta", "Alfa", "Granos"]);
    const backups = Object.keys(localStorage).filter((k) => k.startsWith("lista-mercado:categories-backup:"));
    expect(backups).toHaveLength(1);
  });

  it("una categoría usada que falta en la lista guardada se agrega sola", async () => {
    localStorage.setItem(CATS, JSON.stringify({ version: 1, categories: ["Alfa"] }));
    store([item({ category: "Alfa" }), item({ id: "z", name: "Zumo", category: "Nevera" })]);
    await mount();
    expect(optionsOf(screen.getByLabelText("Categoría"))).toEqual(["Categoría: todas", "Alfa", "Nevera"]);
  });
});
