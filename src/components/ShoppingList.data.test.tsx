import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Item, Purchase } from "@/lib/types";
import PurchaseHistory from "./PurchaseHistory";
import ShoppingList from "./ShoppingList";

const KEY = "lista-mercado:items";
const HISTORY = "lista-mercado:history";
const HISTORY_BACKUP = "lista-mercado:history-backup:";
const MENU = "lista-mercado:menu";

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
const leche = item({ id: "l", name: "Leche", price: 5000, priceMode: "total" });

const purchase = (id: string, date = "2026-11-03"): Purchase => ({
  id,
  date,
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
});

const store = (items: Item[]) => localStorage.setItem(KEY, JSON.stringify({ version: 3, items }));
const saved = (): Item[] => JSON.parse(localStorage.getItem(KEY) ?? "null").items;
const storeHistory = (purchases: Purchase[]) =>
  localStorage.setItem(HISTORY, JSON.stringify({ version: 1, purchases }));
const savedHistory = (): Purchase[] => JSON.parse(localStorage.getItem(HISTORY) ?? "null").purchases;
const backupKeys = () => Object.keys(localStorage).filter((k) => k.startsWith(HISTORY_BACKUP));

async function mount() {
  render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
}

const external = (key: string) =>
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key }));
  });

const pageshow = (persisted: boolean) =>
  act(() => {
    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));
  });

async function loadFile(content: string) {
  const file = new File([content], "archivo.json", { type: "application/json" });
  await act(async () => {
    fireEvent.change(screen.getByLabelText("Archivo JSON"), { target: { files: [file] } });
  });
}

const historyFile = (purchases: unknown[]) => JSON.stringify({ version: 1, purchases });

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("cargar el archivo de solo historial", () => {
  it("pide confirmación con el número de compras y avisa que la lista y el menú no cambian", async () => {
    store([papa]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await loadFile(historyFile([purchase("a"), purchase("b")]));
    expect(confirm).toHaveBeenCalledWith(
      "¿Reemplazar el historial de compras por las 2 compras del archivo? La lista y el menú no cambian.",
    );
  });

  it("usa el singular con una sola compra", async () => {
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await loadFile(historyFile([purchase("a")]));
    expect(confirm).toHaveBeenCalledWith(
      "¿Reemplazar el historial de compras por la 1 compra del archivo? La lista y el menú no cambian.",
    );
  });

  it("al confirmar reemplaza el historial y avisa", async () => {
    storeHistory([purchase("vieja", "2026-10-01")]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(historyFile([purchase("a"), purchase("b")]));
    expect(savedHistory().map((p) => p.id)).toEqual(["a", "b"]);
    expect(screen.getByText("Historial cargado: 2 compras. La lista y el menú no cambiaron.")).toBeInTheDocument();
  });

  it("lo que descarga Historial vuelve a entrar igual", async () => {
    const original = [purchase("a"), purchase("b", "2026-11-17")];
    storeHistory(original);
    let blob: Blob | undefined;
    vi.stubGlobal(
      "URL",
      Object.assign(class extends URL {}, {
        createObjectURL: (b: Blob) => ((blob = b), "blob:historial"),
        revokeObjectURL: () => {},
      }),
    );
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const history = render(<PurchaseHistory />);
    fireEvent.click(await screen.findByRole("button", { name: "Descargar historial" }));
    history.unmount();

    storeHistory([purchase("otra", "2026-10-01")]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(await blob!.text());
    expect(savedHistory()).toEqual(original);
  });

  it("no toca la lista ni el menú", async () => {
    store([papa]);
    localStorage.setItem(MENU, "menu-intacto");
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(historyFile([purchase("a")]));
    expect(saved()).toEqual([papa]);
    expect(localStorage.getItem(MENU)).toBe("menu-intacto");
  });

  it("respalda el historial actual completo antes de reemplazarlo", async () => {
    const old = [purchase("v1", "2026-09-01"), purchase("v2", "2026-10-01")];
    storeHistory(old);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(historyFile([purchase("a")]));
    const [key] = backupKeys();
    expect(JSON.parse(localStorage.getItem(key) ?? "null")).toEqual({ version: 1, purchases: old });
  });

  it("cancelar no cambia nada", async () => {
    const old = [purchase("v1")];
    storeHistory(old);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await loadFile(historyFile([purchase("a")]));
    expect(savedHistory()).toEqual(old);
    expect(backupKeys()).toEqual([]);
  });

  it("un archivo con una compra inválida se rechaza y no cambia nada", async () => {
    const old = [purchase("v1")];
    storeHistory(old);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(historyFile([purchase("a"), { id: "b", date: "no-es-fecha", items: [], spent: 0 }]));
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("El archivo no es válido");
    expect(savedHistory()).toEqual(old);
  });

  it("con 0 compras avisa que el historial quedará vacío", async () => {
    storeHistory([purchase("vieja")]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await loadFile(historyFile([]));
    expect(confirm).toHaveBeenCalledWith(
      "El archivo trae 0 compras: el historial quedará vacío. ¿Reemplazar el historial de compras? La lista y el menú no cambian.",
    );
  });

  it("con 0 compras, cancelar deja el historial como estaba", async () => {
    const old = [purchase("vieja")];
    storeHistory(old);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await loadFile(historyFile([]));
    expect(savedHistory()).toEqual(old);
  });

  it("un respaldo general dañado con items nunca se interpreta como solo historial", async () => {
    const old = [purchase("vieja", "2026-10-01")];
    storeHistory(old);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify({ version: 1, items: [{ id: 5 }], purchases: [purchase("a")] }));
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("El archivo no es válido");
    expect(savedHistory()).toEqual(old);
  });

  it("si no se puede respaldar el historial actual, no cambia nada y avisa", async () => {
    storeHistory([purchase("v1")]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (key.startsWith(HISTORY_BACKUP)) throw new Error("cuota");
      setItem.call(this, key, value);
    });
    await loadFile(historyFile([purchase("a")]));
    expect(savedHistory().map((p) => p.id)).toEqual(["v1"]);
    expect(screen.getByRole("alert")).toHaveTextContent("No se pudo respaldar el historial actual");
  });

  it("si el historial guardado es ilegible y no se respalda, no cambia nada y avisa", async () => {
    localStorage.setItem(HISTORY, "{dañado");
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("cuota");
    });
    await loadFile(historyFile([purchase("a")]));
    expect(localStorage.getItem(HISTORY)).toBe("{dañado");
    expect(screen.getByRole("alert")).toHaveTextContent("No se pudo respaldar el historial actual");
  });
});

