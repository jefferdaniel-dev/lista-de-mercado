"use client";

import type { ChangeEvent } from "react";
import { plannedCount } from "@/lib/menu";
import {
  MAX_IMPORT_BYTES,
  backupHistory,
  backupCategories,
  backupItems,
  backupMenu,
  exportJson,
  loadHistory,
  loadMenu,
  parseHistory,
  parseImport,
  saveHistory,
  saveMenu,
} from "@/lib/storage";
import type { Item, Purchase } from "@/lib/types";
import { plural, today } from "@/components/shared";
import type { Notices } from "./useNotices";

export function useBackup({
  items,
  categories,
  commit,
  markSaveFailed,
  notices,
}: {
  items: Item[];
  categories: string[];
  commit: (next: Item[], nextCategories?: string[]) => void;
  markSaveFailed: () => void;
  notices: Notices;
}) {
  function download() {
    const blob = new Blob([exportJson(items)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lista-del-mercado-${today()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revocar en el mismo tick puede cancelar la descarga en algunos navegadores.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notices.clearError();
    const withHistory = loadHistory().purchases.length > 0;
    notices.showStatus(`Respaldo descargado: ${plural(items.length, "producto")}${withHistory ? ", menú e historial" : " y menú"}`);
  }

  // Archivo de "Descargar historial": solo reemplaza el historial; la lista y el menú no se tocan.
  function replaceHistory(next: Purchase[]) {
    const message =
      next.length === 0
        ? "El archivo trae 0 compras: el historial quedará vacío. ¿Reemplazar el historial de compras? La lista y el menú no cambian."
        : `¿Reemplazar el historial de compras por ${next.length === 1 ? "la 1 compra" : `las ${next.length} compras`} del archivo? La lista y el menú no cambian.`;
    if (!window.confirm(message)) return;
    const current = loadHistory();
    if (!current.canSave || (current.purchases.length > 0 && !backupHistory(current.purchases))) {
      notices.showError("No se pudo respaldar el historial actual. Descarga el historial antes de cargar otro. No cambió nada.");
      return;
    }
    if (!saveHistory(next)) {
      notices.showError("No se pudo guardar el historial en este navegador. No cambió nada.");
      return;
    }
    notices.showStatus(`Historial cargado: ${plural(next.length, "compra")}. La lista y el menú no cambiaron.`);
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    notices.clearError();
    notices.clearStatus();
    if (file.size > MAX_IMPORT_BYTES) {
      notices.showError(`El archivo es demasiado grande (máximo ${MAX_IMPORT_BYTES / 1_000_000} MB). La lista no cambió.`);
      return;
    }
    let parsed: ReturnType<typeof parseImport> = null;
    let historyOnly: Purchase[] | null = null;
    try {
      const data: unknown = JSON.parse(await file.text());
      parsed = parseImport(data);
      // Un archivo con `items` es un respaldo general: si está dañado se rechaza, nunca se lee como historial.
      if (!parsed && !(typeof data === "object" && data !== null && "items" in data)) historyOnly = parseHistory(data);
    } catch {
      parsed = null;
    }
    if (historyOnly) {
      replaceHistory(historyOnly);
      return;
    }
    if (!parsed) {
      notices.showError(
        "El archivo no es válido: no es una copia de seguridad de la lista del mercado (o su menú o historial no son válidos). No cambió nada.",
      );
      return;
    }
    const { items: next, menu, history, categories: nextCategories } = parsed;
    const replaceNote =
      (menu ? " También se reemplazará el menú actual." : "") +
      (history ? " También se reemplazará el historial de compras." : "");
    const message =
      next.length === 0
        ? `El archivo trae 0 productos: la lista quedará vacía. ¿Reemplazar la lista actual?${replaceNote}`
        : `El archivo trae ${plural(next.length, "producto")}. ¿Reemplazar la lista actual (${plural(items.length, "producto")})?${replaceNote}`;
    if (!window.confirm(message)) return;
    if (items.length > 0 && !backupItems(items)) {
      notices.showError("No se pudo respaldar la lista actual. Guarda una copia de seguridad antes de restaurar otra.");
      return;
    }
    if (nextCategories && !backupCategories(categories)) {
      notices.showError("No se pudo respaldar la lista de categorías actual. Guarda una copia de seguridad antes de restaurar otra.");
      return;
    }
    if (menu) {
      const current = loadMenu();
      const hasMeals = current.menu.some((week) => plannedCount(week) > 0);
      if (!current.canSave || (hasMeals && !backupMenu(current.menu))) {
        notices.showError("No se pudo respaldar el menú actual. Guarda una copia de seguridad antes de restaurar otra.");
        return;
      }
    }
    if (history) {
      const current = loadHistory();
      if (!current.canSave || (current.purchases.length > 0 && !backupHistory(current.purchases))) {
        notices.showError("No se pudo respaldar el historial actual. Guarda una copia de seguridad antes de restaurar otra.");
        return;
      }
    }
    commit(next, nextCategories);
    const menuFailed = menu !== null && !saveMenu(menu);
    const historyFailed = history !== undefined && !saveHistory(history);
    if (menuFailed || historyFailed) markSaveFailed();
    notices.showStatus(
      `Lista cargada: ${plural(next.length, "producto")}.${menuFailed ? " El menú no se pudo guardar en este navegador." : ""}${historyFailed ? " El historial no se pudo guardar en este navegador." : ""}`,
    );
  }

  return { download, importFile };
}
