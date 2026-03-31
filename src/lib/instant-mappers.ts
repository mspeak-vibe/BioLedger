import type { GoalType, Meal, MealIngredient, MealMacros, Profile } from "./types";
import { defaultProfile } from "./store";

export function profileRowToProfile(row: {
  displayName?: string | null;
  sex: string;
  age: number;
  heightFt: number;
  heightIn: number;
  annualSalary?: number | null;
  goalTypesJson: string;
  goalStartDate?: string | null;
  currentWeightLb: number;
  goalWeightLb: number;
  timelineMonths: number;
  lifestyle: string;
  proteinPreference: string;
  dailyMealPrepMinutes?: number | null;
}): Profile {
  let goalTypes: GoalType[] = [];
  try {
    goalTypes = JSON.parse(row.goalTypesJson || "[]");
  } catch {
    goalTypes = [];
  }
  return {
    sex: row.sex as Profile["sex"],
    age: row.age,
    heightFt: row.heightFt,
    heightIn: row.heightIn,
    annualSalary: row.annualSalary ?? undefined,
    goalTypes,
    goalStartDate: row.goalStartDate ?? undefined,
    currentWeightLb: row.currentWeightLb,
    goalWeightLb: row.goalWeightLb,
    timelineMonths: row.timelineMonths,
    lifestyle: row.lifestyle as Profile["lifestyle"],
    proteinPreference: row.proteinPreference as Profile["proteinPreference"],
    dailyMealPrepMinutes: row.dailyMealPrepMinutes ?? undefined,
  };
}

export function profileToAttrs(p: Profile): Record<string, unknown> {
  return {
    displayName: p.displayName?.trim() ? p.displayName.trim() : null,
    sex: p.sex,
    age: p.age,
    heightFt: p.heightFt,
    heightIn: p.heightIn,
    annualSalary: p.annualSalary ?? null,
    goalTypesJson: JSON.stringify(p.goalTypes ?? []),
    goalStartDate: p.goalStartDate ?? null,
    currentWeightLb: p.currentWeightLb,
    goalWeightLb: p.goalWeightLb,
    timelineMonths: p.timelineMonths,
    lifestyle: p.lifestyle,
    proteinPreference: p.proteinPreference,
    dailyMealPrepMinutes: p.dailyMealPrepMinutes ?? null,
  };
}

export function mealRowToMeal(row: {
  id: string;
  title: string;
  mealType?: string | null;
  ingredientsJson: string;
  servings: number;
  macrosJson: string;
  prepTimeMinutes?: number | null;
  createdAt: string;
}): Meal {
  let ingredients: MealIngredient[] = [];
  let macrosPerServing: MealMacros = {
    calories: 0,
    proteinG: 0,
    fatG: 0,
    carbsG: 0,
    fiberG: 0,
  };
  try {
    ingredients = JSON.parse(row.ingredientsJson || "[]");
  } catch {
    ingredients = [];
  }
  try {
    macrosPerServing = JSON.parse(row.macrosJson || "{}");
  } catch {
    /* keep default */
  }
  return {
    id: row.id,
    title: row.title,
    mealType: row.mealType as Meal["mealType"],
    ingredients,
    servings: row.servings,
    macrosPerServing,
    prepTimeMinutes: row.prepTimeMinutes ?? undefined,
    createdAt: row.createdAt,
  };
}

export function mealToAttrs(meal: Omit<Meal, "id" | "createdAt">): Record<string, unknown> {
  return {
    title: meal.title,
    mealType: meal.mealType ?? null,
    ingredientsJson: JSON.stringify(meal.ingredients),
    servings: meal.servings,
    macrosJson: JSON.stringify(meal.macrosPerServing),
    prepTimeMinutes: meal.prepTimeMinutes ?? null,
  };
}

function sortLogsByDateThenId<T extends { id: string; date: string }>(logs: T[]): T[] {
  return [...logs].sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date)));
}

export function buildDailyMaps(
  mealLogs: { id: string; date: string; mealKey: string; servings: number }[],
  workoutLogs: { id: string; date: string; workoutType: string; calories: number; minutes: number }[]
): {
  dailyMeals: Record<string, { mealId: string; servings: number }[]>;
  dailyWorkouts: Record<string, { type: string; calories: number; minutes: number }[]>;
  mealLogIdsByDate: Record<string, string[]>;
  workoutLogIdsByDate: Record<string, string[]>;
} {
  const dailyMeals: Record<string, { mealId: string; servings: number }[]> = {};
  const mealLogIdsByDate: Record<string, string[]> = {};
  for (const row of sortLogsByDateThenId(mealLogs)) {
    if (!dailyMeals[row.date]) dailyMeals[row.date] = [];
    dailyMeals[row.date].push({ mealId: row.mealKey, servings: row.servings });
    if (!mealLogIdsByDate[row.date]) mealLogIdsByDate[row.date] = [];
    mealLogIdsByDate[row.date].push(row.id);
  }
  const dailyWorkouts: Record<string, { type: string; calories: number; minutes: number }[]> = {};
  const workoutLogIdsByDate: Record<string, string[]> = {};
  for (const row of sortLogsByDateThenId(workoutLogs)) {
    if (!dailyWorkouts[row.date]) dailyWorkouts[row.date] = [];
    dailyWorkouts[row.date].push({
      type: row.workoutType,
      calories: row.calories,
      minutes: row.minutes,
    });
    if (!workoutLogIdsByDate[row.date]) workoutLogIdsByDate[row.date] = [];
    workoutLogIdsByDate[row.date].push(row.id);
  }
  return { dailyMeals, dailyWorkouts, mealLogIdsByDate, workoutLogIdsByDate };
}

export { defaultProfile };
