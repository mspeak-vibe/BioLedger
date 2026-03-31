"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { id } from "@instantdb/react";
import { db } from "@/lib/instant-db";
import type { Meal, Profile } from "@/lib/types";
import type { DailyMealEntry, DailyWorkoutEntry } from "@/lib/store";
import {
  buildDailyMaps,
  defaultProfile,
  mealRowToMeal,
  mealToAttrs,
  profileRowToProfile,
  profileToAttrs,
} from "@/lib/instant-mappers";
import { clearDemoSession } from "@/lib/demo-mode";
import { useDemoMode } from "@/contexts/demo-mode-context";
import { useMealsStore } from "@/lib/meals-store";
import { useHydrated, useProfileStore } from "@/lib/store";
import { applySeedData } from "@/components/SeedDataLoader";
import { isSampleDataLoaded } from "@/lib/seed-data";

type BioLedgerContextValue = {
  authLoading: boolean;
  authReady: boolean;
  authError: string | null;
  user: { id: string; email?: string | null } | null;
  canWrite: boolean;
  dataLoading: boolean;
  profileDisplayName: string | null;
  profile: Profile;
  profileId: string | null;
  setProfile: (partial: Partial<Profile>) => void;
  meals: Meal[];
  addMeal: (meal: Omit<Meal, "id" | "createdAt">) => void;
  updateMeal: (mealId: string, meal: Omit<Meal, "id" | "createdAt">) => void;
  removeMeal: (mealId: string) => void;
  getMeal: (mealId: string) => Meal | undefined;
  dailyMeals: Record<string, DailyMealEntry[]>;
  dailyWorkouts: Record<string, DailyWorkoutEntry[]>;
  addMealToDay: (date: string, mealId: string, servings: number) => void;
  removeMealFromDay: (date: string, index: number) => void;
  addWorkoutToDay: (date: string, workout: DailyWorkoutEntry) => void;
  removeWorkoutFromDay: (date: string, index: number) => void;
  /** True only for signed-in (non-demo) users who have not saved a display name yet. */
  showProfileNamePrompt: boolean;
};

const BioLedgerContext = createContext<BioLedgerContextValue | null>(null);

const PROFILE_SAVE_MS = 450;

