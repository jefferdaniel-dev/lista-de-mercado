"use client";

import { saveGuestNoticeSeen, saveSession } from "@/lib/storage";

const BTN = "flex h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold";

export default function GuestNotice() {
  return (
    <section
      aria-label="Uso sin cuenta"
      className="mx-auto mt-6 flex w-[calc(100%-2rem)] max-w-6xl flex-wrap items-center gap-x-5 gap-y-3.5 rounded-xl border border-blue/40 bg-bg-highlight/60 p-4 sm:w-[calc(100%-3rem)]"
    >
      <p className="flex min-w-0 flex-[1_1_20rem] flex-col gap-1 text-sm leading-normal text-fg-dark">
        <strong className="text-[15px] text-fg">Estás usando la app sin cuenta.</strong>{" "}
        Puedes usarla con tranquilidad. Tus datos se guardan solo en este navegador: si borras los datos del navegador
        o cambias de dispositivo, no los verás.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={saveGuestNoticeSeen}
          className={`${BTN} border border-gray text-fg hover:bg-bg-highlight`}
        >
          Entendido
        </button>
        <button type="button" onClick={() => saveSession(null)} className={`${BTN} bg-blue text-bg-dark hover:bg-cyan`}>
          Crear cuenta
        </button>
      </div>
    </section>
  );
}
