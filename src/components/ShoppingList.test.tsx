import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyMenu, withMeal } from "@/lib/menu";
import { MAX_IMPORT_BYTES, loadMenu, saveMenu } from "@/lib/storage";
import type { Item } from "@/lib/types";
import ShoppingList from "./ShoppingList";

const KEY = "lista-mercado:items";
const BACKUP = "lista-mercado:items-backup:";
const MENU_BACKUP = "lista-mercado:menu-backup:";
const menuA = withMeal(emptyMenu(), 0, 0, 0, { adult: "Sopa", baby: "Puré" });
const menuB = withMeal(emptyMenu(), 1, 2, 3, { adult: "Arepa", baby: "" });
const menuFile = (menu: unknown) => ({ version: 1, weeks: menu });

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
  frequency: "Semanal",
  category: "Nevera",
  ...over,
});

const papa = item({ id: "p", name: "Papa", emoji: "🥔", amount: 2, unit: "kg", price: 3000, category: "Verduras" });
const leche = item({ id: "l", name: "Leche", price: 5000, priceMode: "total", frequency: "Quincenal" });
const arrozV1 = { id: "a", name: "Arroz", emoji: "🍚", bought: false, quantity: "2 kg", frequency: "Ocasional", category: "Abarrotes" };

const freqGroup = () => screen.getByRole("group", { name: "Frecuencia" });
const store = (items: Item[]) =>
  localStorage.setItem(KEY, JSON.stringify({ version: 2, items }));
const saved = (): Item[] => JSON.parse(localStorage.getItem(KEY) ?? "null").items;
const nbsp = (text: string | null | undefined) => text?.replace(/\s/g, " ");
const summary = (label: string) =>
  nbsp(
    within(screen.getByRole("region", { name: "Resumen de gasto" })).getByRole("definition", {
      name: label,
    }).textContent,
  );
const liveTotal = (form: ReturnType<typeof within>) => nbsp(form.getByTestId("live-total").textContent);

async function mount() {
  render(<ShoppingList />);
  await screen.findByRole("region", { name: "Resumen de gasto" });
}

function setView(name: "Tabla" | "Tarjetas" | "Modo compra") {
  fireEvent.click(screen.getByRole("button", { name }));
}

function openNewForm() {
  fireEvent.click(screen.getAllByRole("button", { name: /Agregar producto/ })[0]);
  return within(screen.getByRole("dialog", { name: "Agregar producto" }));
}

function openPapaDetail() {
  setView("Tarjetas");
  fireEvent.click(screen.getByRole("button", { name: "Papa" }));
  return within(screen.getByRole("dialog", { name: "Detalle de Papa" }));
}

async function loadFile(content: string, name = "lista.json") {
  const file = new File([content], name, { type: "application/json" });
  await act(async () => {
    fireEvent.change(screen.getByLabelText("Archivo JSON"), { target: { files: [file] } });
  });
}

const urlApi = {
  createObjectURL: Object.getOwnPropertyDescriptor(URL, "createObjectURL"),
  revokeObjectURL: Object.getOwnPropertyDescriptor(URL, "revokeObjectURL"),
};
const storageApi = Object.getOwnPropertyDescriptor(navigator, "storage");

function restore(target: object, key: string, descriptor: PropertyDescriptor | undefined) {
  if (descriptor) Object.defineProperty(target, key, descriptor);
  else Reflect.deleteProperty(target, key);
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  restore(URL, "createObjectURL", urlApi.createObjectURL);
  restore(URL, "revokeObjectURL", urlApi.revokeObjectURL);
  restore(navigator, "storage", storageApi);
});

