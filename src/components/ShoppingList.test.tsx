import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_CATEGORIES } from "@/lib/categories";
import { emptyMenu, withMeal } from "@/lib/menu";
import { MAX_IMPORT_BYTES, loadMenu, saveMenu } from "@/lib/storage";
import type { Item } from "@/lib/types";
import { setViewport } from "@/test-utils/viewport";
import ShoppingList from "./ShoppingList";
import { clickMenuAction, inShop } from "@/test-utils/menu";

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
  paused: false,
  frequency: "Semanal",
  category: "Nevera",
  ...over,
});

const papa = item({ id: "p", name: "Papa", emoji: "🥔", amount: 2, unit: "kg", price: 3000, category: "Verduras" });
const leche = item({ id: "l", name: "Leche", price: 5000, priceMode: "total", frequency: "Quincenal" });
const arrozV1 = { id: "a", name: "Arroz", emoji: "🍚", bought: false, quantity: "2 kg", frequency: "Ocasional", category: "Abarrotes" };

const freqGroup = () => screen.getByRole("group", { name: "Frecuencia" });
const store = (items: Item[]) =>
  localStorage.setItem(KEY, JSON.stringify({ version: 5, items }));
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

const showCards = () => setViewport("narrow");

function setView(name: "Organizar" | "Modo compra") {
  fireEvent.click(screen.getByRole("button", { name }));
}

function openNewForm() {
  fireEvent.click(screen.getAllByRole("button", { name: /Agregar producto/ })[0]);
  return within(screen.getByRole("dialog", { name: "Agregar producto" }));
}

