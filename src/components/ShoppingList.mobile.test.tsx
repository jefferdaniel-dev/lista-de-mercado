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

const papa = item({ id: "p", name: "Papa", emoji: "🥔", amount: 2, unit: "kg", price: 3000, category: "Verduras", bought: true });
const leche = item({ id: "l", name: "Leche", price: 5000, priceMode: "total", frequency: "Quincenal" });

const store = (items: Item[]) => localStorage.setItem(KEY, JSON.stringify({ version: 3, items }));
const nbsp = (text: string | null | undefined) => text?.replace(/\s/g, " ");

async function mount() {
  render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
}

const moreButton = () => screen.getByRole("button", { name: "Más acciones" });
const filtersButton = () => screen.getByRole("button", { name: /^Filtros( · \d+)?$/ });
const ACTIONS = ["Guardar compra de hoy", "Descargar JSON", "Cargar JSON", "Desmarcar todos"];
const menuBox = () => document.getElementById(moreButton().getAttribute("aria-controls") ?? "");
const openMenu = () => {
  fireEvent.click(moreButton());
  return within(menuBox()!);
};
const openPanel = () => {
  fireEvent.click(filtersButton());
  return within(screen.getByRole("dialog", { name: "Filtros y vista" }));
};

beforeEach(() => {
  setViewport("narrow");
  localStorage.clear();
  store([papa, leche]);
});
const urlApi = {
  createObjectURL: Object.getOwnPropertyDescriptor(URL, "createObjectURL"),
  revokeObjectURL: Object.getOwnPropertyDescriptor(URL, "revokeObjectURL"),
};

function restore(target: object, key: string, descriptor: PropertyDescriptor | undefined) {
  if (descriptor) Object.defineProperty(target, key, descriptor);
  else Reflect.deleteProperty(target, key);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  restore(URL, "createObjectURL", urlApi.createObjectURL);
  restore(URL, "revokeObjectURL", urlApi.revokeObjectURL);
});

describe("encabezado compacto", () => {
  it("con la lista vacía muestra ceros en la línea de resumen", async () => {
    store([]);
    await mount();
    expect(
      screen.getByText((_, el) => el?.tagName === "P" && nbsp(el.textContent) === "$ 0 gastado · $ 0 falta · 0/0"),
    ).toBeInTheDocument();
  });

  it("resume gastado, falta y comprados en una sola línea", async () => {
    await mount();
    const line = screen.getByText((_, el) => el?.tagName === "P" && nbsp(el.textContent) === "$ 6.000 gastado · $ 5.000 falta · 1/2");
    expect(line).toBeInTheDocument();
  });
});

