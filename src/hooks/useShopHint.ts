"use client";

import { useState } from "react";

// Vive en el módulo, no en el componente: ir a Menú o Historial y volver sigue siendo la misma
// visita. Recargar la página lo reinicia.
let shown = false;

export const resetShopHint = () => {
  shown = false;
};

export function useShopHint() {
  const [open, setOpen] = useState(false);
  return {
    open,
    offer: () => {
      if (shown) return;
      shown = true;
      setOpen(true);
    },
    close: () => setOpen(false),
  };
}
