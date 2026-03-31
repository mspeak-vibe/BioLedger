/**
 * Sample data for 2025-02-21 through 2025-02-26. Used to test Day in the Life and Weekly Ops Review.
 * Can be removed when you add a database and use real data (clear localStorage key "bioledger-sample-data-loaded" and this seed will no longer run).
 */

import type { Meal } from "./types";
import type { DailyMealEntry, DailyWorkoutEntry } from "./store";

/** Returns date strings (YYYY-MM-DD) for the last N days (yesterday, 2 days ago, ...). Call on client so "today" is correct. */
export function getRelativeSeedDates(mealDays: number = 5, workoutDays: number = 6): { mealDates: string[]; workoutDates: string[] } {
  const mealDates: string[] = [];
  const workoutDates: string[] = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  for (let i = 1; i <= workoutDays; i++) {
    const day = new Date(d);
    day.setDate(day.getDate() - i);
    const str = day.toISOString().slice(0, 10);
    workoutDates.push(str);
    if (i <= mealDays) mealDates.push(str);
  }
  return { mealDates, workoutDates };
}

/** Fixed IDs so dailyMeals can reference them. */
export const SEED_MEAL_IDS = {
  oatmeal: "seed_meal_oatmeal",
  eggs: "seed_meal_eggs",
  chickenSalad: "seed_meal_chicken_salad",
  salmon: "seed_meal_salmon",
  greekYogurt: "seed_meal_greek_yogurt",
  stirFry: "seed_meal_stir_fry",
  smoothie: "seed_meal_smoothie",
  turkeyWrap: "seed_meal_turkey_wrap",
  pasta: "seed_meal_pasta",
  proteinShake: "seed_meal_protein_shake",
} as const;

type SeedMealId = (typeof SEED_MEAL_IDS)[keyof typeof SEED_MEAL_IDS];

const baseCreatedAt = "2025-02-01T12:00:00.000Z";

export const seedMeals: Meal[] = [
  {
    id: SEED_MEAL_IDS.oatmeal,
    title: "Steel-cut oats with banana and walnuts",
    mealType: "breakfast",
    ingredients: [{ name: "Oats", amount: 80, unit: "g" }, { name: "Banana", amount: 1, unit: "piece" }, { name: "Almonds", amount: 15, unit: "g" }],
    servings: 1,
    macrosPerServing: { calories: 335, proteinG: 13, fatG: 11, carbsG: 49, fiberG: 7 },
    prepTimeMinutes: 8,
    createdAt: baseCreatedAt,
  },
  {
    id: SEED_MEAL_IDS.eggs,
    title: "Scrambled eggs with spinach",
    mealType: "breakfast",
    ingredients: [{ name: "Eggs", amount: 3, unit: "piece" }, { name: "Spinach", amount: 50, unit: "g" }],
    servings: 1,
    macrosPerServing: { calories: 280, proteinG: 22, fatG: 20, carbsG: 3, fiberG: 1 },
    prepTimeMinutes: 12,
    createdAt: baseCreatedAt,
  },
  {
    id: SEED_MEAL_IDS.chickenSalad,
    title: "Grilled chicken salad with lemon vinaigrette",
    mealType: "lunch",
    ingredients: [{ name: "Chicken breast", amount: 150, unit: "g" }, { name: "Mixed greens", amount: 80, unit: "g" }, { name: "Olive oil", amount: 1, unit: "tbsp" }],
    servings: 1,
    macrosPerServing: { calories: 380, proteinG: 42, fatG: 18, carbsG: 12, fiberG: 4 },
    prepTimeMinutes: 25,
    createdAt: baseCreatedAt,
  },
  {
    id: SEED_MEAL_IDS.salmon,
    title: "Baked salmon with broccoli",
    mealType: "dinner",
    ingredients: [{ name: "Salmon", amount: 180, unit: "g" }, { name: "Broccoli", amount: 150, unit: "g" }],
    servings: 1,
    macrosPerServing: { calories: 420, proteinG: 38, fatG: 24, carbsG: 12, fiberG: 4 },
    prepTimeMinutes: 35,
    createdAt: baseCreatedAt,
  },
  {
    id: SEED_MEAL_IDS.greekYogurt,
    title: "Greek yogurt with berries",
    mealType: "snack",
    ingredients: [{ name: "Greek yogurt", amount: 170, unit: "g" }, { name: "Mixed berries", amount: 80, unit: "g" }],
    servings: 1,
    macrosPerServing: { calories: 180, proteinG: 18, fatG: 4, carbsG: 22, fiberG: 2 },
    prepTimeMinutes: 3,
    createdAt: baseCreatedAt,
  },
  {
    id: SEED_MEAL_IDS.stirFry,
    title: "Chicken stir-fry with rice",
    mealType: "dinner",
    ingredients: [{ name: "Chicken thigh", amount: 120, unit: "g" }, { name: "Rice", amount: 150, unit: "g" }, { name: "Vegetables", amount: 100, unit: "g" }],
    servings: 1,
    macrosPerServing: { calories: 520, proteinG: 35, fatG: 14, carbsG: 58, fiberG: 3 },
    prepTimeMinutes: 28,
    createdAt: baseCreatedAt,
  },
  {
    id: SEED_MEAL_IDS.smoothie,
    title: "Protein smoothie",
    mealType: "breakfast",
    ingredients: [{ name: "Banana", amount: 1, unit: "piece" }, { name: "Protein powder", amount: 30, unit: "g" }, { name: "Milk", amount: 200, unit: "ml" }],
    servings: 1,
    macrosPerServing: { calories: 310, proteinG: 32, fatG: 4, carbsG: 38, fiberG: 2 },
    prepTimeMinutes: 5,
    createdAt: baseCreatedAt,
  },
  {
    id: SEED_MEAL_IDS.turkeyWrap,
    title: "Turkey and avocado wrap",
    mealType: "lunch",
    ingredients: [{ name: "Turkey breast", amount: 100, unit: "g" }, { name: "Avocado", amount: 50, unit: "g" }, { name: "Tortilla", amount: 1, unit: "piece" }],
    servings: 1,
    macrosPerServing: { calories: 390, proteinG: 28, fatG: 18, carbsG: 32, fiberG: 5 },
    prepTimeMinutes: 10,
    createdAt: baseCreatedAt,
  },
  {
    id: SEED_MEAL_IDS.pasta,
    title: "Pasta with turkey meatballs",
    mealType: "dinner",
    ingredients: [{ name: "Pasta", amount: 85, unit: "g" }, { name: "Turkey meatballs", amount: 120, unit: "g" }, { name: "Tomato sauce", amount: 100, unit: "g" }],
    servings: 1,
    macrosPerServing: { calories: 480, proteinG: 32, fatG: 12, carbsG: 58, fiberG: 4 },
    prepTimeMinutes: 30,
    createdAt: baseCreatedAt,
  },
  {
    id: SEED_MEAL_IDS.proteinShake,
    title: "Post-workout protein shake",
    mealType: "snack",
    ingredients: [{ name: "Protein powder", amount: 30, unit: "g" }, { name: "Milk", amount: 250, unit: "ml" }],
    servings: 1,
    macrosPerServing: { calories: 200, proteinG: 28, fatG: 3, carbsG: 12, fiberG: 1 },
    prepTimeMinutes: 2,
    createdAt: baseCreatedAt,
  },
];

