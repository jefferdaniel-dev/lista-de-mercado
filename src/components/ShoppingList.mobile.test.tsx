import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Item } from "@/lib/types";
import { inShop, openAppMenu } from "@/test-utils/menu";
import { setViewport } from "@/test-utils/viewport";
import Footer from "./Footer";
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

const store = (items: Item[]) => localStorage.setItem(KEY, JSON.stringify({ version: 5, items }));
const nbsp = (text: string | null | undefined) => text?.replace(/\s/g, " ");

async function mount() {
  render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
}

const menuButton = () => screen.getByRole("button", { name: "Abrir menú" });
const appMenu = () => screen.queryByRole("dialog", { name: "Barriga Llena" });
const filtersButton = () => screen.getByRole("button", { name: /^Filtros( · \d+)?$/ });
const ACTIONS = ["Categorías", "Guardar copia de seguridad", "Restaurar copia"];
const openPanel = () => {
  fireEvent.click(filtersButton());
  return within(screen.getByRole("dialog", { name: "Filtros" }));
};

beforeEach(() => {
  setViewport("narrow");
  localStorage.clear();
  localStorage.setItem("lista-mercado:view", JSON.stringify("organize"));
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
      screen.getByText((_, el) => el?.tagName === "P" && nbsp(el.textContent) === "$ 0 gastado · $ 0 por comprar · 0 de 0"),
    ).toBeInTheDocument();
  });

  it("resume gastado, por comprar y comprados en una sola línea", async () => {
    await mount();
    const line = screen.getByText((_, el) => el?.tagName === "P" && nbsp(el.textContent) === "$ 6.000 gastado · $ 5.000 por comprar · 1 de 2");
    expect(line).toBeInTheDocument();
  });
});

describe("menú ☰", () => {
  it("empieza cerrado y se abre como panel lateral con aria-expanded", async () => {
    await mount();
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(appMenu()).not.toBeInTheDocument();
    fireEvent.click(menuButton());
    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
    expect(appMenu()).toHaveAttribute("aria-modal", "true");
  });

  it("trae las secciones, con Mercado como la actual", async () => {
    await mount();
    const menu = openAppMenu();
    const nav = within(menu.getByRole("navigation", { name: "Secciones" }));
    expect(nav.getAllByRole("link").map((l) => l.textContent)).toEqual(["🛒Mercado", "🍽️Menú", "🧾Historial"]);
    expect(nav.getByRole("link", { name: /Mercado/ })).toHaveAttribute("aria-current", "page");
  });

  it("lista los ajustes como botones", async () => {
    await mount();
    const menu = openAppMenu();
    for (const name of ACTIONS) expect(menu.getByRole("button", { name })).toBeInTheDocument();
  });

  it("guardar la compra y desmarcar ya no están en el menú: viven en Modo compra", async () => {
    await mount();
    const menu = openAppMenu();
    expect(menu.queryByRole("button", { name: /Guardar compra/ })).not.toBeInTheDocument();
    expect(menu.queryByRole("button", { name: "Desmarcar todos" })).not.toBeInTheDocument();
  });

  it("pone el foco dentro al abrir", async () => {
    await mount();
    const menu = openAppMenu();
    expect(menu.getByRole("button", { name: "Cerrar menú" })).toHaveFocus();
  });

  it("atrapa el foco: Tab desde el último control vuelve al primero", async () => {
    await mount();
    const menu = openAppMenu();
    const controls = appMenu()!.querySelectorAll<HTMLElement>("a, button:not(:disabled)");
    controls[controls.length - 1].focus();
    fireEvent.keyDown(appMenu()!, { key: "Tab" });
    expect(menu.getByRole("button", { name: "Cerrar menú" })).toHaveFocus();
  });

  it("se cierra con Escape y devuelve el foco al botón", async () => {
    await mount();
    openAppMenu();
    fireEvent.keyDown(appMenu()!, { key: "Escape" });
    expect(appMenu()).not.toBeInTheDocument();
    expect(menuButton()).toHaveFocus();
  });

  it("se cierra con ✕", async () => {
    await mount();
    fireEvent.click(openAppMenu().getByRole("button", { name: "Cerrar menú" }));
    expect(appMenu()).not.toBeInTheDocument();
    expect(menuButton()).toHaveFocus();
  });

  it("tocar el fondo lo cierra sin marcar nada de lo que está debajo", async () => {
    await mount();
    openAppMenu();
    fireEvent.click(appMenu()!.parentElement!);
    expect(appMenu()).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEY)!).items.map((i: Item) => i.bought)).toEqual([true, false]);
  });

  it("Guardar copia de seguridad genera el respaldo y cierra el menú", async () => {
    const createObjectURL = vi.fn().mockReturnValue("blob:x");
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: vi.fn(), configurable: true });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await mount();
    fireEvent.click(openAppMenu().getByRole("button", { name: "Guardar copia de seguridad" }));
    expect(createObjectURL).toHaveBeenCalled();
    expect(appMenu()).not.toBeInTheDocument();
  });

  it("Restaurar copia abre el selector de archivos", async () => {
    await mount();
    const click = vi.spyOn(screen.getByLabelText("Archivo JSON"), "click");
    fireEvent.click(openAppMenu().getByRole("button", { name: "Restaurar copia" }));
    expect(click).toHaveBeenCalled();
    expect(appMenu()).not.toBeInTheDocument();
  });

  it("Categorías abre el panel y al cerrarlo el foco vuelve al botón ☰", async () => {
    await mount();
    fireEvent.click(openAppMenu().getByRole("button", { name: "Categorías" }));
    const panel = screen.getByRole("dialog", { name: "Categorías" });
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(menuButton()).toHaveFocus();
  });
});

