import type { Profile } from "./types";

export type ProteinEfficiencyRating =
  | "N/A"
  | "Inefficient"
  | "Acceptable"
  | "Efficient";

/** Real-food ceiling (g per 100 kcal); scoring caps here to avoid perverse incentives. */
export const MAX_CAP = 18;

function roundTo(n: number, step: number): number {
  return Math.round(n / step) * step;
}

/**
 * Daily protein target in grams from profile (balanced: 0.8 g/lb, high: 1.0 g/lb), rounded to nearest 5 g.
 */
export function getProteinTargetG(profile: Profile): number {
  const lb = profile.currentWeightLb;
  if (typeof lb !== "number" || lb <= 0) return 0;
  const perLb = profile.proteinPreference === "high" ? 1.0 : 0.8;
  return roundTo(lb * perLb, 5);
}

/**
 * Target protein efficiency: grams protein per 100 kcal that would hit the user's protein target within their baseline budget.
 * E_target = (proteinTargetG / baselineFoodBudgetKcal) * 100
 */
export function getTargetEfficiencyPer100kcal(
  profile: Profile,
  baselineFoodBudgetKcal: number
): number {
  const budget = Math.max(0, baselineFoodBudgetKcal);
  if (budget <= 0) return 0;
  const proteinG = getProteinTargetG(profile);
  return (proteinG / budget) * 100;
}

/** prepBudgetMinutesPerDay from profile (daily time available for meal prep). */
export function getPrepBudgetMinutesPerDay(profile: Profile): number {
  const m = profile.dailyMealPrepMinutes;
  return typeof m === "number" && m > 0 ? m : 0;
}

/**
 * Target grams protein per prep minute = proteinTargetG / prepBudgetMinutesPerDay.
 * Returns null if no prep budget in profile.
 */
export function getTargetGPerPrepMin(profile: Profile): number | null {
  const prepBudget = getPrepBudgetMinutesPerDay(profile);
  if (prepBudget <= 0) return null;
  const proteinG = getProteinTargetG(profile);
  return proteinG / prepBudget;
}

/**
 * dailyTimeCost$ = prepBudgetMinutesPerDay * dollarsPerMinute.
 * Target g/$ = proteinTargetG / dailyTimeCost$.
 * Returns null if dailyTimeCost$ <= 0.
 */
export function getTargetGPerDollar(
  profile: Profile,
  dollarsPerMinute: number
): number | null {
  const prepBudget = getPrepBudgetMinutesPerDay(profile);
  if (prepBudget <= 0 || !Number.isFinite(dollarsPerMinute) || dollarsPerMinute <= 0)
    return null;
  const dailyTimeCost$ = prepBudget * dollarsPerMinute;
  if (dailyTimeCost$ <= 0) return null;
  const proteinG = getProteinTargetG(profile);
  return proteinG / dailyTimeCost$;
}

export type RateProteinEfficiencyParams = {
  calories: number;
  proteinG: number;
  E_target: number;
};

export type ProteinEfficiencyResult = {
  proteinPer100kcal: number | null;
  rating: ProteinEfficiencyRating;
  /** For UI bars: clamp(proteinPer100kcal / E_target, 0, 2). Null when N/A. */
  normalized: number | null;
  /** Value used for rating bands (capped at MAX_CAP). */
  cappedForScoring: number | null;
};

/**
 * Rates protein efficiency for a meal or day. Uses E_target for personalized bands.
 * Capped at MAX_CAP for scoring so we don't reward extremes.
 */
export function rateProteinEfficiency(params: RateProteinEfficiencyParams): ProteinEfficiencyResult {
  const { calories, proteinG, E_target } = params;

  if (typeof calories !== "number" || typeof proteinG !== "number" || calories <= 0) {
    return {
      proteinPer100kcal: null,
      rating: "N/A",
      normalized: null,
      cappedForScoring: null,
    };
  }

  const raw = (proteinG / calories) * 100;
  const cappedForScoring = Math.min(raw, MAX_CAP);

  if (typeof E_target !== "number" || E_target <= 0) {
    return {
      proteinPer100kcal: raw,
      rating: "N/A",
      normalized: null,
      cappedForScoring,
    };
  }

  const ratio = raw / E_target;
  let rating: ProteinEfficiencyRating;
  if (ratio < 0.8) rating = "Inefficient";
  else if (ratio < 1.3) rating = "Acceptable";
  else rating = "Efficient";

  const normalized = Math.max(0, Math.min(2, ratio));

  return {
    proteinPer100kcal: raw,
    rating,
    normalized,
    cappedForScoring,
  };
}