describe("menú ⋯", () => {
  it("empieza cerrado y se abre con aria-expanded", async () => {
    await mount();
    expect(moreButton()).toHaveAttribute("aria-expanded", "false");
    expect(menuBox()).not.toBeInTheDocument();
    fireEvent.click(moreButton());
    expect(moreButton()).toHaveAttribute("aria-expanded", "true");
    expect(menuBox()).toBeInTheDocument();
  });

  it("aria-controls solo está mientras el menú está abierto", async () => {
    await mount();
    expect(moreButton()).not.toHaveAttribute("aria-controls");
    fireEvent.click(moreButton());
    expect(moreButton()).toHaveAttribute("aria-controls", menuBox()!.id);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(moreButton()).not.toHaveAttribute("aria-controls");
  });

  it("lista las cuatro acciones como botones", async () => {
    await mount();
    const menu = openMenu();
    for (const name of ACTIONS) expect(menu.getByRole("button", { name })).toBeInTheDocument();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem")).not.toBeInTheDocument();
  });

  it("con 0 comprados, guardar y desmarcar están deshabilitados", async () => {
    store([leche]);
    await mount();
    const menu = openMenu();
    expect(menu.getByRole("button", { name: "Guardar compra de hoy" })).toBeDisabled();
    expect(menu.getByRole("button", { name: "Desmarcar todos" })).toBeDisabled();
    expect(menu.getByRole("button", { name: "Descargar JSON" })).toBeEnabled();
  });

  it("se cierra al salir con Tab de la última opción", async () => {
    await mount();
    const menu = openMenu();
    fireEvent.blur(menu.getByRole("button", { name: "Desmarcar todos" }), { relatedTarget: document.body });
    expect(menuBox()).not.toBeInTheDocument();
  });

  it("no se cierra si el foco pasa a otra opción ni si relatedTarget es null", async () => {
    await mount();
    const menu = openMenu();
    fireEvent.blur(menu.getByRole("button", { name: "Descargar JSON" }), {
      relatedTarget: menu.getByRole("button", { name: "Cargar JSON" }),
    });
    expect(menuBox()).toBeInTheDocument();
    fireEvent.blur(menu.getByRole("button", { name: "Descargar JSON" }), { relatedTarget: null });
    expect(menuBox()).toBeInTheDocument();
  });

  it("se cierra con Escape y devuelve el foco al botón", async () => {
    await mount();
    openMenu();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(menuBox()).not.toBeInTheDocument();
    expect(moreButton()).toHaveFocus();
  });

  it("se cierra al tocar la capa transparente de fuera", async () => {
    await mount();
    openMenu();
    fireEvent.click(screen.getByTestId("menu-backdrop"));
    expect(menuBox()).not.toBeInTheDocument();
  });

  it("la capa cubre la pantalla y tocarla no marca ni abre nada de lo que está debajo", async () => {
    await mount();
    openMenu();
    const layer = screen.getByTestId("menu-backdrop");
    expect(layer).toHaveClass("fixed", "inset-0");
    fireEvent.click(layer);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEY)!).items.map((i: Item) => i.bought)).toEqual([true, false]);
  });

  it("sin el menú abierto no hay capa", async () => {
    await mount();
    expect(screen.queryByTestId("menu-backdrop")).not.toBeInTheDocument();
  });

  it("Desmarcar todos pide confirmación, desmarca y cierra el menú", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await mount();
    fireEvent.click(openMenu().getByRole("button", { name: "Desmarcar todos" }));
    expect(confirm).toHaveBeenCalledWith("¿Desmarcar 1 producto comprado?");
    expect(JSON.parse(localStorage.getItem(KEY)!).items.every((i: Item) => !i.bought)).toBe(true);
    expect(menuBox()).not.toBeInTheDocument();
  });

  it("Guardar compra de hoy guarda la compra", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    fireEvent.click(openMenu().getByRole("button", { name: "Guardar compra de hoy" }));
    expect(JSON.parse(localStorage.getItem(HISTORY)!).purchases).toHaveLength(1);
    expect(menuBox()).not.toBeInTheDocument();
  });

  it("con una compra del mismo día, Cancelar devuelve el foco a Más acciones", async () => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    localStorage.setItem(HISTORY, JSON.stringify({ version: 1, purchases: [{ id: "h", date, items: [], spent: 0 }] }));
    await mount();
    fireEvent.click(openMenu().getByRole("button", { name: "Guardar compra de hoy" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(moreButton()).toHaveFocus();
  });

  it("Descargar JSON genera el respaldo", async () => {
    const createObjectURL = vi.fn().mockReturnValue("blob:x");
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: vi.fn(), configurable: true });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await mount();
    fireEvent.click(openMenu().getByRole("button", { name: "Descargar JSON" }));
    expect(createObjectURL).toHaveBeenCalled();
    expect(menuBox()).not.toBeInTheDocument();
  });

  it("Cargar JSON abre el selector de archivos", async () => {
    await mount();
    const click = vi.spyOn(screen.getByLabelText("Archivo JSON"), "click");
    fireEvent.click(openMenu().getByRole("button", { name: "Cargar JSON" }));
    expect(click).toHaveBeenCalled();
    expect(menuBox()).not.toBeInTheDocument();
  });
});

describe("botón Filtros", () => {
  it("sin filtros activos dice solo Filtros", async () => {
    await mount();
    expect(filtersButton().textContent).toBe("Filtros");
  });

  it("con un filtro activo dice Filtros · 1", async () => {
    await mount();
    fireEvent.click(openPanel().getByLabelText("Ocultar comprados"));
    expect(filtersButton().textContent).toBe("Filtros · 1");
  });

  it("cuenta categoría, cada frecuencia y Ocultar comprados", async () => {
    await mount();
    const panel = openPanel();
    fireEvent.change(panel.getByLabelText("Categoría"), { target: { value: "Verduras" } });
    fireEvent.click(panel.getByLabelText("Semanal"));
    fireEvent.click(panel.getByLabelText("Quincenal"));
    fireEvent.click(panel.getByLabelText("Ocultar comprados"));
    expect(filtersButton()).toHaveTextContent("Filtros · 4");
  });

  it("cambiar la vista no cuenta", async () => {
    await mount();
    const panel = openPanel();
    fireEvent.click(panel.getByRole("button", { name: "Modo compra" }));
    fireEvent.click(panel.getByRole("button", { name: "Listo" }));
    expect(filtersButton().textContent).toBe("Filtros");
  });

  it("el panel ofrece solo Lista y Modo compra", async () => {
    await mount();
    const panel = openPanel();
    const names = within(panel.getByRole("group", { name: "Vista" }))
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(names).toEqual(["Lista", "Modo compra"]);
  });

  it("la búsqueda no cuenta", async () => {
    await mount();
    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "pap" } });
    expect(filtersButton().textContent).toBe("Filtros");
  });
});