describe("Modo compra", () => {
  it("con 0 comprados, Terminar y guardar y Desmarcar todos están deshabilitados", async () => {
    store([leche]);
    await mount();
    inShop();
    expect(screen.getByRole("button", { name: "Terminar y guardar compra" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Desmarcar todos" })).toBeDisabled();
  });

  it("Desmarcar todos pide confirmación y desmarca", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await mount();
    inShop();
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(confirm).toHaveBeenCalledWith("¿Desmarcar 1 producto comprado?");
    expect(JSON.parse(localStorage.getItem(KEY)!).items.every((i: Item) => !i.bought)).toBe(true);
  });

  it("Terminar y guardar compra guarda la compra", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    inShop();
    fireEvent.click(screen.getByRole("button", { name: "Terminar y guardar compra" }));
    expect(JSON.parse(localStorage.getItem(HISTORY)!).purchases).toHaveLength(1);
  });

  it("con una compra del mismo día, Cancelar devuelve el foco al botón de guardar", async () => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    localStorage.setItem(HISTORY, JSON.stringify({ version: 2, purchases: [{ id: "h", date, items: [], spent: 0 }] }));
    await mount();
    inShop();
    const save = screen.getByRole("button", { name: "Terminar y guardar compra" });
    fireEvent.click(save);
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(save).toHaveFocus();
  });
});

describe("botón Filtros", () => {
  it("sin filtros activos dice solo Filtros", async () => {
    await mount();
    expect(filtersButton().textContent).toBe("Filtros");
  });

  it("con un filtro activo dice Filtros · 1", async () => {
    await mount();
    fireEvent.change(openPanel().getByLabelText("Categoría"), { target: { value: "Verduras" } });
    expect(filtersButton().textContent).toBe("Filtros · 1");
  });

  it("cuenta categoría y cada frecuencia", async () => {
    await mount();
    const panel = openPanel();
    fireEvent.change(panel.getByLabelText("Categoría"), { target: { value: "Verduras" } });
    fireEvent.click(panel.getByLabelText("Cada semana"));
    fireEvent.click(panel.getByLabelText("Cada 15 días"));
    expect(filtersButton()).toHaveTextContent("Filtros · 3");
  });

  it("Ocultar comprados es un interruptor a la vista y no cuenta como filtro", async () => {
    await mount();
    const toggle = screen.getByRole("switch", { name: "Ocultar comprados" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByRole("button", { name: "Papa" })).not.toBeInTheDocument();
    expect(filtersButton().textContent).toBe("Filtros");
  });

  it("cambiar la vista no cuenta", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Modo compra" }));
    expect(filtersButton().textContent).toBe("Filtros");
  });

  it("el selector de vista ofrece solo Modo compra y Organizar, sin abrir el panel", async () => {
    await mount();
    const names = within(screen.getByRole("group", { name: "Vista" }))
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(names).toEqual(["Modo compra", "Organizar"]);
  });

  it("la búsqueda no cuenta", async () => {
    await mount();
    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "pap" } });
    expect(filtersButton().textContent).toBe("Filtros");
  });
});

