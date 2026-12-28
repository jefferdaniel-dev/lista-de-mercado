"use client";

import { useEffect, useState } from "react";
import { reconcileCategories } from "@/lib/categories";
import { DEFAULT_FILTERS } from "@/lib/filters";
import {
  KEYS,
  loadCategories,
  loadFilters,
  loadItems,
  loadView,
  saveCategories,
  saveFilters,
  saveItems,
  saveView,
} from "@/lib/storage";
import type { Filters, Item, View } from "@/lib/types";

export function useShoppingData() {
  const [loaded, setLoaded] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [canSave, setCanSave] = useState(true);
  const [saveFailed, setSaveFailed] = useState(false);
  // Cada vista tiene sus filtros: lo que se filtra en Modo compra no aparece en Organizar.
  const [filtersByView, setFiltersByView] = useState<Record<View, Filters>>({ shop: DEFAULT_FILTERS, organize: DEFAULT_FILTERS });
  const [view, setView] = useState<View>("shop");
  const filters = filtersByView[view];

  // localStorage solo existe en el navegador: se lee tras montar para no romper la hidratación,
  // y nada se escribe antes de esta lectura.
  useEffect(() => {
    // Las categorías se leen con los productos: toda categoría en uso debe estar en la lista.
    const readItems = () => {
      const stored = loadItems();
      setItems(stored.items);
      setCategories(loadCategories(stored.items));
      setCanSave(stored.canSave);
      return stored.items;
    };
    const readFilters = (items: Item[]) => {
      const categories = loadCategories(items);
      setFiltersByView({ shop: loadFilters(categories, "shop"), organize: loadFilters(categories, "organize") });
    };
    const readAll = () => {
      readFilters(readItems());
      setView(loadView());
    };
    /* eslint-disable react-hooks/set-state-in-effect -- sincroniza con localStorage tras montar */
    readAll();
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    navigator.storage?.persist?.().catch(() => {});

    // Otra pestaña guardó: se relee para no pisar su cambio con el siguiente guardado de esta.
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEYS.items || e.key === KEYS.categories) readFilters(readItems());
      else if (e.key === KEYS.filters || e.key === KEYS.listFilters) readFilters(loadItems().items);
      else if (e.key === KEYS.view) setView(loadView());
    };
    // Al volver con Atrás/Adelante el navegador puede restaurar la página de su caché con datos viejos.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) readAll();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  // `nextCategories` reemplaza la lista; en todo caso se le suman las categorías que usen los productos.
  function commit(next: Item[], nextCategories?: string[]) {
    const reconciled = reconcileCategories(nextCategories ?? categories, next);
    const changed = reconciled.length !== categories.length || reconciled.some((c, i) => c !== categories[i]);
    setItems(next);
    if (changed) setCategories(reconciled);
    if (canSave) setSaveFailed(!(saveItems(next) && (!changed || saveCategories(reconciled))));
  }

  // Menú o historial no se pudieron guardar tras cargar un respaldo.
  function markSaveFailed() {
    setSaveFailed(true);
  }

  function updateFilters(next: Filters) {
    setFiltersByView((current) => ({ ...current, [view]: next }));
    saveFilters(next, view);
  }

  // Renombrar o eliminar una categoría cambia el filtro de las dos vistas.
  function updateCategoryFilter(from: string, to: string) {
    for (const v of ["shop", "organize"] as const) {
      const current = filtersByView[v];
      if (current.category !== from) continue;
      const next = { ...current, category: to };
      setFiltersByView((all) => ({ ...all, [v]: next }));
      saveFilters(next, v);
    }
  }

  function changeView(next: View) {
    setView(next);
    saveView(next);
  }

  return {
    loaded,
    items,
    categories,
    canSave,
    saveFailed,
    filters,
    view,
    commit,
    markSaveFailed,
    updateFilters,
    updateCategoryFilter,
    changeView,
  };
}
