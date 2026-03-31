import { useEffect } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Profile } from "./types";

export const defaultProfile: Profile = {
  displayName: undefined,
  sex: "male",
  age: 30,
  heightFt: 5,
  heightIn: 9,
  annualSalary: undefined,
  goalTypes: [],
  goalStartDate: undefined,
  currentWeightLb: 180,
  goalWeightLb: 165,
  timelineMonths: 4,
  lifestyle: "moderate",
  proteinPreference: "balanced",
  dailyMealPrepMinutes: undefined,
};

export type DailyMealEntry = { mealId: string; servings: number };
export type DailyWorkoutEntry = { type: string; calories: number; minutes: number };

type ProfileStore = {
  profile: Profile;
  setProfile: (partial: Partial<Profile>) => void;
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  /** Date (YYYY-MM-DD) -> meals logged that day (meal id + servings). */
  dailyMeals: Record<string, DailyMealEntry[]>;
  /** Date (YYYY-MM-DD) -> workouts that day (type, calories, minutes). */
  dailyWorkouts: Record<string, DailyWorkoutEntry[]>;
  addMealToDay: (date: string, mealId: string, servings: number) => void;
  removeMealFromDay: (date: string, index: number) => void;
  setDailyMealsForDate: (date: string, entries: DailyMealEntry[]) => void;
  addWorkoutToDay: (date: string, workout: DailyWorkoutEntry) => void;
  removeWorkoutFromDay: (date: string, index: number) => void;
  setDailyWorkoutsForDate: (date: string, entries: DailyWorkoutEntry[]) => void;
};

export const useProfileStore = create<ProfileStore>()(
  persist(
    (set) => ({
      profile: defaultProfile,
      setProfile: (partial) =>
        set((state) => ({
          profile: { ...state.profile, ...partial },
        })),
      _hasHydrated: false,
      setHasHydrated: (state) => set({ _hasHydrated: state }),
      dailyMeals: {},
      dailyWorkouts: {},
      addMealToDay: (date, mealId, servings) =>
        set((state) => ({
          dailyMeals: {
            ...state.dailyMeals,
            [date]: [...(state.dailyMeals[date] ?? []), { mealId, servings }],
          },
        })),
      removeMealFromDay: (date, index) =>
        set((state) => ({
          dailyMeals: {
            ...state.dailyMeals,
            [date]: (state.dailyMeals[date] ?? []).filter((_, i) => i !== index),
          },
        })),
      setDailyMealsForDate: (date, entries) =>
        set((state) => ({ dailyMeals: { ...state.dailyMeals, [date]: entries } })),
      addWorkoutToDay: (date, workout) =>
        set((state) => ({
          dailyWorkouts: {
            ...state.dailyWorkouts,
            [date]: [...(state.dailyWorkouts[date] ?? []), workout],
          },
        })),
      removeWorkoutFromDay: (date, index) =>
        set((state) => ({
          dailyWorkouts: {
            ...state.dailyWorkouts,
            [date]: (state.dailyWorkouts[date] ?? []).filter((_, i) => i !== index),
          },
        })),
      setDailyWorkoutsForDate: (date, entries) =>
        set((state) => ({ dailyWorkouts: { ...state.dailyWorkouts, [date]: entries } })),
    }),
    {
      name: "bioledger-profile",
      storage: createJSONStorage(() => (typeof window === "undefined" ? { getItem: () => null, setItem: () => {}, removeItem: () => {} } : localStorage)),
      onRehydrateStorage: () => (_state, _err) => {
        useProfileStore.getState().setHasHydrated(true);
      },
      partialize: (state) => ({
        profile: state.profile,
        dailyMeals: state.dailyMeals,
        dailyWorkouts: state.dailyWorkouts,
      }),
    }
  )
);

export function useHydrated(): boolean {
  const hasHydrated = useProfileStore((s) => s._hasHydrated);
  const setHasHydrated = useProfileStore((s) => s.setHasHydrated);

  // onRehydrateStorage can fail to run in Next.js; ensure we show the form after client mount
  useEffect(() => {
    if (!hasHydrated) {
      const rafId = requestAnimationFrame(() => setHasHydrated(true));
      const timeoutId = setTimeout(() => setHasHydrated(true), 150);
      return () => {
        cancelAnimationFrame(rafId);
        clearTimeout(timeoutId);
      };
    }
  }, [hasHydrated, setHasHydrated]);

  return hasHydrated;
}
