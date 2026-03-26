import type { Profile, DerivedBaseline } from "./types";

const LBS_PER_KG = 2.20462;
const INCHES_PER_CM = 2.54;
const CAL_PER_LB_FAT = 3500;
const DAYS_PER_MONTH = 30.4375;

/** Baseline (non-exercise) activity multipliers for TDEE. Workouts are added separately. */
const BASELINE_ACTIVITY_MULTIPLIERS: Record<Profile["lifestyle"], number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

function roundTo(n: number, step: number): number {
  return Math.round(n / step) * step;
}

export function computeDerivedBaseline(profile: Profile): DerivedBaseline | null {
  const { sex, age, heightFt, heightIn, currentWeightLb, goalWeightLb, timelineMonths, proteinPreference } = profile;
  const lifestyle = profile.lifestyle ?? "moderate";

  if (
    typeof age !== "number" ||
    age <= 0 ||
    typeof heightFt !== "number" ||
    heightFt < 0 ||
    typeof heightIn !== "number" ||
    heightIn < 0 ||
    heightIn > 11 ||
    typeof currentWeightLb !== "number" ||
    currentWeightLb <= 0 ||
    typeof goalWeightLb !== "number" ||
    goalWeightLb < 0 ||
    typeof timelineMonths !== "number" ||
    timelineMonths <= 0
  ) {
    return null;
  }

  const totalInches = heightFt * 12 + heightIn;
  const heightCm = totalInches * INCHES_PER_CM;
  const kg = currentWeightLb / LBS_PER_KG;

  const bmr =
    sex === "male"
      ? 10 * kg + 6.25 * heightCm - 5 * age + 5
      : 10 * kg + 6.25 * heightCm - 5 * age - 161;

  const multiplier = BASELINE_ACTIVITY_MULTIPLIERS[lifestyle];
  const tdee = bmr * multiplier;

  const totalLossLb = Math.max(0, currentWeightLb - goalWeightLb);
  const totalDeficit = totalLossLb * CAL_PER_LB_FAT;
  const days = timelineMonths * DAYS_PER_MONTH;
  const rawDailyDeficit = totalDeficit / days;
  const suggestedDailyCalorieDeficit =
    totalLossLb === 0
      ? 0
      : Math.round(Math.min(400, Math.max(150, rawDailyDeficit)));
  const baselineFoodBudget = Math.max(0, Math.round(tdee - suggestedDailyCalorieDeficit));
  const projectedWeeklyLossLb = (suggestedDailyCalorieDeficit * 7) / CAL_PER_LB_FAT;

  const proteinPerLb = proteinPreference === "high" ? 1.0 : 0.8;
  const proteinG = roundTo(currentWeightLb * proteinPerLb, 5);
  const fatG = roundTo((0.25 * tdee) / 9, 5);
  const fiberG = Math.round((14 * tdee) / 1000);
  const carbsCalories = tdee - (proteinG * 4 + fatG * 9);
  const carbsGAtMaintenance = Math.max(0, roundTo(carbsCalories / 4, 5));

  return {
    heightCm,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    suggestedDailyCalorieDeficit,
    baselineFoodBudget,
    projectedWeeklyLossLb,
    baselineMacros: {
      proteinG,
      fatG,
      fiberG,
      carbsGAtMaintenance,
    },
  };
}
