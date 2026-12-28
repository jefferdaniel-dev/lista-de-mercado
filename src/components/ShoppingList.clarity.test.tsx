import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Item } from "@/lib/types";
import { setViewport } from "@/test-utils/viewport";
import ShoppingList from "./ShoppingList";

const KEY = "lista-mercado:items";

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

const papa = item({ id: "p", name: "Papa", emoji: "🥔", price: 3000, bought: true });
const leche = item({ id: "l", name: "Leche", price: 5000, priceMode: "total", frequency: "Quincenal" });
const arroz = item({ id: "a", name: "Arroz", frequency: "Ocasional" });

const store = (items: Item[]) => localStorage.setItem(KEY, JSON.stringify({ version: 4, items }));
const nbsp = (text: string | null | undefined) => text?.replace(/\s/g, " ");

async function mount() {
  render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
}

beforeEach(() => {
  setViewport("narrow");
  localStorage.clear();
  store([papa, leche, arroz]);
});
afterEach(() => vi.restoreAllMocks());

describe("producto nuevo", () => {
  it("el campo Nombre va primero y recibe el foco", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    const dialog = screen.getByRole("dialog", { name: "Agregar producto" });
    const name = within(dialog).getByLabelText("Nombre");
    expect(name).toHaveFocus();
    const fields = [...dialog.querySelectorAll("input, select")];
    expect(fields[0]).toBe(name);
  });

  it("al editar uno existente el precio sigue arriba del nombre", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Papa" }));
    const dialog = screen.getByRole("dialog", { name: "Detalle de Papa" });
    const fields = [...dialog.querySelectorAll("input, select")];
    expect(fields.indexOf(within(dialog).getByLabelText("Cantidad o peso"))).toBeLessThan(
      fields.indexOf(within(dialog).getByLabelText("Nombre")),
    );
  });
});

describe("selector de vista en el celular", () => {
  it("está fuera del panel de Filtros y el panel ya no lo trae", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Organizar" }));
    const views = screen.getByRole("group", { name: "Vista" });
    expect(within(views).getByRole("button", { name: "Organizar" })).toBeInTheDocument();
    expect(within(views).getByRole("button", { name: "Modo compra" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Filtros/ }));
    const panel = within(screen.getByRole("dialog", { name: "Filtros" }));
    expect(panel.queryByRole("group", { name: "Vista" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("group", { name: "Vista" })).toHaveLength(1);
  });

  it("cambia la vista sin abrir Filtros", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Modo compra" }));
    expect(screen.getByRole("button", { name: "Modo compra" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("progressbar", { name: "Productos comprados" })).toBeInTheDocument();
  });
});

describe("Terminar y guardar compra", () => {
  const finish = () => screen.queryByRole("button", { name: "Terminar y guardar compra" });

  it("solo aparece en Modo compra", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Organizar" }));
    expect(finish()).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Modo compra" }));
    expect(finish()).toBeInTheDocument();
  });

  it("se deshabilita si no hay nada marcado", async () => {
    store([leche, arroz]);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Modo compra" }));
    expect(finish()).toBeDisabled();
  });

  it("guarda la compra como Guardar compra de hoy", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Modo compra" }));
    expect(finish()).toBeEnabled();
    fireEvent.click(finish()!);
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("Compra guardada"));
    const history = JSON.parse(localStorage.getItem("lista-mercado:history") ?? "{}");
    expect(history.purchases).toHaveLength(1);
    expect(history.purchases[0].items.map((i: { name: string }) => i.name)).toEqual(["Papa"]);
    expect(finish()).toBeDisabled();
  });
});

describe("textos de la copia de seguridad", () => {
  it("el menú ⋯ ofrece Guardar copia de seguridad y Restaurar copia", async () => {
    await mount();
    const more = screen.getByRole("button", { name: "Más acciones" });
    fireEvent.click(more);
    const menu = within(document.getElementById(more.getAttribute("aria-controls")!)!);
    expect(menu.getByRole("button", { name: "Guardar copia de seguridad" })).toBeInTheDocument();
    expect(menu.getByRole("button", { name: "Restaurar copia" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /JSON/ })).not.toBeInTheDocument();
  });

  it("la lista vacía invita a restaurar una copia", async () => {
    store([]);
    render(<ShoppingList />);
    const empty = (await screen.findByText("Tu lista está vacía.")).parentElement!;
    expect(within(empty).getByRole("button", { name: "Restaurar copia" })).toBeInTheDocument();
    expect(empty).not.toHaveTextContent(/JSON/);
  });
});

