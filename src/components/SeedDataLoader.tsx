"use client";

import { useEffect } from "react";
import { useHydrated } from "@/lib/store";
import { useMealsStore } from "@/lib/meals-store";
import { useProfileStore } from "@/lib/store";
import {
  setSampleDataLoaded,
  seedMeals,
  getRelativeSeedDates,
  buildSeedDailyMealsForDates,
  buildSeedDailyWorkoutsForDates,
} from "@/lib/seed-data";

/**
 * Applies seed data: meals plus dailyMeals/dailyWorkouts for the last 5–6 days (relative to today)
 * so the default Day in the Life view shows data.
 */
export function applySeedData(): void {
  const { mealDates, workoutDates } = getRelativeSeedDates(5, 6);
  const seedDailyMeals = buildSeedDailyMealsForDates(mealDates);
  const seedDailyWorkouts = buildSeedDailyWorkoutsForDates(workoutDates);

  // Set meals first so dailyMeals entries resolve when profile is updated
  useMealsStore.setState((state) => {
    const seedIds = new Set(seedMeals.map((m) => m.id));
    const keepFromExisting = state.meals.filter((m) => !seedIds.has(m.id));
    return { meals: [...keepFromExisting, ...seedMeals] };
  });

  const profileState = useProfileStore.getState();
  useProfileStore.setState({
    dailyMeals: { ...profileState.dailyMeals, ...seedDailyMeals },
    dailyWorkouts: { ...profileState.dailyWorkouts, ...seedDailyWorkouts },
  });

  setSampleDataLoaded(true);
}

/**
 * Runs once after hydration: if sample data has not been loaded yet, injects seed data.
 * Safe to remove when you add a database and use real data.
 */
export function SeedDataLoader() {
  const hasHydrated = useHydrated();

  useEffect(() => {
    if (!hasHydrated) return;
    const t = setTimeout(() => applySeedData(), 0);
    return () => clearTimeout(t);
  }, [hasHydrated]);

  return null;
}