describe("panel Filtros y vista", () => {
  it("aplica los filtros al instante", async () => {
    await mount();
    expect(screen.getByRole("button", { name: "Leche" })).toBeInTheDocument();
    const panel = openPanel();
    fireEvent.click(panel.getByRole("button", { name: "Modo compra" }));
    fireEvent.change(panel.getByLabelText("Categoría"), { target: { value: "Verduras" } });
    expect(screen.queryByRole("button", { name: "Leche" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Papa" })).toBeInTheDocument();
  });

  it("pone el foco dentro al abrir", async () => {
    await mount();
    const panel = openPanel();
    expect(panel.getByLabelText("Categoría")).toHaveFocus();
  });

  it("atrapa el foco: Tab desde Listo vuelve al primer control", async () => {
    await mount();
    const panel = openPanel();
    panel.getByRole("button", { name: "Listo" }).focus();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Filtros y vista" }), { key: "Tab" });
    expect(panel.getByLabelText("Categoría")).toHaveFocus();
  });

  it("atrapa el foco: Shift+Tab desde el primer control va a Listo", async () => {
    await mount();
    const panel = openPanel();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Filtros y vista" }), { key: "Tab", shiftKey: true });
    expect(panel.getByRole("button", { name: "Listo" })).toHaveFocus();
  });

  it("muestra el título Categoría", async () => {
    await mount();
    expect(openPanel().getByText("Categoría", { selector: "span" })).not.toHaveClass("sr-only");
  });

  it("muestra el título Frecuencia", async () => {
    await mount();
    expect(openPanel().getByText("Frecuencia", { selector: "legend" })).not.toHaveClass("sr-only");
  });

  it("muestra el título Vista", async () => {
    await mount();
    expect(openPanel().getByText("Vista", { selector: "span" })).not.toHaveClass("sr-only");
  });

  it("el grupo Vista conserva su nombre accesible", async () => {
    await mount();
    expect(openPanel().getByRole("group", { name: "Vista" })).toBeInTheDocument();
  });

  it("tocar el fondo lo cierra", async () => {
    await mount();
    openPanel();
    fireEvent.click(screen.getByRole("dialog", { name: "Filtros y vista" }).parentElement!);
    expect(screen.queryByRole("dialog", { name: "Filtros y vista" })).not.toBeInTheDocument();
  });

  it("tocar el fondo devuelve el foco a Filtros", async () => {
    await mount();
    openPanel();
    fireEvent.click(screen.getByRole("dialog", { name: "Filtros y vista" }).parentElement!);
    expect(filtersButton()).toHaveFocus();
  });

  it("tocar dentro del panel no lo cierra", async () => {
    await mount();
    fireEvent.click(openPanel().getByRole("heading", { name: "Filtros y vista" }));
    expect(screen.getByRole("dialog", { name: "Filtros y vista" })).toBeInTheDocument();
  });

  describe("al pasar a 640 px o más", () => {
    function mockMatchMedia() {
      let listener: ((e: { matches: boolean }) => void) | undefined;
      const query = {
        matches: false,
        addEventListener: vi.fn((_: string, l: typeof listener) => {
          listener = l;
        }),
        removeEventListener: vi.fn(),
      };
      vi.stubGlobal("matchMedia", vi.fn(() => query));
      return { query, change: (matches: boolean) => act(() => listener?.({ matches })) };
    }

    it("el panel abierto se cierra", async () => {
      const media = mockMatchMedia();
      await mount();
      openPanel();
      media.change(true);
      expect(screen.queryByRole("dialog", { name: "Filtros y vista" })).not.toBeInTheDocument();
    });

    it("el panel sigue abierto si el ancho sigue por debajo", async () => {
      const media = mockMatchMedia();
      await mount();
      openPanel();
      media.change(false);
      expect(screen.getByRole("dialog", { name: "Filtros y vista" })).toBeInTheDocument();
    });

    it("escucha el ancho de 640 px", async () => {
      const media = mockMatchMedia();
      await mount();
      openPanel();
      expect(window.matchMedia).toHaveBeenCalledWith("(min-width: 640px)");
      expect(media.query.addEventListener).toHaveBeenCalledWith("change", expect.any(Function));
    });

    it("quita el listener al cerrar el panel", async () => {
      const media = mockMatchMedia();
      await mount();
      fireEvent.click(openPanel().getByRole("button", { name: "Listo" }));
      expect(media.query.removeEventListener).toHaveBeenCalledWith("change", expect.any(Function));
    });

    it("quita el listener al desmontar", async () => {
      const media = mockMatchMedia();
      const view = render(<ShoppingList />);
      await screen.findByRole("region", { name: "Resumen de gasto" });
      openPanel();
      view.unmount();
      expect(media.query.removeEventListener).toHaveBeenCalledWith("change", expect.any(Function));
    });
  });

  it("sin matchMedia el panel se abre y se cierra sin romper", async () => {
    await mount();
    fireEvent.click(openPanel().getByRole("button", { name: "Listo" }));
    expect(screen.queryByRole("dialog", { name: "Filtros y vista" })).not.toBeInTheDocument();
  });

  it("Escape lo cierra y devuelve el foco a Filtros", async () => {
    await mount();
    openPanel();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Filtros y vista" }), { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Filtros y vista" })).not.toBeInTheDocument();
    expect(filtersButton()).toHaveFocus();
  });

  it("Listo lo cierra y devuelve el foco a Filtros", async () => {
    await mount();
    fireEvent.click(openPanel().getByRole("button", { name: "Listo" }));
    expect(screen.queryByRole("dialog", { name: "Filtros y vista" })).not.toBeInTheDocument();
    expect(filtersButton()).toHaveFocus();
  });
});

