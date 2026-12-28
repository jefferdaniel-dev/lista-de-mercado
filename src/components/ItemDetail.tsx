"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type RefObject, type KeyboardEvent } from "react";
import { defaultCategory } from "@/lib/categories";
import { suggestEmojis } from "@/lib/emoji";
import { formatCOP, itemTotal } from "@/lib/pricing";
import { priceHistory, type PriceEntry, type PriceHistory } from "@/lib/priceHistory";
import { loadHistory, toItem } from "@/lib/storage";
import {
  FREQUENCIES,
  FREQUENCY_LABELS,
  UNITS,
  type Frequency,
  type Item,
  type PriceMode,
  type Purchase,
  type Unit,
} from "@/lib/types";
import { CheckCircle, formatAmount } from "./itemParts";

type Props = {
  item: Item | null;
  newId: string;
  categories: string[];
  // Devuelve el error de validación, o null si creó la categoría.
  onAddCategory: (name: string) => string | null;
  fallbackFocus: RefObject<HTMLElement | null>;
  onSave: (item: Item) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
};

type Form = {
  name: string;
  emoji: string;
  bought: boolean;
  paused: boolean;
  amount: string;
  unit: Unit;
  note: string;
  priceMode: PriceMode;
  price: string;
  discountType: "pct" | "amount";
  discount: string;
  frequency: Frequency;
  category: string;
};

const PESOS = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0, useGrouping: false });

function toForm(item: Item | null, categories: string[]): Form {
  return {
    name: item?.name ?? "",
    emoji: item?.emoji ?? "",
    bought: (item?.bought ?? false) && !item?.paused,
    paused: item?.paused ?? false,
    amount: formatAmount(item?.amount ?? 1).replace(/\./g, ""),
    unit: item?.unit ?? "und",
    note: item?.note ?? "",
    priceMode: item?.priceMode ?? "unit",
    price: item?.price == null ? "" : PESOS.format(item.price),
    discountType: item?.discount?.type ?? "pct",
    discount: item?.discount ? formatAmount(item.discount.value).replace(/\./g, "") : "",
    frequency: item?.frequency ?? "Semanal",
    category: item?.category ?? defaultCategory(categories),
  };
}

// "3,5" o "3.5" → 3.5; vacío o texto → NaN.
function parseDecimal(text: string): number {
  const clean = text.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : Number.NaN;
}

// Pesos enteros: "16000" o "16.000"; vacío → null; otra cosa → NaN.
function parsePesos(text: string): number | null {
  const clean = text.trim().replace(/\s/g, "");
  if (clean === "") return null;
  return /^(\d+|\d{1,3}(\.\d{3})+)$/.test(clean) ? Number(clean.replace(/\./g, "")) : Number.NaN;
}

function toCandidate(form: Form, id: string): Item {
  const discountValue =
    form.discount.trim() === ""
      ? 0
      : form.discountType === "pct"
        ? parseDecimal(form.discount)
        : (parsePesos(form.discount) ?? 0);
  return {
    id,
    name: form.name.trim(),
    // Sin emoji elegido se usa el que sugiere el nombre ("Leche" → 🥛); si no hay sugerencia, 🛒.
    emoji: form.emoji.trim() || suggestEmojis(form.name)[0] || "🛒",
    bought: form.bought && !form.paused,
    amount: parseDecimal(form.amount),
    unit: form.unit,
    note: form.note.trim(),
    price: parsePesos(form.price),
    priceMode: form.priceMode,
    discount: discountValue === 0 ? null : { type: form.discountType, value: discountValue },
    paused: form.paused,
    frequency: form.frequency,
    category: form.category,
  };
}

type FieldName = "amount" | "price" | "discount" | "name";
type Errors = Partial<Record<FieldName, string>>;
// Orden en que aparecen en el formulario: el foco va al primero con error.
const FIELD_ORDER: FieldName[] = ["amount", "price", "discount", "name"];

// Mismos límites que toItem: se prueba cada parte por separado para ubicar el error en su campo.
function validate(candidate: Item): Errors {
  const errors: Errors = {};
  const ok = {
    ...candidate,
    name: "x",
    emoji: "🛒",
    note: "",
    amount: 1,
    price: null,
    discount: null,
  };
  if (!toItem({ ...ok, amount: candidate.amount })) {
    errors.amount = "La cantidad debe ser un número mayor que 0 (hasta 100.000).";
  }
  if (!toItem({ ...ok, price: candidate.price })) {
    errors.price = "El precio debe ser un número entero en pesos (hasta $ 100.000.000).";
  }
  if (!toItem({ ...ok, discount: candidate.discount })) {
    errors.discount = "El descuento debe estar entre 0 y 100 % o ser un valor en pesos.";
  }
  if (!candidate.name) errors.name = "Escribe el nombre del producto.";
  else if (
    !toItem({
      ...ok,
      name: candidate.name,
      emoji: candidate.emoji,
      note: candidate.note,
    })
  ) {
    errors.name = "El nombre y la nota admiten hasta 200 caracteres; el emoji, hasta 16.";
  }
  return errors;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="text-sm text-red">
      {message}
    </p>
  ) : null;
}