function openPapaDetail() {
  showCards();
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

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("lista-mercado:view", JSON.stringify("organize"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  restore(URL, "createObjectURL", urlApi.createObjectURL);
  restore(URL, "revokeObjectURL", urlApi.revokeObjectURL);
  restore(navigator, "storage", storageApi);
});

describe("carga inicial", () => {
  it("lista vacía muestra el estado vacío con Agregar producto y Restaurar copia", async () => {
    await mount();
    const empty = screen.getByText("Tu lista está vacía.").parentElement!;
    expect(within(empty).getByRole("button", { name: "Agregar producto" })).toBeInTheDocument();
    expect(within(empty).getByRole("button", { name: "Restaurar copia" })).toBeInTheDocument();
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
    setView("Organizar");
    expect(within(screen.getByRole("table")).getByText("3,5 kg · 3 pechugas")).toBeInTheDocument();
  });

  it("muestra el precio unitario con el descuento", async () => {
    store([pechuga]);
    await mount();
    setView("Organizar");
    expect(nbsp(screen.getByText(/16\.000 \/ kg/).textContent)).toBe("$ 16.000 / kg · −10 %");
  });

  it("muestra el total del producto", async () => {
    store([pechuga]);
    await mount();
    setView("Organizar");
    const row = screen.getByRole("button", { name: "Pechuga" }).closest("tr")!;
    expect(within(row).getByText(/50\.400/)).toBeInTheDocument();
  });

  it("el nombre de un producto comprado se ve tachado", async () => {
    store([{ ...papa, bought: true }]);
    await mount();
    setView("Organizar");
    expect(screen.getByRole("button", { name: "Papa" })).toHaveClass("line-through");
  });
});

describe("comprado y filtros", () => {
  it("con Ocultar comprados, marcar un producto lo quita de la vista", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
    fireEvent.click(screen.getByRole("switch", { name: "Ocultar comprados" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(screen.queryByRole("button", { name: "Papa" })).not.toBeInTheDocument();
  });

  it("marcar comprado persiste", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(saved().find((i) => i.id === "p")?.bought).toBe(true);
  });

  it("el círculo ✓ de la tarjeta refleja el estado comprado", async () => {
    store([papa]);
    await mount();
    showCards();
    const check = screen.getByRole("button", { name: "Comprado: Papa" });
    fireEvent.click(check);
    expect(check).toHaveAttribute("aria-pressed", "true");
  });

  it("marcar comprado mueve el valor de Por comprar a Gastado", async () => {
    store([papa, leche]);
    await mount();
    showCards();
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
    fireEvent.click(within(freqGroup()).getByRole("checkbox", { name: "Cada semana" }));
    fireEvent.click(within(freqGroup()).getByRole("checkbox", { name: "Cada 15 días" }));
    expect(screen.getByText(/2 de 3 productos visibles/)).toBeInTheDocument();
    expect(screen.queryByText("Arroz")).not.toBeInTheDocument();
  });
});

describe("vistas", () => {
  it("el selector ofrece solo Modo compra y Organizar", async () => {
    store([papa]);
    await mount();
    const names = within(screen.getByRole("group", { name: "Vista" }))
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(names).toEqual(["Modo compra", "Organizar"]);
  });

  it("Modo compra es la vista por defecto", async () => {
    store([papa]);
    localStorage.removeItem("lista-mercado:view");
    await mount();
    expect(screen.getByRole("button", { name: "Modo compra" })).toHaveAttribute("aria-pressed", "true");
  });

  it("un valor guardado antiguo (cards) abre en Modo compra", async () => {
    store([papa]);
    localStorage.setItem("lista-mercado:view", JSON.stringify("cards"));
    await mount();
    expect(screen.getByRole("button", { name: "Modo compra" })).toHaveAttribute("aria-pressed", "true");
  });

  it("en Organizar, la tabla va en un contenedor max-sm:hidden", async () => {
    store([papa]);
    await mount();
    const wrapper = screen.getByRole("table").closest("div[class~='max-sm:hidden']");
    expect(wrapper).not.toBeNull();
    expect(wrapper).not.toHaveClass("sm:hidden");
  });

  it("en Organizar a 375 px, las tarjetas están en un contenedor sm:hidden y la tabla no se muestra", async () => {
    store([papa]);
    await mount();
    showCards();
    const check = screen.getByRole("button", { name: "Comprado: Papa" });
    expect(check.closest("div[class~='sm:hidden']")).not.toBeNull();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("Organizar monta una tabla y una lista de tarjetas a la vez", async () => {
    store([papa]);
    await mount();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(document.querySelectorAll("div[class~='sm:hidden'] > ul")).toHaveLength(1);
  });

  it("Modo compra no muestra la tabla en ningún ancho", async () => {
    store([papa]);
    await mount();
    setView("Modo compra");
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

  it("el error de la cantidad sale bajo su campo, lo marca inválido y recibe el foco", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    fireEvent.change(form.getByLabelText("Cantidad o peso"), { target: { value: "0" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    const field = form.getByLabelText("Cantidad o peso");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(/cantidad/i);
    expect(field.closest("div")).toContainElement(form.getByRole("alert"));
    expect(field).toHaveFocus();
  });

  it("el error del precio sale bajo el precio y el foco va a ese campo", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    fireEvent.change(form.getByLabelText("Precio por und"), { target: { value: "abc" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    const field = form.getByLabelText("Precio por und");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(/precio/i);
    expect(field).toHaveFocus();
    expect(form.getByLabelText("Cantidad o peso")).not.toHaveAttribute("aria-invalid");
  });

  it("el nombre vacío marca el campo Nombre", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    const field = form.getByLabelText("Nombre");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Escribe el nombre del producto.");
    expect(field).toHaveFocus();
  });

  it("con varios errores el foco va al primer campo con error", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Cantidad o peso"), { target: { value: "0" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(form.getByLabelText("Nombre")).toHaveAttribute("aria-invalid", "true");
    expect(form.getByLabelText("Cantidad o peso")).toHaveAttribute("aria-invalid", "true");
    expect(form.getByLabelText("Cantidad o peso")).toHaveFocus();
  });

  it("al corregir y guardar ya no quedan errores", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("los campos del formulario usan un borde con contraste, no comment ni terminal-black", async () => {
    await mount();
    const form = openNewForm();
    for (const label of ["Nombre", "Cantidad o peso"]) {
      expect(form.getByLabelText(label)).toHaveClass("border-fg-dark/60");
      expect(form.getByLabelText(label)).not.toHaveClass("border-comment", "border-terminal-black");
    }
  });

  it("el placeholder del formulario usa fg-dark, no comment", async () => {
    await mount();
    const field = openNewForm().getByLabelText("Nombre");
    expect(field).toHaveClass("placeholder:text-fg-dark");
    expect(field).not.toHaveClass("placeholder:text-comment");
  });

  it("el buscador y los selectores de filtro usan el borde con contraste", async () => {
    store([papa]);
    await mount();
    expect(screen.getByLabelText("Buscar")).toHaveClass("border-fg-dark/60");
    expect(screen.getByLabelText("Buscar")).not.toHaveClass("border-comment");
    expect(screen.getByRole("group", { name: "Vista" })).toHaveClass("border-fg-dark/60");
  });

  it("el campo Emoji arranca vacío; si queda vacío se guarda el sugerido por el nombre", async () => {
    await mount();
    const form = openNewForm();
    const field = form.getByLabelText("Emoji");
    expect(field).toHaveValue("");
    expect(field).toHaveAttribute("placeholder", "🛒");
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Arroz" } });
    expect(field).toHaveAttribute("placeholder", "🍚");
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    expect(saved()[0].emoji).toBe("🍚");
  });

  it("sin sugerencia para el nombre, un emoji vacío se guarda como 🛒", async () => {
    await mount();
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: "Cosa rara" } });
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
    showCards();
    const opener = screen.getByRole("button", { name: "Papa" });
    fireEvent.click(opener);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Guardar" }));
    expect(document.activeElement).toBe(opener);
  });

  it("con Escape, el foco vuelve al producto en la tabla aunque el clic no lo enfocara", async () => {
    store([papa]);
    await mount();
    setView("Organizar");
    const opener = screen.getByRole("button", { name: "Editar Papa" });
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(document.activeElement).toBe(opener);
  });

  it("al eliminar desde el detalle el foco vuelve al encabezado", async () => {
    store([papa, leche]);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    setView("Organizar");
    const opener = screen.getByRole("button", { name: "Papa" });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar producto" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  });
});

describe("deshacer al marcar", () => {
  afterEach(() => vi.useRealTimers());

  // La primera región de estado es la de avisos generales; la última, la de Deshacer.
  const undoToast = () => screen.getAllByRole("status").at(-1)!;

  async function hidePapa(fakeTimers = false) {
    store([papa, leche]);
    await mount();
    if (fakeTimers) vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    setView("Organizar");
    fireEvent.click(screen.getByRole("switch", { name: "Ocultar comprados" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
  }

  it("con Ocultar comprados avisa y Deshacer desmarca el producto", async () => {
    await hidePapa();
    const toast = undoToast();
    expect(toast).toHaveTextContent("Papa marcado");
    fireEvent.click(within(toast).getByRole("button", { name: "Deshacer" }));
    expect(screen.getByRole("button", { name: "Papa" })).toBeInTheDocument();
    expect(saved().find((i) => i.id === "p")?.bought).toBe(false);
    expect(undoToast()).toBeEmptyDOMElement();
  });

  it("tras Deshacer, el foco pasa al encabezado", async () => {
    await hidePapa();
    fireEvent.click(within(undoToast()).getByRole("button", { name: "Deshacer" }));
    expect(screen.getByRole("heading", { name: "Lista del mercado" })).toHaveFocus();
  });

  it("sin el filtro no hay aviso", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(undoToast()).toBeEmptyDOMElement();
  });

  it("también avisa en la vista de tarjetas", async () => {
    store([papa, leche]);
    await mount();
    showCards();
    fireEvent.click(screen.getByRole("switch", { name: "Ocultar comprados" }));
    fireEvent.click(screen.getByRole("button", { name: "Comprado: Papa" }));
    expect(undoToast()).toHaveTextContent("Papa marcado");
  });

  it("el aviso desaparece a los 5 segundos", async () => {
    await hidePapa(true);
    act(() => {
      vi.advanceTimersByTime(4900);
    });
    expect(undoToast()).not.toBeEmptyDOMElement();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(undoToast()).toBeEmptyDOMElement();
  });

  it("dos productos con el mismo nombre: el segundo aviso dura 5 s completos", async () => {
    const papa2 = { ...papa, id: "p2" };
    store([papa, papa2]);
    await mount();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    setView("Organizar");
    fireEvent.click(screen.getByRole("switch", { name: "Ocultar comprados" }));
    fireEvent.click(screen.getAllByRole("checkbox", { name: "Comprado: Papa" })[0]);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(undoToast()).toHaveTextContent("Papa marcado");
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(undoToast()).toBeEmptyDOMElement();
  });

  it("el aviso desaparece al abrir el detalle de otro producto", async () => {
    await hidePapa();
    fireEvent.click(screen.getByRole("button", { name: "Leche" }));
    expect(undoToast()).toBeEmptyDOMElement();
  });

  it("la siguiente marca reemplaza el aviso", async () => {
    await hidePapa();
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Leche" }));
    expect(undoToast()).toHaveTextContent("Leche marcado");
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
    setView("Organizar");
    vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Papa" }));
    expect(screen.getByRole("button", { name: "Papa" })).toBeInTheDocument();
  });

  it("confirmar elimina el producto y persiste", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Papa" }));
    expect(screen.queryByRole("button", { name: "Papa" })).not.toBeInTheDocument();
    expect(saved().map((i) => i.id)).toEqual(["l"]);
  });

  it("tras eliminar, el foco vuelve al encabezado", async () => {
    store([papa, leche]);
    await mount();
    setView("Organizar");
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
    inShop();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Papa" } });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(saved().map((i) => [i.bought, i.price])).toEqual([
      [false, 3000],
      [false, 5000],
    ]);
  });

  it("tras desmarcar en escritorio, el foco pasa al encabezado", async () => {
    store([boughtPapa, boughtLeche]);
    await mount();
    inShop();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(screen.getByRole("heading", { name: "Lista del mercado" })).toHaveFocus();
  });

  it("tras desmarcar, el botón queda deshabilitado", async () => {
    store([boughtPapa, boughtLeche]);
    await mount();
    inShop();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(screen.getByRole("button", { name: "Desmarcar todos" })).toBeDisabled();
  });

  it("en plural la confirmación dice 2 productos comprados", async () => {
    store([boughtPapa, boughtLeche]);
    await mount();
    inShop();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(confirm).toHaveBeenCalledWith("¿Desmarcar 2 productos comprados?");
  });

  it("ya no existe el botón Restablecer filtros", async () => {
    store([papa, leche]);
    await mount();
    inShop();
    expect(screen.queryByRole("button", { name: "Restablecer filtros" })).not.toBeInTheDocument();
  });

  it("cancelar no cambia nada", async () => {
    store([boughtPapa, boughtLeche]);
    await mount();
    inShop();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(saved()).toEqual([boughtPapa, boughtLeche]);
  });

  it("en singular la confirmación dice 1 producto comprado", async () => {
    store([boughtPapa, leche]);
    await mount();
    inShop();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todos" }));
    expect(confirm).toHaveBeenCalledWith("¿Desmarcar 1 producto comprado?");
  });

  it("sin comprados el botón está deshabilitado", async () => {
    store([papa, leche]);
    await mount();
    inShop();
    expect(screen.getByRole("button", { name: "Desmarcar todos" })).toBeDisabled();
  });
});

describe("guardar copia de seguridad", () => {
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
    clickMenuAction("Guardar copia de seguridad");
    expect(result.download).toMatch(/^lista-del-mercado-\d{4}-\d{2}-\d{2}\.json$/);
  });

  it("el archivo trae la lista actual en formato v5, con las categorías", async () => {
    store([papa]);
    await mount();
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    const result = setupDownload();
    clickMenuAction("Guardar copia de seguridad");
    expect(JSON.parse(await result.blob!.text())).toEqual({
      version: 5,
      items: [{ ...papa, bought: true }],
      menu: menuFile(emptyMenu()),
      categories: { version: 2, categories: [...DEFAULT_CATEGORIES, "Verduras"] },
    });
  });

  it("el archivo incluye el menú guardado", async () => {
    store([papa]);
    saveMenu(menuA);
    await mount();
    const result = setupDownload();
    clickMenuAction("Guardar copia de seguridad");
    expect(JSON.parse(await result.blob!.text()).menu).toEqual(menuFile(menuA));
  });

  it("avisa con un mensaje de estado cuántos productos se respaldaron", async () => {
    store([papa, leche]);
    await mount();
    setupDownload();
    clickMenuAction("Guardar copia de seguridad");
    expect(screen.getByText("Respaldo descargado: 2 productos y menú")).toHaveAttribute("role", "status");
  });

  it("con historial guardado el aviso dice productos, menú e historial", async () => {
    store([papa, leche]);
    localStorage.setItem(
      "lista-mercado:history",
      JSON.stringify({ version: 2, purchases: [{ id: "h", date: "2026-11-03", items: [], spent: 0 }] }),
    );
    await mount();
    setupDownload();
    clickMenuAction("Guardar copia de seguridad");
    expect(screen.getByText("Respaldo descargado: 2 productos, menú e historial")).toHaveAttribute("role", "status");
  });

  it("el aviso usa el singular con un producto", async () => {
    store([papa]);
    await mount();
    setupDownload();
    clickMenuAction("Guardar copia de seguridad");
    expect(screen.getByText("Respaldo descargado: 1 producto y menú")).toHaveAttribute("role", "status");
  });

  it("libera la URL temporal después de la descarga", async () => {
    store([papa]);
    await mount();
    setupDownload();
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    clickMenuAction("Guardar copia de seguridad");
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:lista");
  });
});

describe("restaurar copia", () => {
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
    // Una copia vieja con Nevera pasa a la categoría que dice el nombre.
    expect(saved()).toEqual([{ ...leche, category: "Lácteos y huevos" }]);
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
    expect(screen.getByRole("alert")).toHaveTextContent(/Guarda una copia de seguridad/);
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
    setView("Organizar");
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Guarda una copia de seguridad/);
  });
});

describe("guardar compra de hoy", () => {
  const HISTORY = "lista-mercado:history";
  const HISTORY_BACKUP = "lista-mercado:history-backup:";
  const boughtPapa = { ...papa, bought: true };
  const boughtLeche = { ...leche, bought: true };
  const history = (): { id: string; date: string; items: { id: string; total: number | null }[]; spent: number }[] =>
    JSON.parse(localStorage.getItem(HISTORY) ?? "null")?.purchases ?? [];
  const saveButton = () => {
    inShop();
    return screen.getByRole("button", { name: "Terminar y guardar compra" });
  };
  const day = (iso: string) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${iso}T12:00:00`));
  };
  const earlier = {
    id: "viejo",
    date: "2026-12-01",
    items: [],
    spent: 0,
  };
  const savedToday = (id = "hoy") => ({ ...earlier, id, date: "2026-12-08" });

  it("está deshabilitado sin productos comprados", async () => {
    store([papa]);
    await mount();
    expect(saveButton()).toBeDisabled();
  });

  it("se habilita al marcar un producto como comprado", async () => {
    store([boughtPapa]);
    await mount();
    expect(saveButton()).toBeEnabled();
  });

  it("guarda solo los comprados con la fecha local de hoy y el gasto", async () => {
    store([boughtPapa, leche]);
    day("2026-12-08");
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    fireEvent.click(saveButton());
    const [purchase] = history();
    expect(purchase.date).toBe("2026-12-08");
    expect(purchase.spent).toBe(6000);
    expect(purchase.items).toEqual([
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
    ]);
  });

  it("guarda con total nulo el producto comprado sin precio", async () => {
    store([{ ...boughtPapa, price: null }]);
    day("2026-12-08");
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    fireEvent.click(saveButton());
    expect(history()[0].items[0].total).toBeNull();
    expect(history()[0].spent).toBe(0);
  });

  it("muestra un mensaje de estado al guardar", async () => {
    store([boughtPapa, boughtLeche]);
    day("2026-12-08");
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    fireEvent.click(saveButton());
    expect(screen.getByText(/Compra guardada: 2 productos/)).toBeInTheDocument();
  });

  it("pregunta con el conteo si desmarcar los comprados", async () => {
    store([boughtPapa, boughtLeche]);
    day("2026-12-08");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    fireEvent.click(saveButton());
    expect(confirm).toHaveBeenCalledWith("Compra guardada. ¿Desmarcar los 2 comprados para el próximo mercado?");
  });

  it("usa el singular cuando es un solo producto", async () => {
    store([boughtPapa]);
    day("2026-12-08");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    fireEvent.click(saveButton());
    expect(confirm).toHaveBeenCalledWith("Compra guardada. ¿Desmarcar el producto comprado para el próximo mercado?");
  });

  it("al desmarcar tras guardar, el foco pasa al encabezado", async () => {
    store([boughtPapa]);
    day("2026-12-08");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await mount();
    fireEvent.click(saveButton());
    expect(screen.getByRole("heading", { name: "Lista del mercado" })).toHaveFocus();
  });

  it("si se acepta, desmarca todos y conserva sus precios", async () => {
    store([boughtPapa, boughtLeche]);
    day("2026-12-08");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await mount();
    fireEvent.click(saveButton());
    expect(saved()).toEqual([papa, leche]);
    expect(history()).toHaveLength(1);
  });

  it("si no se acepta, los deja marcados", async () => {
    store([boughtPapa, boughtLeche]);
    day("2026-12-08");
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await mount();
    fireEvent.click(saveButton());
    expect(saved()).toEqual([boughtPapa, boughtLeche]);
    expect(history()).toHaveLength(1);
  });

  describe("ya hay una compra de hoy", () => {
    async function openChoice() {
      store([boughtPapa]);
      localStorage.setItem(HISTORY, JSON.stringify({ version: 2, purchases: [earlier, savedToday()] }));
      day("2026-12-08");
      await mount();
      fireEvent.click(saveButton());
      return within(screen.getByRole("dialog", { name: /Ya guardaste una compra hoy/ }));
    }

    it("pregunta con tres opciones y no guarda todavía", async () => {
      const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
      const dialog = await openChoice();
      expect(dialog.getByText("Ya guardaste una compra hoy. ¿Reemplazarla o agregar otra?")).toBeInTheDocument();
      expect(dialog.getAllByRole("button").map((b) => b.textContent)).toEqual([
        "Cancelar",
        "Reemplazar",
        "Agregar otra",
      ]);
      expect(history()).toHaveLength(2);
      expect(confirm).not.toHaveBeenCalled();
    });

    it("Reemplazar deja una sola compra de hoy y respalda el historial anterior", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(false);
      const dialog = await openChoice();
      fireEvent.click(dialog.getByRole("button", { name: "Reemplazar" }));
      expect(history().map((p) => p.id)).toHaveLength(2);
      expect(history().some((p) => p.id === "hoy")).toBe(false);
      expect(history()[0].id).toBe("viejo");
      const backup = Object.keys(localStorage).find((k) => k.startsWith(HISTORY_BACKUP));
      expect(JSON.parse(localStorage.getItem(backup!) ?? "null").purchases.map((p: { id: string }) => p.id)).toEqual(["hoy"]);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("Agregar otra es el botón principal y Reemplazar el secundario", async () => {
      const dialog = await openChoice();
      expect(dialog.getByRole("button", { name: "Agregar otra" })).toHaveClass("bg-blue");
      expect(dialog.getByRole("button", { name: "Reemplazar" })).not.toHaveClass("bg-blue");
    });

    it("con una compra hoy dice cuántos productos y cuánto gasto se reemplazan", async () => {
      store([boughtPapa]);
      const today = { ...savedToday(), items: [{ ...boughtPapa, total: 6000 }, { ...boughtLeche, total: 5000 }], spent: 11000 };
      localStorage.setItem(HISTORY, JSON.stringify({ version: 2, purchases: [earlier, today] }));
      day("2026-12-08");
      await mount();
      fireEvent.click(saveButton());
      const dialog = within(screen.getByRole("dialog"));
      expect(nbsp(dialog.getByText(/se reemplazará por esta/).textContent)).toBe(
        "La compra de hoy (2 productos, $ 11.000) se reemplazará por esta.",
      );
    });

    it("con varias compras hoy dice cuántas se reemplazan", async () => {
      store([boughtPapa]);
      localStorage.setItem(HISTORY, JSON.stringify({ version: 2, purchases: [savedToday("a"), savedToday("b"), savedToday("c")] }));
      day("2026-12-08");
      await mount();
      fireEvent.click(saveButton());
      expect(within(screen.getByRole("dialog")).getByText("Las 3 compras de hoy se reemplazarán por esta.")).toBeInTheDocument();
    });

    it("el foco inicial está en Cancelar", async () => {
      const dialog = await openChoice();
      expect(dialog.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    });

    it("Tab en el último botón vuelve al primero y Shift+Tab en el primero va al último", async () => {
      const dialog = await openChoice();
      const [first, , last] = dialog.getAllByRole("button");
      last.focus();
      fireEvent.keyDown(last, { key: "Tab" });
      expect(first).toHaveFocus();
      fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
      expect(last).toHaveFocus();
    });

    it("usa el historial vigente al elegir, no el de cuando se abrió", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(false);
      const dialog = await openChoice();
      const outside = { ...earlier, id: "fuera", date: "2026-11-20" };
      localStorage.setItem(HISTORY, JSON.stringify({ version: 2, purchases: [earlier, savedToday(), outside] }));
      fireEvent.click(dialog.getByRole("button", { name: "Agregar otra" }));
      expect(history().map((p) => p.id)).toContain("fuera");
      expect(history()).toHaveLength(4);
    });

    it("Agregar otra conserva la de hoy y suma una nueva", async () => {
      vi.spyOn(window, "confirm").mockReturnValue(false);
      const dialog = await openChoice();
      fireEvent.click(dialog.getByRole("button", { name: "Agregar otra" }));
      expect(history()).toHaveLength(3);
      expect(history().filter((p) => p.date === "2026-12-08")).toHaveLength(2);
    });

    it("Cancelar no guarda ni pregunta por desmarcar", async () => {
      const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
      const dialog = await openChoice();
      fireEvent.click(dialog.getByRole("button", { name: "Cancelar" }));
      expect(history()).toHaveLength(2);
      expect(confirm).not.toHaveBeenCalled();
      expect(saved()).toEqual([boughtPapa]);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("Escape cancela y el foco vuelve al botón de guardar", async () => {
      await openChoice();
      fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(history()).toHaveLength(2);
      expect(saveButton()).toHaveFocus();
    });
  });

  it("no guarda ni pierde nada si el historial dañado no se pudo respaldar", async () => {
    store([boughtPapa]);
    localStorage.setItem(HISTORY, "{no es json");
    day("2026-12-08");
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
      if (key.startsWith(HISTORY_BACKUP)) throw new Error("cuota");
      return setItem.call(this, key, value);
    });
    await mount();
    fireEvent.click(saveButton());
    expect(localStorage.getItem(HISTORY)).toBe("{no es json");
    expect(screen.getByRole("alert")).toHaveTextContent(/no se guardó la compra/);
  });

  it("cargar un JSON con historial respalda el actual antes de reemplazarlo", async () => {
    store([papa]);
    localStorage.setItem(HISTORY, JSON.stringify({ version: 2, purchases: [earlier] }));
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const incoming = { ...earlier, id: "nuevo", date: "2026-11-01" };
    await loadFile(JSON.stringify({ version: 2, items: [leche], history: { version: 2, purchases: [incoming] } }));
    await screen.findByRole("button", { name: "Leche" });
    expect(history()).toEqual([incoming]);
    const backup = Object.keys(localStorage).find((k) => k.startsWith(HISTORY_BACKUP));
    expect(JSON.parse(localStorage.getItem(backup!) ?? "null").purchases).toEqual([earlier]);
  });

  it("cargar un JSON sin historial no toca el historial", async () => {
    store([papa]);
    const text = JSON.stringify({ version: 2, purchases: [earlier] });
    localStorage.setItem(HISTORY, text);
    await mount();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await loadFile(JSON.stringify({ version: 2, items: [leche] }));
    await screen.findByRole("button", { name: "Leche" });
    expect(localStorage.getItem(HISTORY)).toBe(text);
  });
});

describe("cambios desde otra pestaña", () => {
  const storageEvent = (key: string, newValue: string | null) =>
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key, newValue }));
    });
  const raw = (key: string) => localStorage.getItem(key);

  it("recarga la lista cuando otra pestaña la guarda, sin escribir", async () => {
    store([papa]);
    await mount();
    store([papa, leche]);
    const spy = vi.spyOn(Storage.prototype, "setItem");
    storageEvent(KEY, raw(KEY));
    expect(screen.getByRole("button", { name: "Leche" })).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });

  it("marcar tras un cambio externo conserva ambos cambios", async () => {
    store([papa, leche]);
    await mount();
    store([papa, { ...leche, bought: true }]);
    storageEvent(KEY, raw(KEY));
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(saved().map((i) => i.bought)).toEqual([true, true]);
  });

  it("recarga los filtros y la vista guardados por otra pestaña", async () => {
    store([papa, leche]);
    await mount();
    localStorage.setItem("lista-mercado:filters-list", JSON.stringify({ search: "pap", category: "", frequency: [], hideBought: false }));
    storageEvent("lista-mercado:filters-list", raw("lista-mercado:filters-list"));
    expect(screen.getByLabelText("Buscar")).toHaveValue("pap");
    expect(screen.queryByRole("button", { name: "Leche" })).not.toBeInTheDocument();
    localStorage.setItem("lista-mercado:view", JSON.stringify("shop"));
    storageEvent("lista-mercado:view", raw("lista-mercado:view"));
    expect(screen.getByRole("button", { name: "Modo compra" })).toHaveAttribute("aria-pressed", "true");
  });

  it("guardar el detalle conserva el comprado que llegó de otra pestaña", async () => {
    store([papa, leche]);
    await mount();
    const form = openPapaDetail();
    store([{ ...papa, bought: true }, leche]);
    storageEvent(KEY, raw(KEY));
    fireEvent.change(form.getByLabelText(/Nota/), { target: { value: "orgánica" } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
    const p = saved().find((i) => i.id === "p");
    expect(p?.bought).toBe(true);
    expect(p?.note).toBe("orgánica");
  });

  it("JSON dañado desde otra pestaña no sobrescribe la lista", async () => {
    store([papa]);
    await mount();
    localStorage.setItem(KEY, "{dañado");
    const spy = vi.spyOn(Storage.prototype, "setItem");
    storageEvent(KEY, raw(KEY));
    expect(spy.mock.calls.some(([k]) => k === KEY)).toBe(false);
    expect(screen.getByRole("region", { name: "Resumen de gasto" })).toBeInTheDocument();
  });

  it("ignora eventos de otras claves", async () => {
    store([papa]);
    await mount();
    store([papa, leche]);
    storageEvent("otra-cosa", "x");
    expect(screen.queryByRole("button", { name: "Leche" })).not.toBeInTheDocument();
  });
});

describe("avisos de estado", () => {
  afterEach(() => vi.useRealTimers());

  async function addProduct(name: string) {
    const form = openNewForm();
    fireEvent.change(form.getByLabelText("Nombre"), { target: { value: name } });
    fireEvent.click(form.getByRole("button", { name: "Guardar" }));
  }

  const advance = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });

  async function mountWithFakeTimers() {
    store([papa]);
    await mount();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  }

  it("agregar un producto avisa '<nombre> agregado' como estado", async () => {
    await mount();
    await addProduct("Arroz");
    expect(screen.getByText("Arroz agregado")).toHaveAttribute("role", "status");
  });

  it("editar un producto existente no muestra 'agregado'", async () => {
    store([papa]);
    await mount();
    showCards();
    fireEvent.click(screen.getByRole("button", { name: "Papa" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Guardar" }));
    expect(screen.queryByText(/agregado$/)).not.toBeInTheDocument();
  });

  it("el aviso sigue a los 5,9 s", async () => {
    await mountWithFakeTimers();
    await addProduct("Arroz");
    advance(5900);
    expect(screen.getByText("Arroz agregado")).toBeInTheDocument();
  });

  it("el aviso desaparece a los 6 s", async () => {
    await mountWithFakeTimers();
    await addProduct("Arroz");
    advance(6100);
    expect(screen.queryByText("Arroz agregado")).not.toBeInTheDocument();
  });

  it("un aviso nuevo reinicia los 6 s", async () => {
    await mountWithFakeTimers();
    await addProduct("Arroz");
    advance(4000);
    await addProduct("Frijol");
    advance(4000);
    expect(screen.getByText("Frijol agregado")).toBeInTheDocument();
  });

  it("el aviso nuevo reemplaza al anterior", async () => {
    await mount();
    await addProduct("Arroz");
    await addProduct("Frijol");
    expect(screen.queryByText("Arroz agregado")).not.toBeInTheDocument();
  });

  it("la siguiente acción quita el aviso de éxito", async () => {
    store([papa]);
    await mount();
    await addProduct("Arroz");
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(screen.queryByText("Arroz agregado")).not.toBeInTheDocument();
  });

  it("abrir un producto quita el aviso de éxito", async () => {
    await mount();
    await addProduct("Arroz");
    fireEvent.click(screen.getByRole("button", { name: "Arroz" }));
    expect(screen.queryByText("Arroz agregado")).not.toBeInTheDocument();
  });

  it("un error no desaparece con el tiempo", async () => {
    await mountWithFakeTimers();
    await loadFile("{no es json");
    advance(60_000);
    expect(screen.getByRole("alert")).toHaveTextContent("El archivo no es válido");
  });

  it("un error se quita con la siguiente acción", async () => {
    store([papa]);
    await mount();
    await loadFile("{no es json");
    fireEvent.click(screen.getByRole("checkbox", { name: "Comprado: Papa" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("al desmontar cancela el temporizador del aviso", async () => {
    store([papa]);
    const view = render(<ShoppingList />);
    await screen.findByRole("region", { name: "Resumen de gasto" });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await addProduct("Arroz");
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
