"use client";

import { useMemo } from "react";
import { useProfileStore, useHydrated } from "@/lib/store";
import { useMealsStore } from "@/lib/meals-store";
import { computeDerivedBaseline } from "@/lib/nutrition";
import {
  computeDayEfficiencyScore,
  getTargetEfficiencyPer100kcal,
  getTargetGPerDollar,
  getTargetGPerPrepMin,
  rateGPerDollar,
  rateGPerPrepMin,
  rateProteinEfficiency,
} from "@/lib/efficiency";
import type { ProteinEfficiencyRating } from "@/lib/efficiency";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DollarRatingIcon,
  PrepMinRatingIcon,
  ProteinEfficiencyIcon,
  RatingColorKey,
} from "./ProteinEfficiencyIcon";
import { Star } from "lucide-react";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Last 7 days (today first, then older). */
function getLast7Days(): { date: string; label: string; dayName: string }[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const out: { date: string; label: string; dayName: string }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const str = dateKey(d);
    out.push({
      date: str,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      dayName: DAY_NAMES[d.getDay()],
    });
  }
  return out;
}

const WORK_MINUTES_PER_YEAR = 52 * 40 * 60;

type DayMetrics = {
  date: string;
  label: string;
  dayName: string;
  totalProtein: number;
  totalCal: number;
  totalPrepMin: number;
  totalPrepCost: number;
  efficiencyGPer100Kcal: number | null;
  proteinPerPrepMin: number | null;
  proteinPerDollar: number | null;
  rating: ProteinEfficiencyRating;
  ratingPerPrepMin: ProteinEfficiencyRating;
  ratingPerDollar: ProteinEfficiencyRating;
  /** Efficiency score 0–100: 50% cal consumed/budget + 50% protein consumed/target (same day as Day in the Life). */
  efficiencyScore: number;
  /** 80%×(g/kcal ratio)+10%×(g/min ratio)+10%×(g/$ ratio), as 0–100. */
  macroEfficiencyScore: number;
  /** 80%×Target Macro Adherence + 20%×Macro Efficiency Score. */
  dailyEfficiencyScore: number;
  meals: {
    title: string;
    protein: number;
    cal: number;
    prepMin: number;
    prepCost: number;
    efficiencyGPer100Kcal: number | null;
    proteinPerPrepMin: number | null;
    proteinPerDollar: number | null;
    rating: ProteinEfficiencyRating;
    ratingPerPrepMin: ProteinEfficiencyRating;
    ratingPerDollar: ProteinEfficiencyRating;
  }[];
};