export type RateGPerPrepMinParams = {
  proteinG: number;
  prepMinutes: number;
  targetGPerPrepMin: number | null;
};

/** actual_g_per_min = proteinG / prepMinutes. prepMinutes ≤ 0 → N/A. Same rating bands as efficiency. */
export function rateGPerPrepMin(params: RateGPerPrepMinParams): {
  value: number | null;
  rating: ProteinEfficiencyRating;
} {
  const { proteinG, prepMinutes, targetGPerPrepMin } = params;
  if (prepMinutes <= 0 || targetGPerPrepMin == null || targetGPerPrepMin <= 0) {
    return { value: prepMinutes > 0 ? proteinG / prepMinutes : null, rating: "N/A" };
  }
  const value = proteinG / prepMinutes;
  const ratio = value / targetGPerPrepMin;
  let rating: ProteinEfficiencyRating;
  if (ratio < 0.8) rating = "Inefficient";
  else if (ratio < 1.3) rating = "Acceptable";
  else rating = "Efficient";
  return { value, rating };
}

export type RateGPerDollarParams = {
  proteinG: number;
  prepMinutes: number;
  dollarsPerMinute: number;
  targetGPerDollar: number | null;
};

/** actual_g_per_$ = proteinG / (prepMinutes * dollarsPerMinute). prepMinutes ≤ 0 → N/A. */
export function rateGPerDollar(params: RateGPerDollarParams): {
  value: number | null;
  rating: ProteinEfficiencyRating;
} {
  const { proteinG, prepMinutes, dollarsPerMinute, targetGPerDollar } = params;
  const dailyCost = prepMinutes * dollarsPerMinute;
  if (prepMinutes <= 0 || dailyCost <= 0 || targetGPerDollar == null || targetGPerDollar <= 0) {
    return {
      value: dailyCost > 0 ? proteinG / dailyCost : null,
      rating: "N/A",
    };
  }
  const value = proteinG / dailyCost;
  const ratio = value / targetGPerDollar;
  let rating: ProteinEfficiencyRating;
  if (ratio < 0.8) rating = "Inefficient";
  else if (ratio < 1.3) rating = "Acceptable";
  else rating = "Efficient";
  return { value, rating };
}

/** Universal tier thresholds: < 0.8 Below target, 0.8–1.3 On track, ≥ 1.3 Above target. */
const SCORE_CAP = 2;

export type EfficiencyScoreInput = {
  ratioGPer100Kcal: number | null;
  ratioGPerMin: number | null;
  ratioGPerDollar: number | null;
};

/**
 * Weighted holistic score 0–100.
 * score_i = clamp(ratio_i, 0, 2); overall = 0.8*score_100 + 0.1*score_min + 0.1*score_$; then (overall/2)*100.
 */
export function computeEfficiencyScore(params: EfficiencyScoreInput): number {
  const clamp = (r: number) => Math.max(0, Math.min(SCORE_CAP, r));
  const s100 = params.ratioGPer100Kcal != null ? clamp(params.ratioGPer100Kcal) : 0;
  const sMin = params.ratioGPerMin != null ? clamp(params.ratioGPerMin) : 0;
  const sDollar = params.ratioGPerDollar != null ? clamp(params.ratioGPerDollar) : 0;
  const overall = 0.8 * s100 + 0.1 * sMin + 0.1 * sDollar;
  return Math.round((overall / SCORE_CAP) * 100);
}

/**
 * Day efficiency score (0–100): 50% calories consumed/budget + 50% protein consumed/target.
 * Uses the same day data as Day in the Life (that day's consumed and that day's budget/targets).
 * Ratios are clamped 0–1 so score stays 0–100.
 */
export function computeDayEfficiencyScore(params: {
  caloriesConsumed: number;
  caloriesBudget: number;
  proteinConsumed: number;
  proteinTarget: number;
}): number {
  const { caloriesConsumed, caloriesBudget, proteinConsumed, proteinTarget } = params;
  const calRatio =
    caloriesBudget > 0 ? Math.max(0, Math.min(1, caloriesConsumed / caloriesBudget)) : 0;
  const proteinRatio =
    proteinTarget > 0 ? Math.max(0, Math.min(1, proteinConsumed / proteinTarget)) : 0;
  const score = 0.5 * calRatio + 0.5 * proteinRatio;
  return Math.round(score * 100);
}

