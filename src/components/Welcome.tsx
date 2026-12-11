"use client";

import { useRef, useState, type FormEvent } from "react";
import { isTestUser } from "@/lib/auth";
import { saveSession } from "@/lib/storage";
import BearScene, { BEAR_DESCRIPTION } from "./BearScene";

const NOT_YET = "Disponible cuando conectemos las cuentas";
const BIG = "flex h-12 w-full items-center justify-center gap-2.5 rounded-[10px] text-[15px] font-semibold";
const LINK_BUTTON = "min-h-11 px-1 text-sm font-semibold text-blue hover:text-cyan";
const FIELD =
  "h-12 w-full rounded-[10px] border border-gray bg-bg-dark px-3.5 text-[15px] text-fg placeholder:text-fg-dark/80";

function GoogleMark() {
  const part = (token: string, d: string) => <path style={{ fill: `var(--${token})` }} d={d} />;
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      {part("google-red", "M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z")}
      {part("google-blue", "M47 24.600c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.600z")}
      {part("google-yellow", "M10.500 28.600c-.5-1.500-.8-3-.8-4.600s.3-3.100.8-4.600l-8-6.200C.9 16.500 0 20.100 0 24s.9 7.500 2.600 10.800l7.900-6.200z")}
      {part("google-green", "M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z")}
    </svg>
  );
}

function EmailForm({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<"create" | "login">("create");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const creating = mode === "create";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (creating) return setMessage({ text: NOT_YET, error: false });
    if (isTestUser(email, password)) saveSession({ kind: "test", email: email.trim().toLowerCase() });
    else setMessage({ text: "Correo o contraseña incorrectos", error: true });
  };

  return (
    <form onSubmit={submit} noValidate className="flex w-full max-w-[340px] flex-col gap-5">
      <div className="flex flex-col items-center gap-5">
        <BearScene still className="w-[200px]" />
        <h1 className="text-2xl font-bold">{creating ? "Crear cuenta" : "Entrar"}</h1>
      </div>
      <label className="flex flex-col gap-1.5 text-[13px] text-fg-dark">
        Correo
        <input
          type="email"
          autoComplete="email"
          placeholder="nombre@correo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={FIELD}
        />
      </label>
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between gap-3 text-[13px] text-fg-dark">
          <label htmlFor="welcome-password">Contraseña</label>
          {creating && <span>Mínimo 8 caracteres</span>}
        </div>
        <div className="relative">
          <input
            id="welcome-password"
            type={show ? "text" : "password"}
            autoComplete={creating ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${FIELD} pr-20`}
          />
          <button
            type="button"
            aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            onClick={() => setShow((s) => !s)}
            className="absolute right-0.5 top-0.5 h-11 px-3.5 text-[13px] font-semibold text-blue hover:text-cyan"
          >
            {show ? "Ocultar" : "Mostrar"}
          </button>
        </div>
      </div>
      {message &&
        (message.error ? (
          <p role="alert" className="text-sm text-red">
            {message.text}
          </p>
        ) : (
          <p role="status" className="text-sm text-fg-dark">
            {message.text}
          </p>
        ))}
      <button type="submit" className={`${BIG} bg-blue text-bg-dark hover:bg-cyan`}>
        {creating ? "Crear cuenta" : "Entrar"}
      </button>
      <div className="flex flex-col items-center">
        {!creating && (
          <button type="button" className={LINK_BUTTON} onClick={() => setMessage({ text: NOT_YET, error: false })}>
            Olvidé mi contraseña
          </button>
        )}
        <p className="text-sm text-fg-dark">
          {creating ? "¿Ya tienes cuenta?" : "¿Aún no tienes cuenta?"}{" "}
          <button
            type="button"
            className={LINK_BUTTON}
            onClick={() => {
              setMode(creating ? "login" : "create");
              setMessage(null);
            }}
          >
            {creating ? "Entrar" : "Crear cuenta"}
          </button>
        </p>
        <button type="button" className={`${LINK_BUTTON} !text-fg-dark`} onClick={onBack}>
          Volver
        </button>
      </div>
    </form>
  );
}

export default function Welcome() {
  const [view, setView] = useState<"start" | "email">("start");
  const [note, setNote] = useState<string | null>(null);
  const scene = useRef<HTMLDivElement>(null);

  // getAnimations no existe en jsdom ni en navegadores viejos.
  const replay = () => {
    const svg = scene.current?.querySelector("svg");
    svg?.getAnimations?.({ subtree: true }).forEach((a) => {
      a.cancel();
      a.play();
    });
  };

  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center overflow-hidden p-6">
      {view === "email" ? (
        <EmailForm onBack={() => setView("start")} />
      ) : (
        <div className="flex w-full flex-col items-center gap-9 sm:gap-8">
          <div ref={scene} className="w-full max-w-[330px] sm:max-w-[400px]">
            <button
              type="button"
              aria-label="Repetir la animación"
              aria-describedby="bear-description"
              onClick={replay}
              className="block w-full cursor-pointer rounded-xl"
            >
              <BearScene decorative className="w-full" />
            </button>
            <span id="bear-description" className="sr-only">
              {BEAR_DESCRIPTION}
            </span>
          </div>
          <div className="flex w-full max-w-[340px] flex-col items-center gap-9 sm:gap-8">
            <div className="flex flex-col items-center gap-3 text-center">
              <h1 className="whitespace-nowrap text-5xl font-bold leading-none tracking-[-0.03em] sm:text-6xl">
                Barriga Llena
              </h1>
              <p className="text-pretty text-[17px] leading-normal text-fg-dark">
                Planea qué comer, haz el mercado y mira cuánto gastas.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3">
              {note && (
                <p role="status" className="text-center text-sm text-fg-dark">
                  {note}
                </p>
              )}
              <button type="button" onClick={() => setNote(NOT_YET)} className={`${BIG} bg-snow text-bg-dark hover:bg-fg`}>
                <GoogleMark />
                Continuar con Google
              </button>
              <button
                type="button"
                onClick={() => setView("email")}
                className={`${BIG} border border-gray text-fg hover:bg-bg-highlight`}
              >
                Continuar con correo
              </button>
              <button
                type="button"
                onClick={() => saveSession({ kind: "guest" })}
                className={`${BIG} text-blue hover:text-cyan`}
              >
                Seguir como invitado
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
