"use client";

import { useEffect, useRef } from "react";

const DURATION_MS = 5000;

type Props = {
  message: string | null;
  // Identifica cada aviso: uno nuevo con el mismo texto también reinicia los 5 s.
  noticeKey: number;
  onUndo: () => void;
  onDismiss: () => void;
  // En Modo compra sube para no tapar el botón fijo de abajo.
  raised?: boolean;
};

// La región viva queda siempre montada para que los lectores de pantalla anuncien el aviso.
export default function UndoToast({ message, noticeKey, onUndo, onDismiss, raised = false }: Props) {
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });

  // Otro aviso reinicia la cuenta.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => dismiss.current(), DURATION_MS);
    return () => clearTimeout(timer);
  }, [message, noticeKey]);

  return (
    <div
      role="status"
      className={`pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-4 ${raised ? "bottom-24" : "bottom-4"}`}
    >
      {message && (
        <div
          key={noticeKey}
          className="pointer-events-auto flex w-full max-w-sm items-center justify-between gap-3 rounded-xl border border-bg-highlight bg-bg-dark py-1.5 pl-4 pr-1.5 text-sm text-fg shadow-2xl"
        >
          <span className="min-w-0">{message}</span>
          <button
            type="button"
            onClick={onUndo}
            className="h-11 min-w-20 flex-none rounded-lg px-3 font-semibold text-blue hover:bg-bg-highlight"
          >
            Deshacer
          </button>
        </div>
      )}
    </div>
  );
}