describe("panel Filtros", () => {
  it("aplica los filtros al instante", async () => {
    await mount();
    expect(screen.getByRole("button", { name: "Leche" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Modo compra" }));
    const panel = openPanel();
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
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Filtros" }), { key: "Tab" });
    expect(panel.getByLabelText("Categoría")).toHaveFocus();
  });

  it("atrapa el foco: Shift+Tab desde el primer control va a Listo", async () => {
    await mount();
    const panel = openPanel();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Filtros" }), { key: "Tab", shiftKey: true });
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

  it("no trae el selector de vista: ese vive junto al buscador", async () => {
    await mount();
    expect(openPanel().queryByRole("group", { name: "Vista" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("group", { name: "Vista" })).toHaveLength(1);
  });

  it("tocar el fondo lo cierra", async () => {
    await mount();
    openPanel();
    fireEvent.click(screen.getByRole("dialog", { name: "Filtros" }).parentElement!);
    expect(screen.queryByRole("dialog", { name: "Filtros" })).not.toBeInTheDocument();
  });

  it("tocar el fondo devuelve el foco a Filtros", async () => {
    await mount();
    openPanel();
    fireEvent.click(screen.getByRole("dialog", { name: "Filtros" }).parentElement!);
    expect(filtersButton()).toHaveFocus();
  });

  it("tocar dentro del panel no lo cierra", async () => {
    await mount();
    fireEvent.click(openPanel().getByRole("heading", { name: "Filtros" }));
    expect(screen.getByRole("dialog", { name: "Filtros" })).toBeInTheDocument();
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
      expect(screen.queryByRole("dialog", { name: "Filtros" })).not.toBeInTheDocument();
    });

    it("el panel sigue abierto si el ancho sigue por debajo", async () => {
      const media = mockMatchMedia();
      await mount();
      openPanel();
      media.change(false);
      expect(screen.getByRole("dialog", { name: "Filtros" })).toBeInTheDocument();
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
    expect(screen.queryByRole("dialog", { name: "Filtros" })).not.toBeInTheDocument();
  });

  it("Escape lo cierra y devuelve el foco a Filtros", async () => {
    await mount();
    openPanel();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Filtros" }), { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Filtros" })).not.toBeInTheDocument();
    expect(filtersButton()).toHaveFocus();
  });

  it("Listo lo cierra y devuelve el foco a Filtros", async () => {
    await mount();
    fireEvent.click(openPanel().getByRole("button", { name: "Listo" }));
    expect(screen.queryByRole("dialog", { name: "Filtros" })).not.toBeInTheDocument();
    expect(filtersButton()).toHaveFocus();
  });
});

describe("botón flotante", () => {
  const fab = () => screen.getByRole("button", { name: "Agregar producto" });

  it("va abajo a la derecha y deja pasar los toques a los lados", async () => {
    await mount();
    expect(fab().parentElement!).toHaveClass("fixed", "inset-x-0", "justify-end", "pointer-events-none");
  });

  it("en Modo compra también va a la derecha, encima de la barra de guardar", async () => {
    localStorage.setItem("lista-mercado:view", JSON.stringify("shop"));
    await mount();
    expect(fab().parentElement!).toHaveClass("justify-end", "bottom-20");
  });

  it("muestra el texto Agregar y se encoge a solo + al bajar por la lista", async () => {
    await mount();
    expect(fab()).toHaveTextContent("Agregar");
    act(() => {
      Object.defineProperty(window, "scrollY", { value: 400, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    });
    expect(fab()).toHaveClass("w-14");
    expect(fab()).not.toHaveTextContent("Agregar");
    act(() => {
      Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
      window.dispatchEvent(new Event("scroll"));
    });
    expect(fab()).toHaveTextContent("Agregar");
  });

  it("la región de avisos ya está montada antes del primer aviso", async () => {
    await mount();
    expect(screen.getAllByRole("status").some((s) => s.classList.contains("sr-only"))).toBe(true);
  });

  it("el aviso de éxito queda fijo arriba, visible con la lista desplazada", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Agregar producto" }));
    const form = within(screen.getByRole("dialog"));
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arepas" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("Arepas agregado")).toHaveClass("max-sm:fixed", "max-sm:top-[4.5rem]");
  });

  it("al guardar, el foco vuelve al botón aunque el navegador no lo enfoque al tocarlo", async () => {
    await mount();
    const add = screen.getByRole("button", { name: "Agregar producto" });
    fireEvent.click(add);
    const form = within(screen.getByRole("dialog"));
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arepas" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(add).toHaveFocus();
  });

  it("solo el botón recibe toques", async () => {
    await mount();
    expect(screen.getByRole("button", { name: "Agregar producto" })).toHaveClass("pointer-events-auto");
  });

  it("sin aviso de Deshacer queda abajo", async () => {
    await mount();
    expect(screen.getByRole("button", { name: "Agregar producto" }).parentElement).toHaveClass("bottom-4");
  });

  it("con el aviso de Deshacer sube para no taparlo", async () => {
    await mount();
    fireEvent.click(screen.getByRole("switch", { name: "Ocultar comprados" }));
    fireEvent.click(screen.getByRole("button", { name: "Comprado: Leche" }));
    expect(screen.getByRole("button", { name: "Agregar producto" }).parentElement).toHaveClass("bottom-24");
  });

  it("el pie de página deja espacio debajo para que el botón no tape su texto ni el último producto", async () => {
    render(
      <>
        <ShoppingList />
        <Footer />
      </>,
    );
    await screen.findByRole("region", { name: "Resumen de gasto" });
    expect(document.querySelector("main[data-bottom-ui=organize] ~ footer")).toBe(screen.getByRole("contentinfo"));
    expect(screen.getByRole("contentinfo")).toHaveClass("max-sm:[main[data-bottom-ui=organize]~&]:pb-24");
  });

  it("en Modo compra el espacio del pie cubre también la barra de guardar", async () => {
    await mount();
    inShop();
    expect(screen.getByRole("main")).toHaveAttribute("data-bottom-ui", "shop");
  });

  it("con la lista vacía no hay nada fijo abajo y el pie no suma espacio", async () => {
    store([]);
    await mount();
    expect(screen.getByRole("main")).not.toHaveAttribute("data-bottom-ui");
  });

  it("abre el alta de un producto", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Agregar producto" }));
    expect(screen.getByRole("dialog", { name: "Agregar producto" })).toBeInTheDocument();
  });
});