// --- Day Close Efficiency (end-of-day score from full-day targets) ---

export type DayCloseTargets = {
  caloriesTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  fiberTarget?: number;
};

export type DayCloseActuals = {
  caloriesActual: number;
  proteinActual: number;
  carbsActual: number;
  fatActual: number;
  fiberActual?: number;
};

export type DayCloseInput = {
  targets: DayCloseTargets;
  actuals: DayCloseActuals;
  prepMinutesTotal: number;
  dollarsPerMinute: number;
  prepBudgetMinutesPerDay: number;
};

export type DayCloseResult = {
  dayCloseScore100: number;
  label: "Below target" | "On track" | "Above target";
  complianceFactor: number;
  proteinFactor: number;
  calFactor: number;
  weightedEfficiency100: number;
  /** Normalized ratios (0..2) for UI breakdown; null if N/A */
  R_kcal: number | null;
  R_min: number | null;
  R_$: number | null;
  /** Raw efficiencies for display */
  E_kcal: number | null;
  E_min: number | null;
  E_$: number | null;
};

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

/**
 * 1) ComplianceFactor (0..1)
 * proteinFactor = clamp(proteinActual / proteinTarget, 0, 1)
 * calTol = 0.10 * caloriesTarget; calFactor = clamp(1 - |calActual - calTarget|/calTol, 0, 1)
 * ComplianceFactor = 0.6*proteinFactor + 0.4*calFactor
 */
export function computeComplianceFactor(
  actuals: DayCloseActuals,
  targets: DayCloseTargets
): { complianceFactor: number; proteinFactor: number; calFactor: number } {
  const proteinFactor =
    targets.proteinTarget > 0
      ? clamp(actuals.proteinActual / targets.proteinTarget, 0, 1)
      : 0;
  const calTol = 0.1 * targets.caloriesTarget;
  const calFactor =
    calTol > 0
      ? clamp(
          1 - Math.abs(actuals.caloriesActual - targets.caloriesTarget) / calTol,
          0,
          1
        )
      : 0;
  const complianceFactor = 0.6 * proteinFactor + 0.4 * calFactor;
  return { complianceFactor, proteinFactor, calFactor };
}

/**
 * 2–4) Day Close Score: efficiency ratios (personalized for the day's targets),
 * weighted efficiency 0–100, then multiplied by ComplianceFactor.
 */
export function computeDayCloseScore(input: DayCloseInput): DayCloseResult {
  const { targets, actuals, prepMinutesTotal, dollarsPerMinute, prepBudgetMinutesPerDay } = input;

  const { complianceFactor, proteinFactor, calFactor } = computeComplianceFactor(
    actuals,
    targets
  );

  const proteinActual = actuals.proteinActual;
  const caloriesActual = actuals.caloriesActual;

  const E_kcal =
    caloriesActual > 0 ? (proteinActual / caloriesActual) * 100 : null;
  const E_min = prepMinutesTotal > 0 ? proteinActual / prepMinutesTotal : null;
  const dailyCost$ = prepMinutesTotal * dollarsPerMinute;
  const E_$ = dailyCost$ > 0 ? proteinActual / dailyCost$ : null;

  const caloriesTarget = targets.caloriesTarget;
  const proteinTarget = targets.proteinTarget;

  const E_kcal_target =
    caloriesTarget > 0 ? (proteinTarget / caloriesTarget) * 100 : null;
  const E_min_target =
    prepBudgetMinutesPerDay > 0
      ? proteinTarget / prepBudgetMinutesPerDay
      : null;
  const dailyTimeCost$ = prepBudgetMinutesPerDay * dollarsPerMinute;
  const E_$_target =
    dailyTimeCost$ > 0 ? proteinTarget / dailyTimeCost$ : null;

  const R_kcal =
    E_kcal != null && E_kcal_target != null && E_kcal_target > 0
      ? clamp(E_kcal / E_kcal_target, 0, 2)
      : null;
  const R_min =
    E_min != null && E_min_target != null && E_min_target > 0
      ? clamp(E_min / E_min_target, 0, 2)
      : null;
  const R_$ =
    E_$ != null && E_$_target != null && E_$_target > 0
      ? clamp(E_$ / E_$_target, 0, 2)
      : null;

  const wKcal = 0.8;
  const wMin = 0.1;
  const wDollar = 0.1;
  let totalWeight = 0;
  let weightedSum = 0;
  if (R_kcal != null) {
    totalWeight += wKcal;
    weightedSum += wKcal * R_kcal;
  }
  if (R_min != null) {
    totalWeight += wMin;
    weightedSum += wMin * R_min;
  }
  if (R_$ != null) {
    totalWeight += wDollar;
    weightedSum += wDollar * R_$;
  }
  const weightedEfficiency = totalWeight > 0 ? weightedSum / totalWeight : 0;
  const weightedEfficiency100 = Math.round((weightedEfficiency / 2) * 100);

  const dayCloseScore100 = Math.round(weightedEfficiency100 * complianceFactor);

  const label = getDayCloseLabel(dayCloseScore100);

  return {
    dayCloseScore100,
    label,
    complianceFactor,
    proteinFactor,
    calFactor,
    weightedEfficiency100,
    R_kcal,
    R_min,
    R_$,
    E_kcal,
    E_min,
    E_$,
  };
}