describe("carga inicial", () => {
  it("lista vacía muestra el estado vacío con Agregar producto y Cargar JSON", async () => {
    await mount();
    const empty = screen.getByText("Tu lista está vacía.").parentElement!;
    expect(within(empty).getByRole("button", { name: "Agregar producto" })).toBeInTheDocument();
    expect(within(empty).getByRole("button", { name: "Cargar JSON" })).toBeInTheDocument();
  });

  it("montar con datos guardados no los reemplaza", async () => {
    store([papa]);
    const before = localStorage.getItem(KEY);
    await mount();
    expect(localStorage.getItem(KEY)).toBe(before);
  });

  it("muestra los productos guardados", async () => {
    store([papa]);
    await mount();
    expect(screen.getByRole("button", { name: "Papa" })).toBeInTheDocument();
  });

  it("pide almacenamiento persistente si el navegador lo permite", async () => {
    const persist = vi.fn().mockResolvedValue(true);
    Object.defineProperty(navigator, "storage", { value: { persist }, configurable: true });
    await mount();
    expect(persist).toHaveBeenCalled();
  });
});

describe("tabla", () => {
  const pechuga = item({ id: "c", name: "Pechuga", amount: 3.5, unit: "kg", note: "3 pechugas", price: 16000, discount: { type: "pct", value: 10 } });

  it("muestra la cantidad con unidad y nota", async () => {
    store([pechuga]);
    await mount();
    setView("Tabla");
    expect(screen.getByText("3,5 kg · 3 pechugas")).toBeInTheDocument();
  });

  it("muestra el precio unitario con el descuento", async () => {
    store([pechuga]);
    await mount();
    setView("Tabla");
    expect(nbsp(screen.getByText(/16\.000 \/ kg/).textContent)).toBe("$ 16.000 / kg · −10 %");
  });

  it("muestra el total del producto", async () => {
    store([pechuga]);
    await mount();
    setView("Tabla");
    const row = screen.getByRole("button", { name: "Pechuga" }).closest("tr")!;
    expect(within(row).getByText(/50\.400/)).toBeInTheDocument();
  });

  it("el nombre de un producto comprado se ve tachado", async () => {
    store([{ ...papa, bought: true }]);
    await mount();
    setView("Tabla");
    expect(screen.getByRole("button", { name: "Papa" })).toHaveClass("line-through");
  });
});

describe("comprado y filtros", () => {
  it("con Ocultar comprados, marcar un producto lo quita de la vista", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    fireEvent.click(screen.getByLabelText("Ocultar comprados"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(screen.queryByRole("button", { name: "Papa" })).not.toBeInTheDocument();
  });

  it("marcar comprado persiste", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(saved().find((i) => i.id === "p")?.bought).toBe(true);
  });

  it("el círculo ✓ de la tarjeta refleja el estado comprado", async () => {
    store([papa]);
    await mount();
    setView("Tarjetas");
    const check = screen.getByRole("button", { name: "Comprado: Papa" });
    fireEvent.click(check);
    expect(check).toHaveAttribute("aria-pressed", "true");
  });

  it("marcar comprado mueve el valor de Por comprar a Gastado", async () => {
    store([papa, leche]);
    await mount();
    setView("Tarjetas");
    expect(summary("Por comprar")).toBe("$ 11.000");
    fireEvent.click(screen.getByRole("button", { name: "Comprado: Papa" }));
    expect([summary("Gastado"), summary("Por comprar"), summary("Total lista")]).toEqual([
      "$ 6.000",
      "$ 5.000",
      "$ 11.000",
    ]);
  });

  it("el contador refleja los productos visibles", async () => {
    store([papa, leche]);
    await mount();
    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "pap" } });
    expect(screen.getByText(/1 de 2 productos visibles/)).toBeInTheDocument();
  });

  it("marcar Semanal y Quincenal muestra ambos y oculta Ocasional", async () => {
    store([papa, leche, item({ id: "a", name: "Arroz", frequency: "Ocasional" })]);
    await mount();
    fireEvent.click(within(freqGroup()).getByRole("checkbox", { name: "Semanal" }));
    fireEvent.click(within(freqGroup()).getByRole("checkbox", { name: "Quincenal" }));
    expect(screen.getByText(/2 de 3 productos visibles/)).toBeInTheDocument();
    expect(screen.queryByText("Arroz")).not.toBeInTheDocument();
  });
});

