"use client";

import { useEffect, useState } from "react";
import { DEFAULT_FILTERS } from "@/lib/filters";
import {
  KEYS,
  loadFilters,
  loadItems,
  loadView,
  saveFilters,
  saveItems,
  saveView,
} from "@/lib/storage";
import type { Filters, Item, View } from "@/lib/types";

export function useShoppingData() {
  const [loaded, setLoaded] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [canSave, setCanSave] = useState(true);
  const [saveFailed, setSaveFailed] = useState(false);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [view, setView] = useState<View>("list");

  // localStorage solo existe en el navegador: se lee tras montar para no romper la hidratación,
  // y nada se escribe antes de esta lectura.
  useEffect(() => {
    const readItems = () => {
      const stored = loadItems();
      setItems(stored.items);
      setCanSave(stored.canSave);
    };
    const readAll = () => {
      readItems();
      setFilters(loadFilters());
      setView(loadView());
    };
    /* eslint-disable react-hooks/set-state-in-effect -- sincroniza con localStorage tras montar */
    readAll();
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    navigator.storage?.persist?.().catch(() => {});

    // Otra pestaña guardó: se relee para no pisar su cambio con el siguiente guardado de esta.
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEYS.items) readItems();
      else if (e.key === KEYS.filters) setFilters(loadFilters());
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

  function commit(next: Item[]) {
    setItems(next);
    if (canSave) setSaveFailed(!saveItems(next));
  }

  // Menú o historial no se pudieron guardar tras cargar un respaldo.
  function markSaveFailed() {
    setSaveFailed(true);
  }

  function updateFilters(next: Filters) {
    setFilters(next);
    saveFilters(next);
  }

  function changeView(next: View) {
    setView(next);
    saveView(next);
  }

  return { loaded, items, canSave, saveFailed, filters, view, commit, markSaveFailed, updateFilters, changeView };
}
