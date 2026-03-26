"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Meal } from "./types";

type MealsStore = {
  meals: Meal[];
  addMeal: (meal: Omit<Meal, "id" | "createdAt">) => void;
  updateMeal: (id: string, meal: Omit<Meal, "id" | "createdAt">) => void;
  removeMeal: (id: string) => void;
  getMeal: (id: string) => Meal | undefined;
};

function generateId(): string {
  return `meal_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export const useMealsStore = create<MealsStore>()(
  persist(
    (set, get) => ({
      meals: [],
      addMeal: (meal) =>
        set((state) => ({
          meals: [
            ...state.meals,
            {
              ...meal,
              id: generateId(),
              createdAt: new Date().toISOString(),
            },
          ],
        })),
      updateMeal: (id, meal) =>
        set((state) => ({
          meals: state.meals.map((m) =>
            m.id === id ? { ...meal, id: m.id, createdAt: m.createdAt } : m
          ),
        })),
      removeMeal: (id) =>
        set((state) => ({ meals: state.meals.filter((m) => m.id !== id) })),
      getMeal: (id) => get().meals.find((m) => m.id === id),
    }),
    {
      name: "bioledger-meals",
      storage: createJSONStorage(() =>
        typeof window === "undefined"
          ? { getItem: () => null, setItem: () => {}, removeItem: () => {} }
          : {
              getItem: (name: string) => {
                try {
                  const s = localStorage.getItem(name);
                  if (s == null) return null;
                  JSON.parse(s); // ensure valid JSON so zustand doesn't throw
                  return s;
                } catch {
                  return null;
                }
              },
              setItem: (name: string, value: string) => {
                try {
                  localStorage.setItem(name, value);
                } catch {
                  // ignore
                }
              },
              removeItem: (name: string) => {
                try {
                  localStorage.removeItem(name);
                } catch {
                  // ignore
                }
              },
            }
      ),
      partialize: (state) => ({ meals: state.meals }),
    }
  )
);