function useWeeklyProteinMetrics(): {
  days: DayMetrics[];
  costPerMin: number;
  weeklyAvgEfficiency: number | null;
  E_target: number;
  targetGPerPrepMin: number | null;
  targetGPerDollar: number | null;
} {
  const profile = useProfileStore((s) => s.profile);
  const dailyMeals = useProfileStore((s) => s.dailyMeals);
  const dailyWorkouts = useProfileStore((s) => s.dailyWorkouts);
  const getMeal = useMealsStore((s) => s.getMeal);

  const costPerMin =
    profile.annualSalary != null && profile.annualSalary > 0
      ? profile.annualSalary / WORK_MINUTES_PER_YEAR
      : 0;

  const baseline = useMemo(() => computeDerivedBaseline(profile), [profile]);
  const E_target =
    baseline && baseline.baselineFoodBudget > 0
      ? getTargetEfficiencyPer100kcal(profile, baseline.baselineFoodBudget)
      : 0;

  const targetGPerPrepMin = useMemo(() => getTargetGPerPrepMin(profile), [profile]);
  const targetGPerDollar = useMemo(
    () => getTargetGPerDollar(profile, costPerMin),
    [profile, costPerMin]
  );

  return useMemo(() => {
    const week = getLast7Days();
    const days: DayMetrics[] = week.map(({ date, label, dayName }) => {
      const entries = dailyMeals[date] ?? [];
      const meals: DayMetrics["meals"] = entries.map((entry) => {
        const meal = getMeal(entry.mealId);
        if (!meal) {
          return {
            title: "Unknown meal",
            protein: 0,
            cal: 0,
            prepMin: 0,
            prepCost: 0,
            efficiencyGPer100Kcal: null,
            proteinPerPrepMin: null,
            proteinPerDollar: null,
            rating: "N/A" as ProteinEfficiencyRating,
            ratingPerPrepMin: "N/A" as ProteinEfficiencyRating,
            ratingPerDollar: "N/A" as ProteinEfficiencyRating,
          };
        }
        const protein = meal.macrosPerServing.proteinG * entry.servings;
        const cal = meal.macrosPerServing.calories * entry.servings;
        const prepMin = meal.prepTimeMinutes ?? 0;
        const prepCost = prepMin * costPerMin;
        const eff = rateProteinEfficiency({ calories: cal, proteinG: protein, E_target });
        const gPerMinR = rateGPerPrepMin({
          proteinG: protein,
          prepMinutes: prepMin,
          targetGPerPrepMin,
        });
        const gPerDollarR = rateGPerDollar({
          proteinG: protein,
          prepMinutes: prepMin,
          dollarsPerMinute: costPerMin,
          targetGPerDollar,
        });
        return {
          title: meal.title,
          protein,
          cal,
          prepMin,
          prepCost,
          efficiencyGPer100Kcal: cal > 0 ? (protein / cal) * 100 : null,
          proteinPerPrepMin: gPerMinR.value,
          proteinPerDollar: gPerDollarR.value,
          rating: eff.rating,
          ratingPerPrepMin: gPerMinR.rating,
          ratingPerDollar: gPerDollarR.rating,
        };
      });

      const totalProtein = meals.reduce((s, m) => s + m.protein, 0);
      const totalCal = meals.reduce((s, m) => s + m.cal, 0);
      const totalPrepMin = meals.reduce((s, m) => s + m.prepMin, 0);
      const totalPrepCost = meals.reduce((s, m) => s + m.prepCost, 0);
      const dayEff = rateProteinEfficiency({
        calories: totalCal,
        proteinG: totalProtein,
        E_target,
      });
      const dayGPerMinR = rateGPerPrepMin({
        proteinG: totalProtein,
        prepMinutes: totalPrepMin,
        targetGPerPrepMin,
      });
      const dayGPerDollarR = rateGPerDollar({
        proteinG: totalProtein,
        prepMinutes: totalPrepMin,
        dollarsPerMinute: costPerMin,
        targetGPerDollar,
      });

      const workoutsForDate = dailyWorkouts[date] ?? [];
      const workoutCalForDate = workoutsForDate.reduce((s, w) => s + (w.calories || 0), 0);
      const caloriesBudget = baseline ? baseline.baselineFoodBudget + workoutCalForDate : 0;
      const proteinTarget = baseline?.baselineMacros.proteinG ?? 0;

      const efficiencyScore = computeDayEfficiencyScore({
        caloriesConsumed: totalCal,
        caloriesBudget,
        proteinConsumed: totalProtein,
        proteinTarget,
      });

      const rKcal =
        E_target > 0 && totalCal > 0
          ? (totalProtein / totalCal) * 100 / E_target
          : 0;
      const rMin =
        targetGPerPrepMin != null && dayGPerMinR.value != null && targetGPerPrepMin > 0
          ? dayGPerMinR.value / targetGPerPrepMin
          : 0;
      const rDollar =
        targetGPerDollar != null && dayGPerDollarR.value != null && targetGPerDollar > 0
          ? dayGPerDollarR.value / targetGPerDollar
          : 0;
      const macroEfficiencyScore = Math.round(
        (0.8 * rKcal + 0.1 * rMin + 0.1 * rDollar) * 100
      );
      const dailyEfficiencyScore = Math.round(
        0.8 * efficiencyScore + 0.2 * macroEfficiencyScore
      );

      return {
        date,
        label,
        dayName,
        totalProtein,
        totalCal,
        totalPrepMin,
        totalPrepCost,
        efficiencyGPer100Kcal: totalCal > 0 ? (totalProtein / totalCal) * 100 : null,
        proteinPerPrepMin: dayGPerMinR.value,
        proteinPerDollar: dayGPerDollarR.value,
        rating: dayEff.rating,
        ratingPerPrepMin: dayGPerMinR.rating,
        ratingPerDollar: dayGPerDollarR.rating,
        efficiencyScore,
        macroEfficiencyScore,
        dailyEfficiencyScore,
        meals,
      };
    });

    const totalProteinAll = days.reduce((s, d) => s + d.totalProtein, 0);
    const totalCalAll = days.reduce((s, d) => s + d.totalCal, 0);
    const weeklyAvgEfficiency =
      totalCalAll > 0 ? (totalProteinAll / totalCalAll) * 100 : null;

    return {
      days,
      costPerMin,
      weeklyAvgEfficiency,
      E_target,
      targetGPerPrepMin,
      targetGPerDollar,
    };
  }, [dailyMeals, dailyWorkouts, getMeal, profile, baseline, costPerMin, E_target, targetGPerPrepMin, targetGPerDollar]);
}