describe("frecuencia con textos claros", () => {
  it("el filtro muestra Cada semana, Cada 15 días y De vez en cuando", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: /^Filtros/ }));
    const group = within(within(screen.getByRole("dialog", { name: "Filtros" })).getByRole("group", { name: "Frecuencia" }));
    expect(group.getAllByRole("checkbox").map((c) => c.closest("label")?.textContent)).toEqual([
      "Cada semana",
      "Cada 15 días",
      "De vez en cuando",
    ]);
  });

  it("filtrar por De vez en cuando guarda el valor Ocasional", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: /^Filtros/ }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Filtros" })).getByRole("checkbox", { name: "De vez en cuando" }));
    expect(localStorage.getItem("lista-mercado:filters")).toContain("Ocasional");
    expect(screen.queryByRole("button", { name: "Papa" })).not.toBeInTheDocument();
  });

  it("el detalle y las etiquetas usan los textos nuevos y guardan el valor de siempre", async () => {
    await mount();
    expect(screen.getAllByText("Cada 15 días").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Leche" }));
    const dialog = screen.getByRole("dialog", { name: "Detalle de Leche" });
    const select = within(dialog).getByLabelText("Frecuencia");
    expect(within(select).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Cada semana",
      "Cada 15 días",
      "De vez en cuando",
    ]);
    expect(select).toHaveDisplayValue("Cada 15 días");
    fireEvent.change(select, { target: { value: "Ocasional" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));
    const saved = JSON.parse(localStorage.getItem(KEY)!);
    expect(saved.items.find((i: Item) => i.id === "l").frequency).toBe("Ocasional");
  });
});

describe("pausar un producto", () => {
  function pauseLeche() {
    fireEvent.click(screen.getByRole("button", { name: "Leche" }));
    const dialog = screen.getByRole("dialog", { name: "Detalle de Leche" });
    fireEvent.click(within(dialog).getByRole("switch", { name: "No lo compro por ahora" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));
  }

  it("avisa qué pasa con el producto y ofrece Deshacer", async () => {
    await mount();
    pauseLeche();
    expect(screen.getByText(/Leche en pausa/)).toHaveTextContent(/no cuenta en los totales ni en la compra/);
    expect(screen.getByText(/Leche en pausa/)).toHaveTextContent(/Pausados/);
    expect(screen.getByRole("button", { name: /Pausados \(1\)/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(screen.queryByText(/Leche en pausa/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pausados/ })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEY)!).items.find((i: Item) => i.id === "l").paused).toBe(false);
  });

  it("no avisa al guardar otros cambios de un producto ya pausado", async () => {
    store([papa, { ...leche, paused: true }]);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: /^Pausados/ }));
    fireEvent.click(screen.getByRole("button", { name: "Leche" }));
    const dialog = screen.getByRole("dialog", { name: "Detalle de Leche" });
    fireEvent.change(within(dialog).getByLabelText("Nota (opcional)"), { target: { value: "deshilachada" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEY)!).items.find((i: Item) => i.id === "l")).toMatchObject({
      paused: true,
      note: "deshilachada",
    });
    expect(screen.queryByRole("button", { name: "Deshacer" })).not.toBeInTheDocument();
  });

  it("no avisa al reanudar", async () => {
    store([papa, { ...leche, paused: true }]);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: /^Pausados/ }));
    fireEvent.click(screen.getByRole("button", { name: "Leche" }));
    const dialog = screen.getByRole("dialog", { name: "Detalle de Leche" });
    fireEvent.click(within(dialog).getByRole("switch", { name: "No lo compro por ahora" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar" }));
    expect(screen.queryByRole("button", { name: "Deshacer" })).not.toBeInTheDocument();
  });

  it("el aviso se va solo a los 5 s", async () => {
    await mount();
    vi.useFakeTimers();
    try {
      pauseLeche();
      expect(screen.getByText(/Leche en pausa/)).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(screen.queryByText(/Leche en pausa/)).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("etiquetas", () => {
  it("una categoría llamada como una frecuencia no se traduce", async () => {
    store([item({ id: "s", name: "Sal", category: "Semanal", frequency: "Quincenal" })]);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Organizar" }));
    const card = within(screen.getByRole("listitem"));
    expect(card.getByText("Semanal")).toBeInTheDocument();
    expect(card.getByText("Cada 15 días")).toBeInTheDocument();
    expect(card.queryByText("Cada semana")).not.toBeInTheDocument();
  });
});

describe("resumen del celular", () => {
  it("cuenta los productos sin precio", async () => {
    await mount();
    expect(
      screen.getByText((_, el) => el?.tagName === "P" && nbsp(el.textContent) === "$ 3.000 gastado · $ 5.000 falta · 1/3 · 1 sin precio"),
    ).toBeInTheDocument();
  });

  it("no lo menciona si todos tienen precio", async () => {
    store([papa, leche]);
    await mount();
    expect(screen.queryByText(/sin precio/)).not.toBeInTheDocument();
  });
});

describe("Eliminar producto en el detalle", () => {
  it("no se encoge en un flex", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Papa" }));
    expect(screen.getByRole("button", { name: "Eliminar producto" })).toHaveClass("shrink-0");
  });
});
