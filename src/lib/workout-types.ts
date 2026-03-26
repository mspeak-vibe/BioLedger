/** Apple Watch–style workout types (abbreviated list). */
export const WORKOUT_TYPES = [
  "Running",
  "Walking",
  "Cycling",
  "Swimming",
  "HIIT",
  "Strength Training",
  "Yoga",
  "Pilates",
  "Elliptical",
  "Rowing",
  "Stair Stepper",
  "Hiking",
  "Dance",
  "Core Training",
  "Functional Strength",
  "Mixed Cardio",
  "Cooldown",
  "Other",
] as const;

export type WorkoutType = (typeof WORKOUT_TYPES)[number];
