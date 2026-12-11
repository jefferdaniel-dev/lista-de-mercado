import { useSyncExternalStore } from "react";
import { loadGuestNoticeSeen, loadSession, readSessionRaw, subscribeSession } from "@/lib/storage";
import type { Session } from "@/lib/types";

type State = { ready: boolean; session: Session | null; noticeSeen: boolean };

const SERVER = "server";

// En el servidor y en la hidratación `ready` es false: no se sabe la sesión hasta leer localStorage.
export function useSession(): State {
  const snapshot = useSyncExternalStore(subscribeSession, readSessionRaw, () => SERVER);
  if (snapshot === SERVER) return { ready: false, session: null, noticeSeen: false };
  return { ready: true, session: loadSession(), noticeSeen: loadGuestNoticeSeen() };
}