const FIELD =
  "rounded-lg border border-fg-dark/60 bg-bg px-3 text-fg placeholder:text-fg-dark";
const LABEL = "flex flex-col gap-1.5 text-xs text-fg-dark";

function Segment({
  pressed,
  onClick,
  label,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  label?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onClick}
      className={`h-10 rounded-md px-3 text-sm font-semibold ${
        pressed ? "bg-blue text-bg-dark" : "text-fg-dark hover:text-fg"
      }`}
    >
      {children}
    </button>
  );
}

const SHORT_DATE = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" });

function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return SHORT_DATE.format(new Date(y, m - 1, d));
}

const TREND_LABEL = { up: "Sube", down: "Baja", flat: "Estable" } as const;

function PriceChart({ entries, label }: { entries: PriceEntry[]; label: string }) {
  const W = 200;
  const H = 56;
  const PAD = 6;
  const prices = entries.map((e) => e.unitPrice);
  const lo = Math.min(...prices);
  const span = Math.max(...prices) - lo;
  const points = entries.map((e, i) => ({
    x: PAD + (i * (W - 2 * PAD)) / (entries.length - 1),
    y: span === 0 ? H / 2 : H - PAD - ((e.unitPrice - lo) / span) * (H - 2 * PAD),
  }));
  // La línea se estira con el ancho; los puntos son HTML aparte para que no se deformen.
  return (
    <div role="img" aria-label={label} className="relative h-14 w-full text-blue">
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${W} ${H}`}
        className="absolute inset-0 size-full"
        preserveAspectRatio="none"
      >
        <polyline
          points={points.map((p) => `${p.x},${p.y}`).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {points.map((p, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current"
          style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
        />
      ))}
    </div>
  );
}

function PriceHistorySection({ history, unit }: { history: PriceHistory; unit: string }) {
  const headingId = useId();
  const price = (n: number) => `${formatCOP(Math.round(n))} / ${unit}`;
  const { recent, stats, trend, comparison } = history;
  const chartLabel = stats
    ? `Gráfica de precio por ${unit}: mínimo ${price(stats.min.unitPrice)}, máximo ${price(stats.max.unitPrice)}${
        trend ? `, tendencia: ${TREND_LABEL[trend].toLowerCase()}` : ""
      }`
    : "";
  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-2 rounded-2xl border border-bg-highlight bg-bg p-3.5 text-sm"
    >
      <h3 id={headingId} className="text-base font-bold">
        Historial de precio
      </h3>
      {!stats ? (
        <p>{`Última compra: ${shortDate(recent[0].date)} · ${price(recent[0].unitPrice)}`}</p>
      ) : (
        <>
          <ul className="flex flex-col gap-1 text-fg-dark">
            {recent.map((e, i) => (
              <li key={i} className="flex justify-between gap-2">
                <span>{shortDate(e.date)}</span>
                <span className="tabular-nums text-fg">{price(e.unitPrice)}</span>
              </li>
            ))}
          </ul>
          {trend && <PriceChart entries={history.entries} label={chartLabel} />}
          <div className="flex flex-col gap-1 border-t border-bg-highlight pt-2">
            <p className="text-green">{`Mínimo: ${price(stats.min.unitPrice)} · ${shortDate(stats.min.date)}`}</p>
            <p className="text-red">{`Máximo: ${price(stats.max.unitPrice)} · ${shortDate(stats.max.date)}`}</p>
            <p>{`Promedio: ${price(stats.average)}`}</p>
            {trend && <p>{`Tendencia: ${TREND_LABEL[trend]}`}</p>}
            {comparison && (
              <p className="font-semibold text-yellow">
                {comparison.kind === "same"
                  ? "Igual a tu promedio"
                  : `${comparison.percent} % más ${comparison.kind === "pricier" ? "caro" : "barato"} que tu promedio`}
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}

const FOCUSABLE = "button, input, select, textarea, [href], [tabindex]:not([tabindex='-1'])";

const NEW_CATEGORY = "\u0000nueva";

export default function ItemDetail({ item, newId, categories, onAddCategory, fallbackFocus, onSave, onDelete, onClose }: Props) {
  const [form, setForm] = useState<Form>(() => toForm(item, categories));
  const [errors, setErrors] = useState<Errors>({});
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const categorySelect = useRef<HTMLSelectElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const firstField = useRef<HTMLInputElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const [isNew] = useState(item === null);
  const priceId = useId();
  const baseId = useId();
  const categoryErrorId = `${baseId}-category-error`;
  const fieldRefs = useRef<Record<FieldName, HTMLInputElement | null>>({
    amount: null,
    price: null,
    discount: null,
    name: null,
  });
  const errorId = (f: FieldName) => `${baseId}-${f}-error`;
  const invalid = (f: FieldName) =>
    errors[f] ? ({ "aria-invalid": true, "aria-describedby": errorId(f) } as const) : {};

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const fallback = fallbackFocus.current;
    (isNew ? nameField : firstField).current?.focus();
    // Los botones que abren el detalle se enfocan a sí mismos (Safari no lo hace al tocar). Si el
    // elemento ya no existe (p. ej. se eliminó el producto), el foco vuelve al encabezado de la lista.
    return () => {
      const back = previous && previous !== document.body && previous.isConnected;
      (back ? previous : fallback)?.focus();
    };
  }, [isNew, fallbackFocus]);

  // El detalle solo se monta tras cargar la lista, en el cliente; se lee el historial al abrirlo.
  const [purchases] = useState<Purchase[]>(() => (item ? loadHistory().purchases : []));
  const savedTotal = item ? itemTotal(item) : null;
  const history = item
    ? priceHistory(
        purchases,
        item.id,
        item.unit,
        savedTotal === null ? null : savedTotal / item.amount,
      )
    : null;

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const suggestions = suggestEmojis(form.name);
  const candidate = toCandidate(form, item?.id ?? newId);
  const total = itemTotal(candidate);
  const amount = candidate.amount;
  const price = candidate.price;
  const subtotal =
    price === null ? null : candidate.priceMode === "unit" ? price * amount : price;
  const discount =
    subtotal === null || !candidate.discount || !Number.isFinite(subtotal)
      ? null
      : Math.min(
          subtotal,
          candidate.discount.type === "pct"
            ? Math.round((subtotal * candidate.discount.value) / 100)
            : candidate.discount.value,
        );
  const money = (n: number | null) =>
    n === null || !Number.isFinite(n) ? "—" : formatCOP(Math.round(n));
  const isUnit = form.priceMode === "unit";
  const title = item ? `Detalle de ${item.name}` : "Agregar producto";

  const [initial] = useState(() => toForm(item, categories));

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validate(candidate);
    const first = FIELD_ORDER.find((f) => found[f]);
    const valid = first ? null : toItem(candidate);
    if (!valid) {
      setErrors(found);
      fieldRefs.current[first ?? "name"]?.focus();
      return;
    }
    // Si no tocó una casilla, gana el valor actual (puede haber cambiado desde otra pestaña).
    const paused = item && form.paused === initial.paused ? item.paused : valid.paused;
    const bought = item && form.bought === initial.bought ? item.bought : valid.bought;
    onSave({ ...valid, paused, bought: bought && !paused });
  }

  const dirty = (Object.keys(form) as (keyof Form)[]).some((k) => form[k] !== initial[k]);

  // Por si la categoría del producto ya no está en la lista (otra pestaña la quitó).
  const categoryOptions = categories.includes(form.category) ? categories : [...categories, form.category];

  function createCategory() {
    const error = onAddCategory(newCategory);
    setCategoryError(error);
    if (error) return;
    set("category", newCategory.trim());
    setCreatingCategory(false);
    setNewCategory("");
    categorySelect.current?.focus();
  }

  function requestClose() {
    if (dirty && !window.confirm("¿Descartar los cambios?")) return;
    onClose();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      requestClose();
      return;
    }
    if (event.key !== "Tab" || !panel.current) return;
    const nodes = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (n) => !n.hasAttribute("disabled"),
    );
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const nameBlock = (
    <div className="grid grid-cols-[1fr_5rem] gap-2">
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>
          Nombre
          <input
            ref={(el) => {
              nameField.current = el;
              fieldRefs.current.name = el;
            }}
            {...invalid("name")}
            type="text"
            value={form.name}
            maxLength={200}
            onChange={(e) => set("name", e.target.value)}
            className={`${FIELD} h-11 min-w-0 text-base`}
          />
        </label>
        <FieldError id={errorId("name")} message={errors.name} />
      </div>
      <label className={LABEL}>
        Emoji
        <input
          type="text"
          value={form.emoji}
          maxLength={16}
          placeholder={suggestions[0] ?? "🛒"}
          onChange={(e) => set("emoji", e.target.value)}
          className={`${FIELD} h-11 min-w-0 text-center text-xl placeholder:opacity-35`}
        />
      </label>
      {suggestions.length > 0 && (
        <div className="col-span-2 flex flex-wrap gap-2">
          {suggestions.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={`Usar emoji ${emoji}`}
              onClick={() => set("emoji", emoji)}
              className="size-11 rounded-lg border border-fg-dark/60 bg-bg text-xl hover:bg-bg-highlight"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      <div aria-hidden="true" data-testid="backdrop" className="fixed inset-0 z-40 bg-bg-dark/70" onClick={requestClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={onKeyDown}
        className="fixed inset-0 z-50 flex flex-col bg-bg-dark text-fg sm:left-auto sm:w-[440px] sm:border-l sm:border-bg-highlight sm:shadow-2xl"
      >
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-3 border-b border-bg-highlight px-4 py-3.5">
            <button
              type="button"
              aria-label="Cerrar"
              onClick={requestClose}
              className="flex size-11 flex-none items-center justify-center rounded-lg border border-fg-dark/60 text-fg hover:bg-bg-highlight"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <span aria-hidden="true" className="text-3xl leading-none">
              {candidate.emoji}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <h2 className="truncate text-lg font-bold">{form.name.trim() || "Nuevo producto"}</h2>
              <span className="text-xs text-fg-dark">
                {form.category} · {FREQUENCY_LABELS[form.frequency]}
              </span>
            </div>
            <CheckCircle
              checked={form.bought && !form.paused}
              label="Comprado"
              onToggle={() => set("bought", !form.bought)}
              disabled={form.paused}
            />
          </div>

          <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto p-4">
            {isNew && nameBlock}

            <section
              aria-label="Precio"
              className="flex flex-col gap-3 rounded-2xl border border-bg-highlight bg-bg p-3.5"
            >
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1.5">
                  <label className={LABEL}>
                    Cantidad o peso
                    <input
                      ref={(el) => {
                        firstField.current = el;
                        fieldRefs.current.amount = el;
                      }}
                      type="text"
                      inputMode="decimal"
                      {...invalid("amount")}
                      value={form.amount}
                      onChange={(e) => set("amount", e.target.value)}
                      className={`${FIELD} h-13 bg-bg-dark text-xl font-semibold`}
                    />
                  </label>
                  <FieldError id={errorId("amount")} message={errors.amount} />
                </div>
                <label className={LABEL}>
                  Unidad
                  <select
                    value={form.unit}
                    onChange={(e) => set("unit", e.target.value as Unit)}
                    className={`${FIELD} h-13 bg-bg-dark text-lg`}
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div
                role="group"
                aria-label="Cómo se cobra"
                className="grid grid-cols-2 gap-1 rounded-lg border border-fg-dark/60 p-1"
              >
                <Segment pressed={isUnit} onClick={() => set("priceMode", "unit")}>
                  Por {form.unit}
                </Segment>
                <Segment pressed={!isUnit} onClick={() => set("priceMode", "total")}>
                  Precio total
                </Segment>
              </div>

              <div className={LABEL}>
                <label htmlFor={priceId}>{isUnit ? `Precio por ${form.unit}` : "Precio total"}</label>
                <span className="flex h-14 items-center gap-1.5 rounded-lg border border-blue bg-bg-dark px-3 focus-within:outline-2 focus-within:outline-blue">
                  <span aria-hidden="true" className="text-xl text-fg-dark">
                    $
                  </span>
                  <input
                    id={priceId}
                    ref={(el) => {
                      fieldRefs.current.price = el;
                    }}
                    {...invalid("price")}
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={form.price}
                    onChange={(e) => set("price", e.target.value)}
                    className="h-12 min-w-0 flex-1 bg-transparent text-2xl font-bold text-fg placeholder:text-fg-dark focus-visible:outline-none"
                  />
                  <span className="whitespace-nowrap text-sm text-fg-dark">
                    {isUnit ? `/ ${form.unit}` : "total"}
                  </span>
                </span>
                <FieldError id={errorId("price")} message={errors.price} />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-end gap-2">
                  <label className={`${LABEL} min-w-0 flex-1`}>
                    Descuento
                    <input
                      ref={(el) => {
                        fieldRefs.current.discount = el;
                      }}
                      {...invalid("discount")}
                      type="text"
                      inputMode={form.discountType === "pct" ? "decimal" : "numeric"}
                      placeholder="0"
                      value={form.discount}
                      onChange={(e) => set("discount", e.target.value)}
                      className={`${FIELD} h-12 w-full min-w-0 bg-bg-dark text-lg`}
                    />
                  </label>
                  <div
                    role="group"
                    aria-label="Tipo de descuento"
                    className="flex shrink-0 gap-1 rounded-lg border border-fg-dark/60 p-1"
                  >
                    <Segment
                      pressed={form.discountType === "pct"}
                      onClick={() => set("discountType", "pct")}
                      label="En porcentaje"
                    >
                      %
                    </Segment>
                    <Segment
                      pressed={form.discountType === "amount"}
                      onClick={() => set("discountType", "amount")}
                      label="En pesos"
                    >
                      $
                    </Segment>
                  </div>
                </div>
                <FieldError id={errorId("discount")} message={errors.discount} />
              </div>

              <div className="flex flex-col gap-1.5 border-t border-bg-highlight pt-3 text-sm text-fg-dark">
                <div className="flex justify-between gap-2">
                  <span>
                    {isUnit
                      ? `${Number.isFinite(amount) ? formatAmount(amount) : "—"} ${form.unit} × ${money(price)}`
                      : "Precio total"}
                  </span>
                  <span className="tabular-nums">{money(subtotal)}</span>
                </div>
                {discount !== null && (
                  <div className="flex justify-between gap-2 text-yellow">
                    <span>
                      {candidate.discount?.type === "pct"
                        ? `Descuento ${formatAmount(candidate.discount.value)} %`
                        : "Descuento"}
                    </span>
                    <span className="tabular-nums">−{money(discount)}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-2 text-fg">
                  <span className="font-semibold">Total</span>
                  <span data-testid="live-total" className="text-2xl font-bold tabular-nums text-green">
                    {total === null ? (price === null ? "Sin precio" : "—") : formatCOP(total)}
                  </span>
                </div>
              </div>
            </section>

            {history && <PriceHistorySection history={history} unit={item!.unit} />}

            {!isNew && nameBlock}
            <label className={LABEL}>
              Nota (opcional)
              <input
                type="text"
                value={form.note}
                maxLength={200}
                onChange={(e) => set("note", e.target.value)}
                className={`${FIELD} h-11 text-base`}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className={LABEL}>
                Frecuencia
                <select
                  value={form.frequency}
                  onChange={(e) => set("frequency", e.target.value as Frequency)}
                  className={`${FIELD} h-11 text-base`}
                >
                  {FREQUENCIES.map((f) => (
                    <option key={f} value={f}>
                      {FREQUENCY_LABELS[f]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={LABEL}>
                Categoría
                <select
                  ref={categorySelect}
                  value={creatingCategory ? NEW_CATEGORY : form.category}
                  onChange={(e) => {
                    if (e.target.value === NEW_CATEGORY) {
                      setCreatingCategory(true);
                      setCategoryError(null);
                    } else {
                      setCreatingCategory(false);
                      set("category", e.target.value);
                    }
                  }}
                  className={`${FIELD} h-11 text-base`}
                >
                  {categoryOptions.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                  <option value={NEW_CATEGORY}>+ Nueva categoría</option>
                </select>
              </label>
            </div>
            {creatingCategory && (
              <div className="flex flex-col gap-1.5">
                <label className={LABEL}>
                  Nombre de la nueva categoría
                  <input
                    type="text"
                    autoFocus
                    value={newCategory}
                    aria-invalid={categoryError ? true : undefined}
                    aria-describedby={categoryError ? categoryErrorId : undefined}
                    onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter") return;
                      e.preventDefault();
                      createCategory();
                    }}
                    className={`${FIELD} h-11 text-base`}
                  />
                </label>
                {categoryError && (
                  <p id={categoryErrorId} role="alert" className="text-sm text-red">
                    {categoryError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={createCategory}
                  className="h-11 rounded-lg border border-blue font-semibold text-blue hover:bg-blue/10"
                >
                  Crear categoría
                </button>
              </div>
            )}
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-fg-dark/60 bg-bg px-3 text-base text-fg">
              No lo compro por ahora
              <input
                type="checkbox"
                role="switch"
                checked={form.paused}
                onChange={(e) => set("paused", e.target.checked)}
                className="size-5 cursor-pointer accent-blue"
              />
            </label>
            {item && (
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="h-11 shrink-0 rounded-lg border border-red font-semibold text-red hover:bg-red/10"
              >
                Eliminar producto
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2 border-t border-bg-highlight px-4 pb-4 pt-3">
            <button
              type="submit"
              className="h-13 rounded-xl bg-blue text-base font-bold text-bg-dark hover:bg-cyan"
            >
              Guardar
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
