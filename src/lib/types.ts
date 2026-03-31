/** Goal type options; user can select multiple. */
export const GOAL_TYPES = ["lose weight", "body recomposition"] as const;
export type GoalType = (typeof GOAL_TYPES)[number];

export type Profile = {
  /** Shown in the header when signed in (optional). */
  displayName?: string;
  sex: "male" | "female";
  age: number;
  heightFt: number;
  heightIn: number;
  /** Annual salary (used to compute cost of time per minute). Optional. */
  annualSalary?: number;
  /** Selected goal types (multiple allowed). */
  goalTypes: GoalType[];
  /** Date the user started this goal (YYYY-MM-DD). Optional. */
  goalStartDate?: string;
  currentWeightLb: number;
  goalWeightLb: number;
  timelineMonths: number;
  /** Baseline (non-exercise) activity; workouts are logged separately. */
  lifestyle: "sedentary" | "light" | "moderate" | "active";
  proteinPreference: "balanced" | "high";
  /** Daily time available for meal prep, in total minutes. Optional. */
  dailyMealPrepMinutes?: number;
};

export type DerivedBaseline = {
  heightCm: number;
  bmr: number;
  /** Maintenance calories (body + baseline activity). Does NOT depend on weight-loss goal. */
  tdee: number;
  /** From weight-loss goal + timeline. Subtracted from TDEE to get Baseline Food Budget. */
  suggestedDailyCalorieDeficit: number;
  /** TDEE − deficit. Daily food budget before any workout adjustment. */
  baselineFoodBudget: number;
  projectedWeeklyLossLb: number;
  baselineMacros: {
    proteinG: number;
    fatG: number;
    fiberG: number;
    carbsGAtMaintenance: number;
  };
};

/** Supported units for ingredient amounts. */
export const MEAL_UNITS = ["g", "oz", "ml", "cup", "tbsp", "tsp", "lb", "serving", "piece", "clove"] as const;
export type MealUnit = (typeof MEAL_UNITS)[number];

export type MealIngredient = {
  name: string;
  amount: number;
  unit: MealUnit;
};

export type MealMacros = {
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  fiberG: number;
};

/** Meal type for segmenting/filtering saved meals. */
export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack", "drink"] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export type Meal = {
  id: string;
  title: string;
  /** Segment for finding meals (breakfast, lunch, dinner, snack, drink). Defaults to snack for older saved meals. */
  mealType?: MealType;
  ingredients: MealIngredient[];
  servings: number;
  /** Macros per one serving. */
  macrosPerServing: MealMacros;
  /** Total time to create the meal (hours and minutes), stored as total minutes. Optional for older saved meals. */
  prepTimeMinutes?: number;
  createdAt: string; // ISO
};
