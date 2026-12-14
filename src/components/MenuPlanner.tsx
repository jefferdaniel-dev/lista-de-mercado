"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  DAYS,
  MEALS,
  MEALS_PER_WEEK,
  MEAL_ICONS,
  SHORT_DAYS,
  WEEKS,
  emptyMeal,
  emptyMenu,
  isPlanned,
  plannedCount,
  withMeal,
  type Meal,
  type Menu,
} from "@/lib/menu";
import { KEYS, loadMenu, loadMenuWeek, saveMenu, saveMenuWeek } from "@/lib/storage";
import MealEditor from "./MealEditor";
import SectionNav from "./SectionNav";
import UndoToast from "./UndoToast";

const SEGMENT = "rounded-lg px-3 text-sm font-semibold";

function Dish({ meal, large }: { meal: Meal; large?: boolean }) {
  if (!isPlanned(meal)) {
    return <span className={`${large ? "text-[15px]" : "text-sm"} text-fg-dark`}>+ Planear</span>;
  }
  return (
    <>
      {meal.adult && (
        <span className={`${large ? "text-base" : "text-sm"} font-semibold text-fg`}>{meal.adult}</span>
      )}
      {meal.baby && <span className="text-[13px] text-teal">👶 {meal.baby}</span>}
    </>
  );
}