export function BioLedgerProvider({ children }: { children: ReactNode }) {
  const { isDemo } = useDemoMode();
  const hasHydrated = useHydrated();
  const zProfile = useProfileStore((s) => s.profile);
  const zDailyMeals = useProfileStore((s) => s.dailyMeals);
  const zDailyWorkouts = useProfileStore((s) => s.dailyWorkouts);
  const zMeals = useMealsStore((s) => s.meals);

  const { isLoading: authLoading, user, error: authErr } = db.useAuth();
  const demoMode = isDemo && !user;

  const query = user
    ? {
        profiles: {},
        meals: {},
        dailyMealLogs: {},
        dailyWorkoutLogs: {},
      }
    : null;

  const { isLoading: queryLoading, data, error: queryError } = db.useQuery(query);

  const canWrite = Boolean(user) || demoMode;

  const profileRows = data?.profiles ?? [];

  const profileRow = profileRows[0];
  const profileId = profileRow?.id ?? null;

  const [localProfile, setLocalProfile] = useState<Profile | null>(null);
  const profileSaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!profileRow) {
      if (!isDemo) setLocalProfile(null);
      return;
    }
    setLocalProfile(profileRowToProfile(profileRow as Parameters<typeof profileRowToProfile>[0]));
  }, [profileRow, isDemo]);

  const profile = useMemo(() => {
    if (demoMode) return zProfile;
    return localProfile ?? defaultProfile;
  }, [demoMode, zProfile, localProfile]);

  const profileDisplayName = useMemo(() => {
    if (demoMode) {
      const s = zProfile.displayName?.trim() ?? "";
      return s.length > 0 ? s : null;
    }
    const fromLocal = localProfile?.displayName?.trim();
    const fromRow = (profileRow as { displayName?: string | null } | undefined)?.displayName?.trim();
    const s = fromLocal || fromRow || "";
    return s.length > 0 ? s : null;
  }, [demoMode, zProfile.displayName, localProfile, profileRow]);

  const showProfileNamePrompt = useMemo(() => {
    if (!user || demoMode || !profileId) return false;
    const persisted = (profileRow as { displayName?: string | null } | undefined)?.displayName?.trim();
    return !persisted;
  }, [user, demoMode, profileId, profileRow]);

  const flushProfile = useCallback(
    (next: Profile) => {
      if (!canWrite || !profileId) return;
      db.transact(db.tx.profiles[profileId].update(profileToAttrs(next) as Record<string, unknown>));
    },
    [canWrite, profileId]
  );

  const setProfile = useCallback(
    (partial: Partial<Profile>) => {
      if (demoMode) {
        useProfileStore.getState().setProfile(partial);
        return;
      }
      setLocalProfile((prev) => {
        const base = prev ?? defaultProfile;
        return { ...base, ...partial };
      });
      if (!canWrite || !profileId) return;
      clearTimeout(profileSaveTimer.current);
      profileSaveTimer.current = setTimeout(() => {
        setLocalProfile((current) => {
          const merged = { ...(current ?? defaultProfile), ...partial };
          flushProfile(merged);
          return merged;
        });
      }, PROFILE_SAVE_MS);
    },
    [demoMode, canWrite, profileId, flushProfile]
  );

  useEffect(() => {
    if (user) clearDemoSession();
  }, [user]);

  useEffect(() => {
    if (!hasHydrated || !demoMode) return;
    if (isSampleDataLoaded()) return;
    applySeedData();
  }, [hasHydrated, demoMode]);

  const creatingProfileRef = useRef(false);
  useEffect(() => {
    if (!user || !canWrite || queryLoading || authLoading) return;
    if (profileRows.length > 0 || creatingProfileRef.current) return;
    creatingProfileRef.current = true;
    const pid = id();
    db.transact([
      db.tx.profiles[pid].update({
        ...profileToAttrs(defaultProfile),
        displayName: null,
      } as Record<string, unknown>).link({ owner: user.id }),
    ]).finally(() => {
      creatingProfileRef.current = false;
    });
  }, [user, canWrite, queryLoading, authLoading, profileRows.length]);

  const meals = useMemo(() => {
    if (demoMode) return zMeals;
    const rows = data?.meals ?? [];
    return rows.map((r) => mealRowToMeal(r as Parameters<typeof mealRowToMeal>[0]));
  }, [demoMode, zMeals, data]);

  const { dailyMeals, dailyWorkouts, mealLogIdsByDate, workoutLogIdsByDate } = useMemo(() => {
    if (demoMode) {
      return {
        dailyMeals: zDailyMeals,
        dailyWorkouts: zDailyWorkouts,
        mealLogIdsByDate: {} as Record<string, string[]>,
        workoutLogIdsByDate: {} as Record<string, string[]>,
      };
    }
    return buildDailyMaps(
      (data?.dailyMealLogs ?? []) as { id: string; date: string; mealKey: string; servings: number }[],
      (data?.dailyWorkoutLogs ?? []) as { id: string; date: string; workoutType: string; calories: number; minutes: number }[]
    );
  }, [demoMode, zDailyMeals, zDailyWorkouts, data]);

  const getMeal = useCallback(
    (mealId: string) => meals.find((m) => m.id === mealId),
    [meals]
  );

  const addMeal = useCallback(
    (meal: Omit<Meal, "id" | "createdAt">) => {
      if (demoMode) {
        useMealsStore.getState().addMeal(meal);
        return;
      }
      if (!canWrite || !user) return;
      const mid = id();
      const createdAt = new Date().toISOString();
      db.transact([
        db.tx.meals[mid]
          .update({
            ...mealToAttrs(meal),
            createdAt,
          } as Record<string, unknown>)
          .link({ owner: user.id }),
      ]);
    },
    [demoMode, canWrite, user]
  );

  const updateMeal = useCallback(
    (mealId: string, meal: Omit<Meal, "id" | "createdAt">) => {
      if (demoMode) {
        useMealsStore.getState().updateMeal(mealId, meal);
        return;
      }
      if (!canWrite) return;
      db.transact(db.tx.meals[mealId].update(mealToAttrs(meal) as Record<string, unknown>));
    },
    [demoMode, canWrite]
  );

  const removeMeal = useCallback(
    (mealId: string) => {
      if (demoMode) {
        useMealsStore.getState().removeMeal(mealId);
        return;
      }
      if (!canWrite) return;
      db.transact(db.tx.meals[mealId].delete());
    },
    [demoMode, canWrite]
  );

  const addMealToDay = useCallback(
    (date: string, mealKey: string, servings: number) => {
      if (demoMode) {
        useProfileStore.getState().addMealToDay(date, mealKey, servings);
        return;
      }
      if (!canWrite || !user) return;
      const lid = id();
      db.transact([
        db.tx.dailyMealLogs[lid]
          .update({ date, mealKey, servings })
          .link({ owner: user.id }),
      ]);
    },
    [demoMode, canWrite, user]
  );

  const removeMealFromDay = useCallback(
    (date: string, index: number) => {
      if (demoMode) {
        useProfileStore.getState().removeMealFromDay(date, index);
        return;
      }
      if (!canWrite) return;
      const ids = mealLogIdsByDate[date];
      const entityId = ids?.[index];
      if (!entityId) return;
      db.transact(db.tx.dailyMealLogs[entityId].delete());
    },
    [demoMode, canWrite, mealLogIdsByDate]
  );

  const addWorkoutToDay = useCallback(
    (date: string, workout: DailyWorkoutEntry) => {
      if (demoMode) {
        useProfileStore.getState().addWorkoutToDay(date, workout);
        return;
      }
      if (!canWrite || !user) return;
      const wid = id();
      db.transact([
        db.tx.dailyWorkoutLogs[wid]
          .update({
            date,
            workoutType: workout.type,
            calories: workout.calories,
            minutes: workout.minutes,
          })
          .link({ owner: user.id }),
      ]);
    },
    [demoMode, canWrite, user]
  );

  const removeWorkoutFromDay = useCallback(
    (date: string, index: number) => {
      if (demoMode) {
        useProfileStore.getState().removeWorkoutFromDay(date, index);
        return;
      }
      if (!canWrite) return;
      const ids = workoutLogIdsByDate[date];
      const entityId = ids?.[index];
      if (!entityId) return;
      db.transact(db.tx.dailyWorkoutLogs[entityId].delete());
    },
    [demoMode, canWrite, workoutLogIdsByDate]
  );

  const combinedAuthErr = authErr?.message ?? null;
  const authReady = !authLoading && Boolean(user) && !combinedAuthErr;
  const dataReady = Boolean(user) && (!queryLoading || Boolean(queryError));

  const value: BioLedgerContextValue = {
    authLoading,
    authReady,
    authError: combinedAuthErr,
    user: user ?? null,
    canWrite,
    dataLoading:
      combinedAuthErr !== null ? false : !authReady ? false : !dataReady,
    profileDisplayName,
    profile,
    profileId,
    setProfile,
    meals,
    addMeal,
    updateMeal,
    removeMeal,
    getMeal,
    dailyMeals,
    dailyWorkouts,
    addMealToDay,
    removeMealFromDay,
    addWorkoutToDay,
    removeWorkoutFromDay,
    showProfileNamePrompt,
  };

  return <BioLedgerContext.Provider value={value}>{children}</BioLedgerContext.Provider>;
}

export function useBioLedger(): BioLedgerContextValue {
  const ctx = useContext(BioLedgerContext);
  if (!ctx) {
    throw new Error("useBioLedger must be used within BioLedgerProvider");
  }
  return ctx;
}