describe("botón flotante", () => {
  it("va centrado abajo y deja pasar los toques a los lados", async () => {
    await mount();
    const wrapper = screen.getByRole("button", { name: "Agregar" }).parentElement!;
    expect(wrapper).toHaveClass("fixed", "inset-x-0", "justify-center", "pointer-events-none");
  });

  it("en Modo compra va a la izquierda, porque los precios llegan hasta el centro", async () => {
    localStorage.setItem("lista-mercado:view", JSON.stringify("shop"));
    await mount();
    const wrapper = screen.getByRole("button", { name: "Agregar" }).parentElement!;
    expect(wrapper).toHaveClass("justify-start");
  });

  it("la región de avisos ya está montada antes del primer aviso", async () => {
    await mount();
    expect(screen.getAllByRole("status").some((s) => s.classList.contains("sr-only"))).toBe(true);
  });

  it("el aviso de éxito queda fijo arriba, visible con la lista desplazada", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    const form = within(screen.getByRole("dialog"));
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arepas" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("Arepas agregado")).toHaveClass("max-sm:fixed", "max-sm:top-4");
  });

  it("al guardar, el foco vuelve al botón aunque el navegador no lo enfoque al tocarlo", async () => {
    await mount();
    const add = screen.getByRole("button", { name: "Agregar" });
    fireEvent.click(add);
    const form = within(screen.getByRole("dialog"));
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arepas" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(add).toHaveFocus();
  });

  it("solo el botón recibe toques", async () => {
    await mount();
    expect(screen.getByRole("button", { name: "Agregar" })).toHaveClass("pointer-events-auto");
  });

  it("sin aviso de Deshacer queda abajo", async () => {
    await mount();
    expect(screen.getByRole("button", { name: "Agregar" }).parentElement).toHaveClass("bottom-4");
  });

  it("con el aviso de Deshacer sube para no taparlo", async () => {
    await mount();
    fireEvent.click(openPanel().getByLabelText("Ocultar comprados"));
    fireEvent.click(screen.getByRole("button", { name: "Listo" }));
    fireEvent.click(screen.getByRole("button", { name: "Comprado: Leche" }));
    expect(screen.getByRole("button", { name: "Agregar" }).parentElement).toHaveClass("bottom-24");
  });

  it("la página deja espacio al final para que no tape el último producto", async () => {
    await mount();
    expect(screen.getByRole("main")).toHaveClass("pb-40");
  });

  it("abre el alta de un producto", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    expect(screen.getByRole("dialog", { name: "Agregar producto" })).toBeInTheDocument();
  });
});