describe("producto eliminado en otra pestaña con el detalle abierto", () => {
  function openPapa() {
    fireEvent.click(screen.getByRole("button", { name: "Papa" }));
    return within(screen.getByRole("dialog", { name: "Detalle de Papa" }));
  }

  async function openThenRemoveElsewhere() {
    store([papa, leche]);
    await mount();
    const form = openPapa();
    fireEvent.change(form.getByLabelText("Nota (opcional)"), { target: { value: "criolla" } });
    store([leche]);
    external(KEY);
    return form;
  }

  it("el detalle sigue siendo el del producto y conserva lo escrito", async () => {
    const form = await openThenRemoveElsewhere();
    expect(screen.getByRole("dialog", { name: "Detalle de Papa" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Agregar producto" })).not.toBeInTheDocument();
    expect(form.getByLabelText("Nota (opcional)")).toHaveValue("criolla");
  });

  it("Guardar pregunta si se agrega de nuevo", async () => {
    const form = await openThenRemoveElsewhere();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(confirm).toHaveBeenCalledWith("Este producto se eliminó en otra pestaña. ¿Agregarlo de nuevo?");
  });

  it("si responde sí, lo agrega con el mismo id y lo escrito", async () => {
    const form = await openThenRemoveElsewhere();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved().find((i) => i.id === "p")).toMatchObject({ name: "Papa", note: "criolla" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("si responde sí, avisa que el producto se agregó", async () => {
    const form = await openThenRemoveElsewhere();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("Papa agregado")).toHaveAttribute("role", "status");
  });

  it("si responde no, no avisa nada", async () => {
    const form = await openThenRemoveElsewhere();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(screen.queryByText("Papa agregado")).not.toBeInTheDocument();
  });

  it("si responde no, cierra sin agregarlo", async () => {
    const form = await openThenRemoveElsewhere();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved().map((i) => i.id)).toEqual(["l"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Eliminar producto cierra el detalle, porque ya no está en la lista", async () => {
    const form = await openThenRemoveElsewhere();
    fireEvent.click(form.getByRole("button", { name: "Eliminar producto" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("guardar un producto que sigue existiendo no pregunta", async () => {
    store([papa]);
    await mount();
    const form = openPapa();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(confirm).not.toHaveBeenCalled();
  });
});

describe("detalle abierto tras un cambio externo", () => {
  it("tocar la casilla de comprado guarda comprado aunque otra pestaña ya lo hubiera marcado", async () => {
    store([papa]);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Papa" }));
    const form = within(screen.getByRole("dialog", { name: "Detalle de Papa" }));
    store([{ ...papa, bought: true }]);
    external(KEY);
    fireEvent.click(form.getByRole("button", { name: "Comprado" }));
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0].bought).toBe(true);
  });

  it("el historial de precio sigue al producto renombrado", async () => {
    store([papa]);
    storeHistory([purchase("a")]);
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Papa" }));
    let form = within(screen.getByRole("dialog", { name: "Detalle de Papa" }));
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Papa pastusa" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    fireEvent.click(screen.getByRole("button", { name: "Papa pastusa" }));
    form = within(screen.getByRole("dialog", { name: "Detalle de Papa pastusa" }));
    expect(form.getByRole("heading", { name: "Historial de precio" })).toBeInTheDocument();
  });
});

describe("volver con Atrás/Adelante a una página de la caché", () => {
  it("relee la lista guardada sin escribir", async () => {
    store([papa]);
    await mount();
    store([papa, leche]);
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    pageshow(true);
    expect(screen.getByRole("button", { name: "Leche" })).toBeInTheDocument();
    expect(setItem).not.toHaveBeenCalled();
  });

  it("una carga normal de la página (sin persisted) no relee", async () => {
    store([papa]);
    await mount();
    store([papa, leche]);
    pageshow(false);
    expect(screen.queryByRole("button", { name: "Leche" })).not.toBeInTheDocument();
  });
});