const CHART_WIDTH = 220;
const CHART_HEIGHT = 78;
const PAD = { left: 28, right: 8, top: 10, bottom: 24 };

const BIG_CHART_WIDTH = 640;
const BIG_CHART_HEIGHT = 140;
const BIG_PAD = { left: 40, right: 16, top: 14, bottom: 32 };

const DAY_ABBREV: Record<string, string> = {
  Sun: "Su", Mon: "M", Tue: "Tu", Wed: "W", Thu: "Th", Fri: "F", Sat: "Sa",
};

function MiniTrendChart({
  values,
  label,
  xLabels,
}: {
  values: (number | null)[];
  label?: string;
  xLabels?: string[];
}) {
  const valid = values.filter((v): v is number => v != null && Number.isFinite(v));
  const min = valid.length ? Math.min(...valid) : 0;
  const max = valid.length ? Math.max(...valid) : 1;
  const range = max - min || 1;
  const plotW = CHART_WIDTH - PAD.left - PAD.right;
  const plotH = CHART_HEIGHT - PAD.top - PAD.bottom;
  const n = values.length;

  const points = values
    .map((v, i) => {
      if (v == null || !Number.isFinite(v)) return null;
      const x = PAD.left + (n <= 1 ? 0 : (i / (n - 1)) * plotW);
      const y = PAD.top + plotH - ((v - min) / range) * plotH;
      return `${x},${y}`;
    })
    .filter((p): p is string => p != null);

  const yTicks = 4;
  const xTicks = Math.max(1, n);
  const hasData = points.length >= 1;

  if (!hasData) {
    return (
      <div className="space-y-1">
        {label && <p className="text-muted-foreground text-xs font-medium">{label}</p>}
        <svg width={CHART_WIDTH} height={CHART_HEIGHT} className="overflow-visible">
          <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} className="fill-transparent stroke-border stroke-[0.5]" strokeDasharray="2 2" />
          <text x={CHART_WIDTH / 2} y={CHART_HEIGHT / 2} textAnchor="middle" className="fill-muted-foreground text-[10px]">
            No data
          </text>
        </svg>
      </div>
    );
  }

  // Build polyline: if only one point, duplicate it so the line is visible
  const linePoints = points.length >= 2 ? points : [points[0], points[0]];

  return (
    <div className="space-y-1">
      {label && <p className="text-muted-foreground text-xs font-medium">{label}</p>}
      <svg width={CHART_WIDTH} height={CHART_HEIGHT} className="overflow-visible text-foreground">
        {/* Y grid (horizontal faint lines) */}
        {Array.from({ length: yTicks + 1 }).map((_, i) => {
          const y = PAD.top + (i / yTicks) * plotH;
          return (
            <line
              key={`y-${i}`}
              x1={PAD.left}
              y1={y}
              x2={PAD.left + plotW}
              y2={y}
              className="stroke-muted-foreground/40 stroke-[0.5]"
            />
          );
        })}
        {/* X grid (vertical faint lines) */}
        {Array.from({ length: xTicks + 1 }).map((_, i) => {
          const x = PAD.left + (i / xTicks) * plotW;
          return (
            <line
              key={`x-${i}`}
              x1={x}
              y1={PAD.top}
              x2={x}
              y2={PAD.top + plotH}
              className="stroke-muted-foreground/40 stroke-[0.5]"
            />
          );
        })}
        {/* Y axis line */}
        <line
          x1={PAD.left}
          y1={PAD.top}
          x2={PAD.left}
          y2={PAD.top + plotH}
          className="stroke-muted-foreground/60 stroke-[1]"
        />
        {/* Y axis labels: max (top), min (bottom) */}
        <text
          x={PAD.left - 6}
          y={PAD.top + 10}
          textAnchor="end"
          className="fill-muted-foreground text-[10px]"
        >
          {max >= 100 || max <= -100 ? max.toFixed(0) : max.toFixed(1)}
        </text>
        <text
          x={PAD.left - 6}
          y={PAD.top + plotH - 2}
          textAnchor="end"
          className="fill-muted-foreground text-[10px]"
        >
          {min >= 100 || min <= -100 ? min.toFixed(0) : min.toFixed(1)}
        </text>
        {/* X axis line */}
        <line
          x1={PAD.left}
          y1={PAD.top + plotH}
          x2={PAD.left + plotW}
          y2={PAD.top + plotH}
          className="stroke-muted-foreground/60 stroke-[1]"
        />
        {/* X axis labels (abbreviated day names) */}
        {xLabels?.map((text, i) => {
          const x = PAD.left + (n <= 1 ? 0 : (i / (n - 1)) * plotW);
          const y = PAD.top + plotH + 12;
          return (
            <text
              key={i}
              x={x}
              y={y}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {text}
            </text>
          );
        })}
        {/* Trend line - primary color so it's clearly visible */}
        <polyline
          fill="none"
          className="stroke-primary stroke-[2]"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={linePoints.join(" ")}
        />
      </svg>
    </div>
  );
}