const DAY_MENUS: (readonly [SeedMealId, number])[][] = [
  [[SEED_MEAL_IDS.oatmeal, 1], [SEED_MEAL_IDS.chickenSalad, 1], [SEED_MEAL_IDS.salmon, 1]],
  [[SEED_MEAL_IDS.smoothie, 1], [SEED_MEAL_IDS.turkeyWrap, 1], [SEED_MEAL_IDS.stirFry, 1]],
  [[SEED_MEAL_IDS.eggs, 1], [SEED_MEAL_IDS.chickenSalad, 1], [SEED_MEAL_IDS.pasta, 1]],
  [[SEED_MEAL_IDS.eggs, 1], [SEED_MEAL_IDS.greekYogurt, 1], [SEED_MEAL_IDS.salmon, 1]],
  [[SEED_MEAL_IDS.eggs, 1], [SEED_MEAL_IDS.chickenSalad, 1], [SEED_MEAL_IDS.stirFry, 1]],
];

const DAY_WORKOUTS: DailyWorkoutEntry[][] = [
  [{ type: "Running", calories: 340, minutes: 32 }],
  [{ type: "Strength Training", calories: 195, minutes: 42 }],
  [{ type: "Walking", calories: 130, minutes: 45 }, { type: "Yoga", calories: 85, minutes: 30 }],
  [{ type: "Cycling", calories: 265, minutes: 40 }],
  [{ type: "HIIT", calories: 240, minutes: 28 }],
  [{ type: "Strength Training", calories: 175, minutes: 38 }, { type: "Cooldown", calories: 35, minutes: 12 }],
];

/** Builds daily meals seed for the given dates (one breakfast, one lunch, one dinner per day). */
export function buildSeedDailyMealsForDates(dates: string[]): Record<string, DailyMealEntry[]> {
  const out: Record<string, DailyMealEntry[]> = {};
  dates.forEach((date, i) => {
    const menu = DAY_MENUS[i % DAY_MENUS.length];
    out[date] = menu.map(([mealId, servings]) => ({
      mealId, // already the string id e.g. seed_meal_oatmeal
      servings,
    }));
  });
  return out;
}

/** Builds daily workouts seed for the given dates. */
export function buildSeedDailyWorkoutsForDates(dates: string[]): Record<string, DailyWorkoutEntry[]> {
  const out: Record<string, DailyWorkoutEntry[]> = {};
  dates.forEach((date, i) => {
    out[date] = [...(DAY_WORKOUTS[i % DAY_WORKOUTS.length] ?? [])];
  });
  return out;
}

const SAMPLE_LOADED_KEY = "bioledger-sample-data-loaded";

export function isSampleDataLoaded(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(SAMPLE_LOADED_KEY) === "true";
}

export function setSampleDataLoaded(value: boolean): void {
  if (typeof window === "undefined") return;
  if (value) {
    localStorage.setItem(SAMPLE_LOADED_KEY, "true");
  } else {
    localStorage.removeItem(SAMPLE_LOADED_KEY);
  }
}
