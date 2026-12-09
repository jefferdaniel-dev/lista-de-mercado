export const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;
export const SHORT_DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;
export const MEALS = ["Desayuno", "Onces mañana", "Almuerzo", "Onces tarde", "Cena"] as const;
export const MEAL_ICONS = ["🌅", "🍎", "🍽️", "☕", "🌙"] as const;

export const WEEKS = [{ label: "Semana 1" }, { label: "Semana 2" }] as const;

export const MEALS_PER_WEEK = DAYS.length * MEALS.length;
export const BABY_SAME = "Lo mismo, en puré";

export type Meal = { adult: string; baby: string };
// Menu[semana][día][comida]
export type Menu = Meal[][][];

export const emptyMeal = (): Meal => ({ adult: "", baby: "" });

export const emptyMenu = (): Menu =>
  WEEKS.map(() => DAYS.map(() => MEALS.map(emptyMeal)));

export const isPlanned = (meal: Meal): boolean => meal.adult !== "" || meal.baby !== "";

export const plannedCount = (days: Meal[][]): number =>
  days.reduce((total, day) => total + day.filter(isPlanned).length, 0);

export const withMeal = (menu: Menu, week: number, day: number, meal: number, value: Meal): Menu =>
  menu.map((w, wi) =>
    wi !== week
      ? w
      : w.map((d, di) => (di !== day ? d : d.map((m, mi) => (mi === meal ? value : m)))),
  );