/** 5) Tier label from DayCloseScore100: Below target < 60, On track 60–79, Above target >= 80 */
export function getDayCloseLabel(
  score100: number
): "Below target" | "On track" | "Above target" {
  if (score100 < 60) return "Below target";
  if (score100 <= 79) return "On track";
  return "Above target";
}

/**
 * Unit-test-like assertions for day-close logic.
 */
export function runDayCloseAssertions(): void {
  const targets: DayCloseTargets = {
    caloriesTarget: 2000,
    proteinTarget: 150,
    carbsTarget: 200,
    fatTarget: 65,
    fiberTarget: 28,
  };
  const actuals: DayCloseActuals = {
    caloriesActual: 2000,
    proteinActual: 150,
    carbsActual: 200,
    fatActual: 65,
    fiberActual: 28,
  };
  const input: DayCloseInput = {
    targets,
    actuals,
    prepMinutesTotal: 45,
    dollarsPerMinute: 0.5,
    prepBudgetMinutesPerDay: 60,
  };
  const out = computeDayCloseScore(input);
  if (out.proteinFactor !== 1) throw new Error("proteinFactor should be 1 when actual=target");
  if (out.calFactor !== 1) throw new Error("calFactor should be 1 when actual=target");
  if (out.complianceFactor !== 1) throw new Error("complianceFactor should be 1");
  if (out.dayCloseScore100 < 50 || out.dayCloseScore100 > 100)
    throw new Error("dayCloseScore100 should be in reasonable range when compliant");
  if (getDayCloseLabel(59) !== "Below target") throw new Error("59 => Below target");
  if (getDayCloseLabel(60) !== "On track") throw new Error("60 => On track");
  if (getDayCloseLabel(79) !== "On track") throw new Error("79 => On track");
  if (getDayCloseLabel(80) !== "Above target") throw new Error("80 => Above target");
}

/**
 * Unit-test-like assertions. Call from a test runner or node script to verify behavior.
 * - calories=100, protein=10 => 10 g/100kcal, rating depends on E_target
 * - calories=0 => N/A
 * - very high efficiency => caps at MAX_CAP for scoring
 */
export function runEfficiencyAssertions(): void {
  const E_target = 6;

  const r1 = rateProteinEfficiency({ calories: 100, proteinG: 10, E_target });
  if (r1.proteinPer100kcal !== 10) throw new Error("Expected 10 g/100kcal");
  if (r1.rating !== "Efficient") throw new Error("10 vs E_target 6 => Efficient (1.67x)");

  const r2 = rateProteinEfficiency({ calories: 0, proteinG: 10, E_target });
  if (r2.rating !== "N/A" || r2.proteinPer100kcal !== null) throw new Error("calories=0 => N/A");

  const r3 = rateProteinEfficiency({ calories: 100, proteinG: 30, E_target });
  if (r3.proteinPer100kcal !== 30) throw new Error("Raw should be 30");
  if (r3.cappedForScoring !== MAX_CAP) throw new Error("cappedForScoring should be MAX_CAP");
  if (r3.rating !== "Efficient") throw new Error("≥1.3× => Efficient");
  if (r3.normalized !== 2) throw new Error("normalized should cap at 2");
}