function BigTrendChart({
  values,
  label,
  xLabels,
}: {
  values: (number | null)[];
  label?: string;
  xLabels?: string[];
}) {
  const valid = values.filter((v): v is number => v != null && Number.isFinite(v));
  const min = valid.length ? Math.min(...valid) : 0;
  const max = valid.length ? Math.max(...valid) : 1;
  const range = max - min || 1;
  const plotW = BIG_CHART_WIDTH - BIG_PAD.left - BIG_PAD.right;
  const plotH = BIG_CHART_HEIGHT - BIG_PAD.top - BIG_PAD.bottom;
  const n = values.length;

  const points = values
    .map((v, i) => {
      if (v == null || !Number.isFinite(v)) return null;
      const x = BIG_PAD.left + (n <= 1 ? 0 : (i / (n - 1)) * plotW);
      const y = BIG_PAD.top + plotH - ((v - min) / range) * plotH;
      return `${x},${y}`;
    })
    .filter((p): p is string => p != null);

  const yTicks = 4;
  const xTicks = Math.max(1, n);
  const hasData = points.length >= 1;

  if (!hasData) {
    return (
      <div className="space-y-1">
        {label && <p className="text-muted-foreground text-sm font-medium">{label}</p>}
        <svg width={BIG_CHART_WIDTH} height={BIG_CHART_HEIGHT} className="overflow-visible max-w-full">
          <rect x={BIG_PAD.left} y={BIG_PAD.top} width={plotW} height={plotH} className="fill-transparent stroke-border stroke-[0.5]" strokeDasharray="2 2" />
          <text x={BIG_CHART_WIDTH / 2} y={BIG_CHART_HEIGHT / 2} textAnchor="middle" className="fill-muted-foreground text-sm">
            No data
          </text>
        </svg>
      </div>
    );
  }

  const linePoints = points.length >= 2 ? points : [points[0], points[0]];

  return (
    <div className="space-y-1">
      {label && <p className="text-muted-foreground text-sm font-medium">{label}</p>}
      <svg width={BIG_CHART_WIDTH} height={BIG_CHART_HEIGHT} className="overflow-visible max-w-full text-foreground">
        {Array.from({ length: yTicks + 1 }).map((_, i) => {
          const y = BIG_PAD.top + (i / yTicks) * plotH;
          return (
            <line key={`y-${i}`} x1={BIG_PAD.left} y1={y} x2={BIG_PAD.left + plotW} y2={y} className="stroke-muted-foreground/40 stroke-[0.5]" />
          );
        })}
        {Array.from({ length: xTicks + 1 }).map((_, i) => {
          const x = BIG_PAD.left + (i / xTicks) * plotW;
          return (
            <line key={`x-${i}`} x1={x} y1={BIG_PAD.top} x2={x} y2={BIG_PAD.top + plotH} className="stroke-muted-foreground/40 stroke-[0.5]" />
          );
        })}
        <line x1={BIG_PAD.left} y1={BIG_PAD.top} x2={BIG_PAD.left} y2={BIG_PAD.top + plotH} className="stroke-muted-foreground/60 stroke-[1]" />
        <text x={BIG_PAD.left - 8} y={BIG_PAD.top + 14} textAnchor="end" className="fill-muted-foreground text-xs">
          {max >= 100 || max <= -100 ? max.toFixed(0) : max.toFixed(1)}
        </text>
        <text x={BIG_PAD.left - 8} y={BIG_PAD.top + plotH - 2} textAnchor="end" className="fill-muted-foreground text-xs">
          {min >= 100 || min <= -100 ? min.toFixed(0) : min.toFixed(1)}
        </text>
        <line x1={BIG_PAD.left} y1={BIG_PAD.top + plotH} x2={BIG_PAD.left + plotW} y2={BIG_PAD.top + plotH} className="stroke-muted-foreground/60 stroke-[1]" />
        {xLabels?.map((text, i) => {
          const x = BIG_PAD.left + (n <= 1 ? 0 : (i / (n - 1)) * plotW);
          const y = BIG_PAD.top + plotH + 14;
          return (
            <text key={i} x={x} y={y} textAnchor="middle" className="fill-muted-foreground text-xs">
              {text}
            </text>
          );
        })}
        <polyline fill="none" className="stroke-primary stroke-[2]" strokeLinecap="round" strokeLinejoin="round" points={linePoints.join(" ")} />
      </svg>
    </div>
  );
}