describe("vistas", () => {
  it("la vista Tabla muestra la tabla y marca su botón", async () => {
    store([papa]);
    await mount();
    setView("Tabla");
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tabla" })).toHaveAttribute("aria-pressed", "true");
  });

  it("la vista Tarjetas quita la tabla y muestra el círculo ✓", async () => {
    store([papa]);
    await mount();
    setView("Tarjetas");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Comprado: Papa" })).toBeInTheDocument();
  });

  it("el Modo compra muestra el progreso de comprados", async () => {
    store([papa]);
    await mount();
    setView("Modo compra");
    expect(screen.getByRole("progressbar", { name: "Productos comprados" })).toBeInTheDocument();
  });

  it("la vista elegida se recuerda", async () => {
    store([papa]);
    await mount();
    setView("Modo compra");
    expect(JSON.parse(localStorage.getItem("lista-mercado:view") ?? "null")).toBe("shop");
  });
});

describe("agregar producto", () => {
  function fillArroz(form: ReturnType<typeof within>) {
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    fireEvent.change(form.getByLabelText("Cantidad o peso"), { target: { value: "2" } });
    fireEvent.change(form.getByLabelText("Unidad"), { target: { value: "kg" } });
    fireEvent.change(form.getByLabelText("Precio por kg"), { target: { value: "4.200" } });
  }

  it("al guardar aparece en la lista y el resumen se actualiza", async () => {
    await mount();
    const form = openNewForm();
    fillArroz(form);
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("button", { name: "Arroz" })).toBeInTheDocument();
    expect(summary("Por comprar")).toBe("$ 8.400");
  });

  it("al guardar persiste", async () => {
    await mount();
    const form = openNewForm();
    fillArroz(form);
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()).toEqual([expect.objectContaining({ name: "Arroz", amount: 2, unit: "kg", price: 4200 })]);
  });

  it("rechaza valores fuera de los límites del modelo", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    fireEvent.change(form.getByLabelText("Cantidad o peso"), { target: { value: "0" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(form.getByRole("alert")).toHaveTextContent(/cantidad/i);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("el campo Emoji arranca vacío con 🛒 como marcador y guarda 🛒 si queda vacío", async () => {
    await mount();
    const form = openNewForm();
    const field = form.getByLabelText("Emoji");
    expect(field).toHaveValue("");
    expect(field).toHaveAttribute("placeholder", "🛒");
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0].emoji).toBe("🛒");
  });

  it("escribir el nombre sugiere emojis sin ponerlos solos", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Bananos" } });
    expect(form.getByRole("button", { name: "Usar emoji 🍌" })).toBeInTheDocument();
    expect(form.getByLabelText("Emoji")).toHaveValue("");
  });

  it("tocar una sugerencia la deja en el campo y se guarda", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Bananos" } });
    fireEvent.click(form.getByRole("button", { name: "Usar emoji 🍌" }));
    expect(form.getByLabelText("Emoji")).toHaveValue("🍌");
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0].emoji).toBe("🍌");
  });

  it("un nombre sin coincidencia no muestra sugerencias", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "xyzzy" } });
    expect(form.queryByRole("button", { name: /Usar emoji/ })).not.toBeInTheDocument();
  });

  it("nunca reutiliza un id existente", async () => {
    store([papa]);
    await mount();
    vi.spyOn(crypto, "randomUUID")
      .mockReturnValueOnce("p" as `${string}-${string}-${string}-${string}-${string}`)
      .mockReturnValueOnce("nuevo" as `${string}-${string}-${string}-${string}-${string}`);
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved().map((i) => i.id)).toEqual(["p", "nuevo"]);
  });
});