export default function MenuPlanner() {
  const [loaded, setLoaded] = useState(false);
  const [menu, setMenu] = useState<Menu>(emptyMenu);
  const [canSave, setCanSave] = useState(true);
  const [saveFailed, setSaveFailed] = useState(false);
  const [week, setWeek] = useState(0);
  const [day, setDay] = useState(0);
  // La semana se recuerda al abrir: si otra pestaña cambia la visible, el editor sigue en la suya.
  const [editing, setEditing] = useState<{ week: number; day: number; meal: number } | null>(null);
  // Se calcula tras montar: la página se prerenderiza en el build y daría el día de ese momento.
  const [today, setToday] = useState<number | null>(null);
  const [deleted, setDeleted] = useState<{ week: number; day: number; meal: number; value: Meal; key: number } | null>(null);
  const noticeCount = useRef(0);

  // localStorage solo existe en el navegador: se lee tras montar y nada se escribe antes.
  useEffect(() => {
    const readMenu = () => {
      const stored = loadMenu();
      setMenu(stored.menu);
      setCanSave(stored.canSave);
    };
    /* eslint-disable react-hooks/set-state-in-effect -- sincroniza con localStorage tras montar */
    readMenu();
    setWeek(loadMenuWeek());
    // Lunes = 0 … domingo = 6; getDay() da domingo = 0.
    const weekday = (new Date().getDay() + 6) % 7;
    setToday(weekday);
    setDay(weekday);
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */

    // Otra pestaña guardó: se relee para no pisar su cambio con el siguiente guardado de esta.
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEYS.menu) readMenu();
      else if (e.key === KEYS.menuWeek) setWeek(loadMenuWeek());
    };
    // Al volver con Atrás/Adelante el navegador puede restaurar la página de su caché con datos viejos.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        readMenu();
        setWeek(loadMenuWeek());
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  function write(next: Menu) {
    setMenu(next);
    if (canSave) setSaveFailed(!saveMenu(next));
  }

  function changeWeek(next: number) {
    setWeek(next);
    saveMenuWeek(next);
  }

  function saveMeal(value: Meal) {
    if (!editing) return;
    write(withMeal(menu, editing.week, editing.day, editing.meal, value));
    setDeleted(null);
    setEditing(null);
  }

  function deleteMeal() {
    if (!editing) return;
    const { week: w, day: d, meal: m } = editing;
    setDeleted({ week: w, day: d, meal: m, value: menu[w][d][m], key: ++noticeCount.current });
    write(withMeal(menu, w, d, m, emptyMeal()));
    setEditing(null);
  }

  function undoDelete() {
    if (!deleted) return;
    write(withMeal(menu, deleted.week, deleted.day, deleted.meal, deleted.value));
    setDeleted(null);
  }

  const days = menu[week];
  const warning = !canSave
    ? "Hay datos guardados del menú que no se pudieron leer ni respaldar. No se guardarán cambios para no perderlos."
    : saveFailed
      ? "No se pudo guardar el menú en este navegador."
      : null;
  // Enfocar el botón antes de abrir: Safari no lo enfoca al tocar y el diálogo no sabría adónde devolver el foco.
  const open = (e: MouseEvent<HTMLButtonElement>, d: number, m: number) => {
    e.currentTarget.focus();
    setDeleted(null);
    setEditing({ week, day: d, meal: m });
  };

  return (
    <>
      <SectionNav current="menu" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold sm:text-3xl">Menú de dos semanas</h1>
          {loaded && (
            <p className="text-sm text-fg-dark">
              {plannedCount(days)} de {MEALS_PER_WEEK} comidas planeadas
            </p>
          )}
          <p className="text-sm text-fg-dark">El menú es solo para planear: no agrega productos a la lista del mercado.</p>
        </header>

        {warning && (
          <p role="alert" className="rounded-xl border border-yellow/40 bg-yellow/10 px-4 py-3 text-sm text-yellow">
            {warning}
          </p>
        )}

        {loaded && (
          <>
            <div
              role="group"
              aria-label="Semana"
              className="grid w-full grid-cols-2 gap-1 rounded-xl border border-fg-dark/60 p-1 md:w-fit"
            >
              {WEEKS.map((w, i) => (
                <button
                  key={w.label}
                  type="button"
                  aria-pressed={week === i}
                  onClick={() => changeWeek(i)}
                  className={`${SEGMENT} min-h-11 py-1 md:px-5 ${
                    week === i ? "bg-blue text-bg-dark" : "text-fg-dark hover:text-fg"
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <section aria-label="Cuadrícula de la semana" className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[56rem] table-fixed border-separate border-spacing-1.5">
                <thead>
                  <tr>
                    <th scope="col" className="w-32 text-left text-xs font-semibold text-fg-dark">
                      <span className="sr-only">Comida</span>
                    </th>
                    {DAYS.map((d, i) => (
                      <th
                        key={d}
                        scope="col"
                        aria-current={i === today ? "date" : undefined}
                        className="pb-1 text-sm font-bold"
                      >
                        {d}
                        {i === today && <span className="block text-xs font-semibold text-blue">hoy</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MEALS.map((mealName, m) => (
                    <tr key={mealName}>
                      <th scope="row" className="pr-2 text-left text-sm font-semibold text-fg-dark">
                        <span aria-hidden="true">{MEAL_ICONS[m]} </span>
                        {mealName}
                      </th>
                      {DAYS.map((dayName, d) => {
                        const meal = days[d][m];
                        return (
                          <td key={dayName} className="align-top">
                            <button
                              type="button"
                              onClick={(e) => open(e, d, m)}
                              className={`flex min-h-20 w-full flex-col items-start gap-1 rounded-lg border p-2 text-left hover:border-fg-dark hover:bg-bg-highlight ${
                                isPlanned(meal)
                                  ? "border-fg-dark/60 bg-bg-dark"
                                  : "border-dashed border-fg-dark/60"
                              }`}
                            >
                              <span className="sr-only">
                                {mealName} · {dayName}:{" "}
                              </span>
                              <Dish meal={meal} />
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section aria-label="Menú del día" className="flex flex-col gap-3 md:hidden">
              <div role="group" aria-label="Día" className="grid grid-cols-7 gap-1">
                {DAYS.map((dayName, d) => (
                  <button
                    key={dayName}
                    type="button"
                    aria-pressed={day === d}
                    aria-label={dayName}
                    aria-current={d === today ? "date" : undefined}
                    onClick={() => setDay(d)}
                    className={`flex min-h-12 flex-col items-center justify-center rounded-lg border text-xs font-semibold ${
                      day === d
                        ? "border-blue bg-blue text-bg-dark"
                        : "border-fg-dark/60 text-fg-dark"
                    }`}
                  >
                    <span>{SHORT_DAYS[d]}</span>
                    <span className="text-[10px]">{plannedCount([days[d]])}/5</span>
                    {d === today && <span className="text-[10px]">hoy</span>}
                  </button>
                ))}
              </div>
              <h2 className="text-xl font-bold">
                {DAYS[day]}{" "}
                <span className="text-[13px] font-medium text-fg-dark">· {WEEKS[week].label}</span>
              </h2>
              {MEALS.map((mealName, m) => {
                const meal = days[day][m];
                return (
                  <button
                    key={mealName}
                    type="button"
                    onClick={(e) => open(e, day, m)}
                    className={`flex min-h-16 w-full items-center gap-3 rounded-xl border p-3 text-left ${
                      isPlanned(meal) ? "border-fg-dark/60 bg-bg-dark" : "border-dashed border-fg-dark/60"
                    }`}
                  >
                    <span aria-hidden="true" className="text-2xl leading-none">
                      {MEAL_ICONS[m]}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-xs font-semibold text-fg-dark">{mealName}</span>
                      <Dish meal={meal} large />
                    </span>
                  </button>
                );
              })}
            </section>
          </>
        )}

        <UndoToast
          message={deleted ? "Comida borrada" : null}
          noticeKey={deleted?.key ?? 0}
          onUndo={undoDelete}
          onDismiss={() => setDeleted(null)}
        />

        {editing && (
          <MealEditor
            key={`${editing.week}-${editing.day}-${editing.meal}`}
            meal={menu[editing.week][editing.day][editing.meal]}
            mealName={MEALS[editing.meal]}
            icon={MEAL_ICONS[editing.meal]}
            dayName={DAYS[editing.day]}
            weekLabel={WEEKS[editing.week].label}
            onSave={saveMeal}
            onDelete={deleteMeal}
            onClose={() => setEditing(null)}
          />
        )}
      </main>
    </>
  );
}
