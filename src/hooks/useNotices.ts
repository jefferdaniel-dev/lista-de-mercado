"use client";

import { useEffect, useState } from "react";

const STATUS_MS = 6000;

export function useNotices() {
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [statusKey, setStatusKey] = useState(0);

  // Un aviso de éxito dura 6 s; uno nuevo (aunque tenga el mismo texto) reinicia la cuenta.
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(null), STATUS_MS);
    return () => clearTimeout(timer);
  }, [status, statusKey]);

  function showStatus(text: string) {
    setStatus(text);
    setStatusKey((k) => k + 1);
  }

  // Los avisos de éxito se quitan con la siguiente acción del usuario; los de error también.
  function clear() {
    setStatus(null);
    setError(null);
  }

  return {
    error,
    status,
    showStatus,
    showError: (text: string) => setError(text),
    clearError: () => setError(null),
    clearStatus: () => setStatus(null),
    clear,
  };
}

export type Notices = ReturnType<typeof useNotices>;
