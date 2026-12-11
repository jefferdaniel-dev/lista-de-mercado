"use client";

import { useRef, useState, type RefObject } from "react";
import { formatCOP, itemTotal, spendSummary } from "@/lib/pricing";
import { MAX_PURCHASES, backupHistory, loadHistory, saveHistory } from "@/lib/storage";
import type { Item, Purchase } from "@/lib/types";
import { plural, randomId, today } from "@/components/shared";
import type { Notices } from "./useNotices";

// Los pausados quedan fuera de las cuentas y de las compras.
function newPurchase(items: Item[]): Purchase {
  const bought = items.filter((i) => i.bought);
  return {
    id: randomId(),
    date: today(),
    items: bought.map((i) => ({
      id: i.id,
      name: i.name,
      emoji: i.emoji,
      category: i.category,
      amount: i.amount,
      unit: i.unit,
      price: i.price,
      priceMode: i.priceMode,
      discount: i.discount,
      total: itemTotal(i),
    })),
    spent: spendSummary(bought).spent,
  };
}

export function useSavePurchase({
  active,
  notices,
  clearBought,
  heading,
}: {
  active: Item[];
  notices: Notices;
  clearBought: () => void;
  heading: RefObject<HTMLElement | null>;
}) {
  const [sameDay, setSameDay] = useState<Purchase[] | null>(null);
  const saveOrigin = useRef<HTMLElement | null>(null);

  // Safari no enfoca un botón al tocarlo: el origen explícito evita perder el foco.
  function startSavePurchase(origin?: HTMLElement) {
    if (!active.some((i) => i.bought)) return;
    saveOrigin.current = origin ?? (document.activeElement as HTMLElement | null);
    notices.clearStatus();
    const history = loadHistory();
    if (!history.canSave) {
      notices.showError("No se pudo respaldar el historial guardado, así que no se guardó la compra. Guarda una copia de seguridad antes de seguir.");
      return;
    }
    notices.clearError();
    const todays = history.purchases.filter((p) => p.date === today());
    if (todays.length > 0) setSameDay(todays);
    else savePurchase(history.purchases, "add");
  }

  function chooseSameDay(choice: "replace" | "add" | "cancel") {
    setSameDay(null);
    saveOrigin.current?.focus();
    if (choice === "cancel") return;
    const history = loadHistory();
    if (!history.canSave) {
      notices.showError("No se pudo respaldar el historial guardado, así que no se guardó la compra. Guarda una copia de seguridad antes de seguir.");
      return;
    }
    savePurchase(history.purchases, choice);
  }

  function savePurchase(purchases: Purchase[], mode: "replace" | "add") {
    const purchase = newPurchase(active);
    const kept = mode === "replace" ? purchases.filter((p) => p.date !== purchase.date) : purchases;
    const removed = purchases.filter((q) => !kept.includes(q));
    if (removed.length > 0 && !backupHistory(removed)) {
      notices.showError("No se pudo respaldar el historial, así que no se guardó la compra. Descarga el historial antes de reemplazar.");
      return;
    }
    if (!saveHistory([...kept, purchase])) {
      notices.showError(
        kept.length >= MAX_PURCHASES
          ? `Llegaste al límite de ${MAX_PURCHASES} compras. Descarga el historial y borra las antiguas.`
          : "No se pudo guardar la compra en este navegador.",
      );
      return;
    }
    const count = purchase.items.length;
    notices.showStatus(`Compra guardada: ${plural(count, "producto")}, ${formatCOP(purchase.spent)}.`);
    const question =
      count === 1
        ? "Compra guardada. ¿Desmarcar el producto comprado para el próximo mercado?"
        : `Compra guardada. ¿Desmarcar los ${count} comprados para el próximo mercado?`;
    if (window.confirm(question)) {
      clearBought();
      heading.current?.focus();
    }
  }

  return { sameDay, startSavePurchase, chooseSameDay };
}