export function WeeklyOpsReview() {
  const hasHydrated = useHydrated();
  const {
    days,
    costPerMin,
    weeklyAvgEfficiency,
    E_target,
    targetGPerPrepMin,
    targetGPerDollar,
  } = useWeeklyProteinMetrics();

  if (!hasHydrated) {
    return (
      <Card className="border-border">
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">Loading…</p>
        </CardContent>
      </Card>
    );
  }

  // Chart order: oldest day (left) → today (right), so reverse the 7-day arrays
  const dailyEfficiencyScoreValues = [...days].reverse().map((d) => d.dailyEfficiencyScore);
  const efficiencyValues = [...days].reverse().map((d) => d.efficiencyGPer100Kcal);
  const perPrepMinValues = [...days].reverse().map((d) => d.proteinPerPrepMin);
  const perDollarValues = [...days].reverse().map((d) => d.proteinPerDollar);
  const dayAbbrevs = [...days].reverse().map((d) => DAY_ABBREV[d.dayName] ?? d.dayName.slice(0, 2));

  const hasTarget = E_target > 0 && Number.isFinite(E_target);
  const hasWeeklyAvg = weeklyAvgEfficiency != null && Number.isFinite(weeklyAvgEfficiency);
  const barMax = hasTarget || hasWeeklyAvg
    ? Math.max(E_target * 1.5, hasWeeklyAvg ? weeklyAvgEfficiency * 1.2 : 0, 8)
    : 10;
  const targetPct = hasTarget ? (E_target / barMax) * 100 : 0;
  const avgPct = hasWeeklyAvg ? (weeklyAvgEfficiency / barMax) * 100 : 0;
  const variancePct =
    hasTarget && hasWeeklyAvg
      ? ((weeklyAvgEfficiency - E_target) / E_target) * 100
      : null;

  return (
    <div className="space-y-6">
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-lg">Metric #1: Protein Efficiency</CardTitle>
          <CardDescription>
            Grams of protein per 100 kcal. Time and cost use prep time and your salary-based cost per minute. Your target: {E_target > 0 ? `${E_target.toFixed(1)} g / 100 kcal` : "—"} (from Profile).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Variance from target visual */}
          <div className="rounded-md border border-border bg-muted/20 px-3 py-2.5">
            <p className="text-muted-foreground text-xs font-medium mb-2">Weekly average vs target</p>
            {!hasTarget && !hasWeeklyAvg ? (
              <p className="text-muted-foreground text-sm">No target or data yet.</p>
            ) : (
              <>
                <div className="relative h-6 w-full">
                  <div className="absolute inset-0 rounded border border-border bg-muted" />
                  {hasWeeklyAvg && (
                    <div
                      className="absolute inset-y-0 left-0 rounded-l border-r border-border/50 bg-gray-300/50 dark:bg-gray-400/40"
                      style={{ width: `${Math.min(100, avgPct)}%` }}
                    />
                  )}
                  {hasTarget && (
                    <div
                      className="absolute top-0 h-full w-0.5 rounded-full bg-foreground/50"
                      style={{ left: `${Math.min(100, targetPct)}%` }}
                      title={`Target: ${E_target.toFixed(1)}`}
                    />
                  )}
                  {hasWeeklyAvg && (
                    <div
                      className="absolute top-1/2 -translate-y-1/2 drop-shadow-sm"
                      style={{ left: `${Math.min(100, avgPct)}%`, marginLeft: -10 }}
                      title={`Weekly avg: ${weeklyAvgEfficiency.toFixed(1)}`}
                    >
                      <Star
                        size={20}
                        strokeWidth={1.5}
                        className="[&_path]:fill-emerald-500 [&_path]:stroke-emerald-700 dark:[&_path]:fill-emerald-400 dark:[&_path]:stroke-emerald-600"
                      />
                    </div>
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                  {hasTarget && (
                    <span>
                      Target: <span className="font-bold text-emerald-500 dark:text-emerald-400">{E_target.toFixed(1)} g / 100 kcal</span>
                    </span>
                  )}
                  {hasWeeklyAvg && <span>Weekly avg: {weeklyAvgEfficiency.toFixed(1)}</span>}
                  {variancePct != null && (
                    <span
                      className={
                        variancePct >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }
                    >
                      {variancePct >= 0 ? "+" : ""}
                      {variancePct.toFixed(0)}% vs target
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Big graph */}
          <div className="space-y-1">
            <BigTrendChart values={dailyEfficiencyScoreValues} label="Daily Efficiency Score" xLabels={dayAbbrevs} />
          </div>

          {/* One row: 3 targets (smaller text) */}
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-3 text-xs text-muted-foreground">
            <div>
              <span>Protein efficiency (weekly avg): </span>
              <span className="text-foreground">
                {weeklyAvgEfficiency != null ? `${weeklyAvgEfficiency.toFixed(1)} g/100 kcal` : "—"}
              </span>
            </div>
            <div>
              <span>Target: </span>
              <span className="text-foreground">
                {targetGPerPrepMin != null ? `${targetGPerPrepMin.toFixed(1)} g/prep min` : "—"}
              </span>
            </div>
            <div>
              <span>Target: </span>
              <span className="text-foreground">
                {targetGPerDollar != null ? `${targetGPerDollar.toFixed(1)} g/$` : "—"}
              </span>
            </div>
          </div>

          {/* 3 baby graphs: each directly below its target column */}
          <div className="grid gap-4 sm:grid-cols-3">
            <MiniTrendChart values={efficiencyValues} xLabels={dayAbbrevs} />
            <MiniTrendChart values={perPrepMinValues} xLabels={dayAbbrevs} />
            <MiniTrendChart values={perDollarValues} xLabels={dayAbbrevs} />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-lg">Per day</CardTitle>
          <CardDescription>One data point per day for each metric.</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Color key above the per-day table (applies to ⚡ time $ columns) */}
          <div className="rounded-md border border-border bg-muted/30 px-3 py-2 mb-4">
            <p className="text-muted-foreground text-xs font-medium mb-1.5">Color key (⚡ g/100 kcal · time g/prep min · $ g/$)</p>
            <RatingColorKey />
            <p className="text-muted-foreground text-xs mt-1.5 italic">Higher isn&apos;t always better. Consistency matters more.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm table-fixed">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-4 font-medium">Day</th>
                  <th className="text-right py-2 px-2 font-medium font-bold bg-primary/15 border-x border-primary/30">Daily Efficiency Score</th>
                  <th className="text-right py-2 px-2 font-medium">Target Macro Adherence</th>
                  <th className="text-right py-2 px-2 font-medium">Macro Efficiency Score</th>
                  <th className="text-right py-2 px-2 font-medium">g / 100 kcal</th>
                  <th className="text-right py-2 px-2 font-medium">g / prep min</th>
                  <th className="text-right py-2 px-2 font-medium">g / $</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date} className="border-b border-border/60">
                    <td className="py-2 pr-4">
                      <span className="text-muted-foreground">{d.dayName}</span> {d.label}
                    </td>
                    <td className="text-right py-2 px-2 tabular-nums font-bold bg-primary/10 border-x border-primary/20 text-primary">
                      {d.dailyEfficiencyScore}%
                    </td>
                    <td className="text-right py-2 px-2 w-20 tabular-nums">
                      {d.efficiencyScore}%
                    </td>
                    <td className="text-right py-2 px-2 tabular-nums">
                      {d.macroEfficiencyScore}%
                    </td>
                    <td className="text-right py-2 px-2">
                      <span className="inline-flex items-center justify-end gap-1.5">
                        <ProteinEfficiencyIcon rating={d.rating} size={16} />
                        {d.efficiencyGPer100Kcal != null ? (
                          <>{d.efficiencyGPer100Kcal.toFixed(1)}</>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </span>
                    </td>
                    <td className="text-right py-2 px-2">
                      <span className="inline-flex items-center justify-end gap-1.5">
                        <PrepMinRatingIcon rating={d.ratingPerPrepMin} size={16} />
                        {d.proteinPerPrepMin != null ? (
                          <>{d.proteinPerPrepMin.toFixed(1)}</>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </span>
                    </td>
                    <td className="text-right py-2 px-2">
                      <span className="inline-flex items-center justify-end gap-1.5">
                        <DollarRatingIcon rating={d.ratingPerDollar} size={16} />
                        {d.proteinPerDollar != null ? (
                          <>{d.proteinPerDollar.toFixed(1)}</>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-lg">Per meal (by day)</CardTitle>
          <CardDescription>Protein efficiency and time/cost metrics for each logged meal.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {days.map((d) => (
            <div key={d.date}>
              <p className="text-sm font-medium text-muted-foreground mb-2">
                {d.dayName} {d.label}
              </p>
              {d.meals.length === 0 ? (
                <p className="text-sm text-muted-foreground pl-2">No meals logged.</p>
              ) : (
                <ul className="space-y-2">
                  {d.meals.map((m, i) => (
                    <li key={i} className="flex items-center justify-between gap-4 text-sm pl-2">
                      <div className="min-w-0">
                        <span className="font-medium truncate">{m.title}</span>
                      </div>
                      <div className="shrink-0 flex items-center justify-end gap-3 text-right tabular-nums text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <ProteinEfficiencyIcon rating={m.rating} size={12} />
                          {m.efficiencyGPer100Kcal != null ? (
                            <>{m.efficiencyGPer100Kcal.toFixed(1)} g/100 kcal</>
                          ) : (
                            "—"
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <PrepMinRatingIcon rating={m.ratingPerPrepMin} size={12} />
                          {m.prepMin > 0 && m.proteinPerPrepMin != null ? (
                            <>{m.proteinPerPrepMin.toFixed(1)} g/min</>
                          ) : (
                            "—"
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <DollarRatingIcon rating={m.ratingPerDollar} size={12} />
                          {costPerMin > 0 && m.prepCost > 0 && m.proteinPerDollar != null ? (
                            <>{m.proteinPerDollar.toFixed(1)} g/$</>
                          ) : (
                            "—"
                          )}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