describe("detalle", () => {
  it("calcula en vivo el total con descuento en porcentaje", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.change(form.getByLabelText("Precio por kg"), { target: { value: "5000" } });
    fireEvent.change(form.getByLabelText("Descuento"), { target: { value: "10" } });
    expect(liveTotal(form)).toBe("$ 9.000");
  });

  it("calcula en vivo el total con descuento en pesos", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.click(form.getByRole("button", { name: "En pesos" }));
    fireEvent.change(form.getByLabelText("Descuento"), { target: { value: "1.500" } });
    expect(liveTotal(form)).toBe("$ 4.500");
  });

  it("calcula en vivo el total con precio total", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.click(form.getByRole("button", { name: "Precio total" }));
    fireEvent.change(form.getByLabelText("Precio total"), { target: { value: "7000" } });
    expect(liveTotal(form)).toBe("$ 7.000");
  });

  it("guardar persiste precio y descuento", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.click(form.getByRole("button", { name: "En pesos" }));
    fireEvent.change(form.getByLabelText("Descuento"), { target: { value: "1.500" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0]).toMatchObject({ price: 3000, discount: { type: "amount", value: 1500 } });
  });

  it("guardar actualiza el resumen", async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.click(form.getByRole("button", { name: "Precio total" }));
    fireEvent.change(form.getByLabelText("Precio total"), { target: { value: "7000" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(summary("Por comprar")).toBe("$ 7.000");
  });

  it("al abrirse, el foco entra al diálogo", async () => {
    store([papa]);
    await mount();
    openPapaDetail();
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
  });

  it("Escape lo cierra sin guardar", async () => {
    store([papa]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const form = openPapaDetail();
    fireEvent.change(form.getByLabelText("Precio por kg"), { target: { value: "9999" } });
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(saved()[0].price).toBe(3000);
  });

  it("al guardar, el foco vuelve al producto aunque el clic no lo enfocara", async () => {
    store([papa]);
    await mount();
    setView("Tarjetas");
    const opener = screen.getByRole("button", { name: "Papa" });
    fireEvent.click(opener);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Guardar" }));
    expect(document.activeElement).toBe(opener);
  });

  it("con Escape, el foco vuelve al producto en la tabla aunque el clic no lo enfocara", async () => {
    store([papa]);
    await mount();
    setView("Tabla");
    const opener = screen.getByRole("button", { name: "Editar Papa" });
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(document.activeElement).toBe(opener);
  });

  it("al eliminar desde el detalle el foco vuelve al encabezado", async () => {
    store([papa, leche]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    setView("Tabla");
    const opener = screen.getByRole("button", { name: "Papa" });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar producto" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  });
});

describe("deshacer al marcar", () => {
  afterEach(() => vi.useRealTimers());

  async function hidePapa(fakeTimers = false) {
    store([papa, leche]);
    await mount();
    if (fakeTimers) vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    setView("Tabla");
    fireEvent.click(screen.getByLabelText("Ocultar comprados"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
  }

  it("con Ocultar comprados avisa y Deshacer desmarca el producto", async () => {
    await hidePapa();
    const toast = screen.getByRole("status");
    expect(toast).toHaveTextContent("Papa marcado");
    fireEvent.click(within(toast).getByRole("button", { name: "Deshacer" }));
    expect(screen.getByRole("button", { name: "Papa" })).toBeInTheDocument();
    expect(saved().find((i) => i.id === "p")?.bought).toBe(false);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("sin el filtro no hay aviso", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("también avisa en la vista de tarjetas", async () => {
    store([papa, leche]);
    await mount();
    setView("Tarjetas");
    fireEvent.click(screen.getByLabelText("Ocultar comprados"));
    fireEvent.click(screen.getByRole("button", { name: "Comprado: Papa" }));
    expect(screen.getByRole("status")).toHaveTextContent("Papa marcado");
  });

  it("el aviso desaparece a los 5 segundos", async () => {
    await hidePapa(true);
    act(() => {
      vi.advanceTimersByTime(4900);
    });
    expect(screen.getByRole("status")).not.toBeEmptyDOMElement();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("dos productos con el mismo nombre: el segundo aviso dura 5 s completos", async () => {
    const papa2 = { ...papa, id: "p2" };
    store([papa, papa2]);
    await mount();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    setView("Tabla");
    fireEvent.click(screen.getByLabelText("Ocultar comprados"));
    fireEvent.click(screen.getAllByRole("checkbox", { name: "Comprado: Papa" })[0]);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Papa marcado");
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("el aviso desaparece al abrir el detalle de otro producto", async () => {
    await hidePapa();
    fireEvent.click(screen.getByRole("button", { name: "Leche" }));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("la siguiente marca reemplaza el aviso", async () => {
    await hidePapa();
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Leche" }));
    expect(screen.getByRole("status")).toHaveTextContent("Leche marcado");
  });
});

describe("descartar cambios del detalle", () => {
  const dirty = async () => {
    store([papa]);
    await mount();
    const form = openPapaDetail();
    fireEvent.change(form.getByLabelText("Precio por kg"), { target: { value: "9999" } });
    return form;
  };

  it("con cambios, Escape pregunta y cancelar conserva lo escrito", async () => {
    const form = await dirty();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(confirm).toHaveBeenCalledWith("¿Descartar los cambios?");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(form.getByLabelText("Precio por kg")).toHaveValue("9999");
  });

  it("con cambios, la flecha de volver pregunta y aceptar cierra", async () => {
    const form = await dirty();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(form.getByRole("button", { name: "Cerrar" }));
    expect(confirm).toHaveBeenCalledWith("¿Descartar los cambios?");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("con cambios, tocar el fondo pregunta", async () => {
    await dirty();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByTestId("backdrop"));
    expect(confirm).toHaveBeenCalledWith("¿Descartar los cambios?");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("sin cambios cierra sin preguntar", async () => {
    store([papa]);
    await mount();
    const confirm = vi.spyOn(window, "confirm");
    openPapaDetail();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("producto nuevo sin tocar nada: Escape cierra sin preguntar", async () => {
    store([papa]);
    await mount();
    const confirm = vi.spyOn(window, "confirm");
    openNewForm();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("guardar no pregunta", async () => {
    const form = await dirty();
    const confirm = vi.spyOn(window, "confirm");
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("eliminar desde la tabla", () => {
  it("cancelar la confirmación conserva el producto", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Papa" }));
    expect(screen.getByRole("button", { name: "Papa" })).toBeInTheDocument();
  });

  it("confirmar elimina el producto y persiste", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Papa" }));
    expect(screen.queryByRole("button", { name: "Papa" })).not.toBeInTheDocument();
    expect(saved().map((i) => i.id)).toEqual(["l"]);
  });

  it("tras eliminar, el foco vuelve al encabezado", async () => {
    store([papa, leche]);
    await mount();
    setView("Tabla");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const button = screen.getByRole("button", { name: "Eliminar Papa" });
    button.focus();
    fireEvent.click(button);
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  });
});

describe("desmarcar todos", () => {
  const boughtPapa = { ...papa, bought: true };
  const boughtLeche = { ...leche, bought: true };

  it("aceptar desmarca todos los comprados, incluso los ocultos por un filtro, y conserva precios", async () => {
    store([boughtPapa, boughtLeche]);
    await mount();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Papa" } });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(saved().map((i) => [i.bought, i.price])).toEqual([
      [false, 3000],
      [false, 5000],
    ]);
  });

  it("tras desmarcar, el botón queda deshabilitado", async () => {
    store([boughtPapa, boughtLeche]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(screen.getByRole("button", { name: "Desmarcar todos" })).toBeDisabled();
  });

  it("en plural la confirmación dice 2 productos comprados", async () => {
    store([boughtPapa, boughtLeche]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(confirm).toHaveBeenCalledWith("¿Desmarcar 2 productos comprados?");
  });

  it("ya no existe el botón Restablecer filtros", async () => {
    store([papa, leche]);
    await mount();
    expect(screen.queryByRole("button", { name: "Restablecer filtros" })).not.toBeInTheDocument();
  });

  it("cancelar no cambia nada", async () => {
    store([boughtPapa, boughtLeche]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(saved()).toEqual([boughtPapa, boughtLeche]);
  });

  it("en singular la confirmación dice 1 producto comprado", async () => {
    store([boughtPapa, leche]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(confirm).toHaveBeenCalledWith("¿Desmarcar 1 producto comprado?");
  });

  it("sin comprados el botón está deshabilitado", async () => {
    store([papa, leche]);
    await mount();
    expect(screen.getByRole("button", { name: "Desmarcar todos" })).toBeDisabled();
  });
});

describe("descargar JSON", () => {
  function setupDownload() {
    const result = { blob: undefined as Blob | undefined, download: "" };
    URL.createObjectURL = vi.fn((b: Blob) => {
      result.blob = b;
      return "blob:lista";
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      result.download = this.download;
    });
    return result;
  }

  it("usa el nombre lista-del-mercado-AAAA-MM-DD.json", async () => {
    store([papa]);
    await mount();
    const result = setupDownload();
    fireEvent.click(screen.getByRole("button", { name: "Descargar JSON" }));
    expect(result.download).toMatch(/^lista-del-mercado-\d{4}-\d{2}-\d{2}\.json$/);
  });

  it("el archivo trae la lista actual en formato v2", async () => {
    store([papa]);
    await mount();
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    const result = setupDownload();
    fireEvent.click(screen.getByRole("button", { name: "Descargar JSON" }));
    expect(JSON.parse(await result.blob!.text())).toEqual({
      version: 2,
      items: [{ ...papa, bought: true }],
      menu: menuFile(emptyMenu()),
    });
  });

  it("el archivo incluye el menú guardado", async () => {
    store([papa]);
    saveMenu(menuA);
    await mount();
    const result = setupDownload();
    fireEvent.click(screen.getByRole("button", { name: "Descargar JSON" }));
    expect(JSON.parse(await result.blob!.text()).menu).toEqual(menuFile(menuA));
  });

  it("libera la URL temporal después de la descarga", async () => {
    store([papa]);
    await mount();
    setupDownload();
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    fireEvent.click(screen.getByRole("button", { name: "Descargar JSON" }));
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:lista");
  });
});

describe("cargar JSON", () => {
  it("la confirmación dice cuántos productos trae", async () => {
    store([papa]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await loadFile(JSON.stringify({ version: 2, items: [leche] }));
    expect(confirm.mock.calls[0][0]).toMatch(/1 producto\b/);
  });

  it("un v2 confirmado reemplaza la lista y persiste", async () => {
    store([papa]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify({ version: 2, items: [leche] }));
    expect(await screen.findByRole("button", { name: "Leche" })).toBeInTheDocument();
    expect(saved()).toEqual([leche]);
  });

  it("antes de reemplazar respalda la lista actual", async () => {
    store([papa]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify({ version: 2, items: [leche] }));
    const backup = Object.keys(localStorage).find((k) => k.startsWith(BACKUP));
    expect(JSON.parse(localStorage.getItem(backup!) ?? "null").items).toEqual([papa]);
  });

  it("un v1 (arreglo plano) se migra", async () => {
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify([arrozV1]));
    expect(saved()[0]).toMatchObject({ amount: 2, unit: "kg", price: null });
  });

  it("advierte en la confirmación si el archivo trae 0 productos", async () => {
    store([papa]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await loadFile(JSON.stringify({ version: 2, items: [] }));
    expect(confirm.mock.calls[0][0]).toMatch(/0 productos.*vac/);
  });

  it.each([
    ["texto que no es JSON", "{ no es json"],
    ["JSON con forma inválida", JSON.stringify([{ id: "z" }])],
  ])("%s: muestra error y no cambia nada", async (_case, content) => {
    store([papa]);
    await mount();
    const confirm = vi.spyOn(window, "confirm");
    await loadFile(content);
    expect(screen.getByRole("alert")).toHaveTextContent(/no es válido/i);
    expect(confirm).not.toHaveBeenCalled();
    expect(saved()).toEqual([papa]);
  });

  it("un archivo con menú reemplaza lista y menú tras confirmar", async () => {
    store([papa]);
    saveMenu(menuA);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify({ version: 2, items: [leche], menu: menuFile(menuB) }));
    expect(await screen.findByRole("button", { name: "Leche" })).toBeInTheDocument();
    expect(loadMenu().menu).toEqual(menuB);
  });

  it("la confirmación avisa que también se reemplaza el menú", async () => {
    store([papa]);
    await mount();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await loadFile(JSON.stringify({ version: 2, items: [leche], menu: menuFile(menuB) }));
    expect(confirm.mock.calls[0][0]).toMatch(/también.*menú/i);
  });

  it("sin menú guardado no crea respaldo del menú", async () => {
    store([papa]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify({ version: 2, items: [leche], menu: menuFile(menuB) }));
    expect(await screen.findByRole("button", { name: "Leche" })).toBeInTheDocument();
    expect(Object.keys(localStorage).some((k) => k.startsWith(MENU_BACKUP))).toBe(false);
    expect(loadMenu().menu).toEqual(menuB);
  });

  it("si no se puede guardar el menú lo avisa en el estado", async () => {
    store([papa]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const set = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, k, v) {
      if (k === "lista-mercado:menu") throw new Error("quota");
      set.call(this, k, v);
    });
    await loadFile(JSON.stringify({ version: 2, items: [leche], menu: menuFile(menuB) }));
    expect(await screen.findByText(/menú no se pudo guardar/i)).toHaveAttribute("role", "status");
  });

  it("antes de reemplazar el menú respalda el actual", async () => {
    store([papa]);
    saveMenu(menuA);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify({ version: 2, items: [leche], menu: menuFile(menuB) }));
    const backup = Object.keys(localStorage).find((k) => k.startsWith(MENU_BACKUP));
    expect(JSON.parse(localStorage.getItem(backup!) ?? "null")).toEqual(menuFile(menuA));
  });

  it("un archivo sin menú conserva el menú actual", async () => {
    store([papa]);
    saveMenu(menuA);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify({ version: 2, items: [leche] }));
    expect(await screen.findByRole("button", { name: "Leche" })).toBeInTheDocument();
    expect(loadMenu().menu).toEqual(menuA);
  });

  it("un menú inválido muestra error y no cambia lista ni menú", async () => {
    store([papa]);
    saveMenu(menuA);
    await mount();
    const confirm = vi.spyOn(window, "confirm");
    await loadFile(JSON.stringify({ version: 2, items: [leche], menu: { version: 1, weeks: [] } }));
    expect(screen.getByRole("alert")).toHaveTextContent(/no es válido/i);
    expect(confirm).not.toHaveBeenCalled();
    expect(saved()).toEqual([papa]);
    expect(loadMenu().menu).toEqual(menuA);
  });

  it("un archivo demasiado grande se rechaza sin leerlo", async () => {
    store([papa]);
    await mount();
    const file = new File(["x"], "grande.json");
    Object.defineProperty(file, "size", { value: MAX_IMPORT_BYTES + 1 });
    const text = vi.spyOn(file, "text");
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Archivo JSON"), { target: { files: [file] } });
    });
    expect(screen.getByRole("alert")).toHaveTextContent(/grande/i);
    expect(text).not.toHaveBeenCalled();
  });
});

describe("guardado no disponible", () => {
  function mountWithoutBackup() {
    const raw = JSON.stringify({ version: 1, items: [arrozV1] });
    localStorage.setItem(KEY, raw);
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    return { raw, setItem };
  }

  it("si canSave es false muestra un aviso para descargar el JSON", async () => {
    mountWithoutBackup();
    await mount();
    expect(screen.getByRole("alert")).toHaveTextContent(/Descarga el JSON/);
  });

  it("si canSave es false no escribe la lista", async () => {
    const { raw, setItem } = mountWithoutBackup();
    await mount();
    setItem.mockClear();
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Arroz" }));
    expect(setItem.mock.calls.some(([k]) => k === KEY)).toBe(false);
    expect(localStorage.getItem(KEY)).toBe(raw);
  });

  it("si saveItems falla muestra el aviso", async () => {
    store([papa]);
    await mount();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    setView("Tabla");
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Descarga el JSON/);
  });
});
