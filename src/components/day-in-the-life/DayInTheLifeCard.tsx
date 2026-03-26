"use client";

import { useState, useMemo } from "react";
import { useProfileStore, useHydrated } from "@/lib/store";
import { useMealsStore } from "@/lib/meals-store";
import { computeDerivedBaseline } from "@/lib/nutrition";
import { computeDayCloseScore, getPrepBudgetMinutesPerDay } from "@/lib/efficiency";
import { WORKOUT_TYPES, type WorkoutType } from "@/lib/workout-types";
import { MEAL_TYPES } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Plus, Trash2, Utensils } from "lucide-react";
import type { TabId } from "@/components/TabNav";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** periodOffset 0 = window containing today (today, yesterday, 2 days ago). 1 = 3–5 days ago, etc. */
function getRolling3Days(periodOffset: number): { date: string; label: string; isToday: boolean }[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const out: { date: string; label: string; isToday: boolean }[] = [];
  const todayStr = dateKey(today);
  for (let i = 0; i < 3; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - (periodOffset * 3 + (2 - i)));
    const str = dateKey(d);
    out.push({
      date: str,
      label: `${DAY_NAMES[d.getDay()]} ${d.getMonth() + 1}/${d.getDate()}`,
      isToday: str === todayStr,
    });
  }
  return out;
}

type DayInTheLifeCardProps = {
  setActiveTab?: (tab: TabId) => void;
};

export function DayInTheLifeCard({ setActiveTab }: DayInTheLifeCardProps) {
  const hasHydrated = useHydrated();
  const profile = useProfileStore((s) => s.profile);
  const baseline = hasHydrated ? computeDerivedBaseline(profile) : null;
  const meals = useMealsStore((s) => s.meals);
  const getMeal = useMealsStore((s) => s.getMeal);

  const dailyMeals = useProfileStore((s) => s.dailyMeals);
  const dailyWorkouts = useProfileStore((s) => s.dailyWorkouts);
  const addMealToDay = useProfileStore((s) => s.addMealToDay);
  const removeMealFromDay = useProfileStore((s) => s.removeMealFromDay);
  const addWorkoutToDay = useProfileStore((s) => s.addWorkoutToDay);
  const removeWorkoutFromDay = useProfileStore((s) => s.removeWorkoutFromDay);

  const todayKeyStr = useMemo(() => dateKey(new Date()), []);
  const [periodOffset, setPeriodOffset] = useState(0);
  const rolling3 = useMemo(() => getRolling3Days(periodOffset), [periodOffset]);
  const [selectedDateState, setSelectedDateState] = useState(todayKeyStr);
  const selectedDate = rolling3.some((r) => r.date === selectedDateState)
    ? selectedDateState
    : rolling3[0].date;
  const setSelectedDate = (d: string) => setSelectedDateState(d);

  const [mealToAdd, setMealToAdd] = useState("");
  const [mealTypeFilterAdd, setMealTypeFilterAdd] = useState<string>("all");
  const [servingsToAdd, setServingsToAdd] = useState(1);
  const [workoutType, setWorkoutType] = useState<WorkoutType>(WORKOUT_TYPES[0]);
  const [workoutCalories, setWorkoutCalories] = useState("");
  const [workoutMinutes, setWorkoutMinutes] = useState("");

  const mealsForDay = dailyMeals[selectedDate] ?? [];
  const workoutsForDay = dailyWorkouts[selectedDate] ?? [];
  const workoutTotalCal = workoutsForDay.reduce((s, w) => s + (w.calories || 0), 0);
  const dailyBudget = baseline ? baseline.baselineFoodBudget + workoutTotalCal : 0;

  const mealsTotalCal = mealsForDay.reduce((sum, entry) => {
    const meal = getMeal(entry.mealId);
    if (!meal) return sum;
    return sum + meal.macrosPerServing.calories * entry.servings;
  }, 0);
  const remainingCal = dailyBudget - mealsTotalCal;
  const burndownSteps = mealsForDay.reduce<
    { label: string; remaining: number; mealCal: number }[]
  >((acc, entry, i) => {
    const meal = getMeal(entry.mealId);
    const mealCal = meal ? meal.macrosPerServing.calories * entry.servings : 0;
    const prev = acc[i - 1]?.remaining ?? dailyBudget;
    acc.push({
      label: meal ? `${meal.title} × ${entry.servings}` : "Unknown meal",
      remaining: prev - mealCal,
      mealCal,
    });
    return acc;
  }, []);

  const { mealsTotalProtein, mealsTotalFat, mealsTotalCarbs, mealsTotalFiber, prepMinutesTotal } =
    mealsForDay.reduce(
      (acc, entry) => {
        const meal = getMeal(entry.mealId);
        if (!meal) return acc;
        const m = meal.macrosPerServing;
        const s = entry.servings;
        const prepMin = meal.prepTimeMinutes ?? 0;
        return {
          mealsTotalProtein: acc.mealsTotalProtein + m.proteinG * s,
          mealsTotalFat: acc.mealsTotalFat + m.fatG * s,
          mealsTotalCarbs: acc.mealsTotalCarbs + m.carbsG * s,
          mealsTotalFiber: acc.mealsTotalFiber + m.fiberG * s,
          prepMinutesTotal: acc.prepMinutesTotal + prepMin,
        };
      },
      { mealsTotalProtein: 0, mealsTotalFat: 0, mealsTotalCarbs: 0, mealsTotalFiber: 0, prepMinutesTotal: 0 }
    );

  const WORK_MINUTES_PER_YEAR = 52 * 40 * 60;
  const dollarsPerMinute =
    profile.annualSalary != null && profile.annualSalary > 0
      ? profile.annualSalary / WORK_MINUTES_PER_YEAR
      : 0;

  const dayCloseResult =
    baseline && dailyBudget > 0
      ? computeDayCloseScore({
          targets: {
            caloriesTarget: dailyBudget,
            proteinTarget: baseline.baselineMacros.proteinG,
            carbsTarget: baseline.baselineMacros.carbsGAtMaintenance,
            fatTarget: baseline.baselineMacros.fatG,
            fiberTarget: baseline.baselineMacros.fiberG,
          },
          actuals: {
            caloriesActual: mealsTotalCal,
            proteinActual: mealsTotalProtein,
            carbsActual: mealsTotalCarbs,
            fatActual: mealsTotalFat,
            fiberActual: mealsTotalFiber,
          },
          prepMinutesTotal,
          dollarsPerMinute,
          prepBudgetMinutesPerDay: getPrepBudgetMinutesPerDay(profile),
        })
      : null;

  if (!hasHydrated) {
    return (
      <Card className="border-border">
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">Loading…</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* 3-day rolling strip with arrows */}
      <Card className="border-border">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setPeriodOffset((p) => p + 1);
                setSelectedDate(getRolling3Days(periodOffset + 1)[0].date);
              }}
              aria-label="Previous period"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex flex-1 justify-center gap-2">
              {rolling3.map((r) => (
                <Button
                  key={r.date}
                  variant={selectedDate === r.date ? "default" : "outline"}
                  size="sm"
                  className={r.isToday ? "ring-2 ring-primary/50" : ""}
                  onClick={() => setSelectedDate(r.date)}
                >
                  {r.label}
                </Button>
              ))}
            </div>
            <Button
              variant="outline"
              size="icon"
              disabled={periodOffset === 0}
              onClick={() => {
                if (periodOffset > 0) {
                  setPeriodOffset((p) => p - 1);
                  setSelectedDate(getRolling3Days(periodOffset - 1)[0].date);
                }
              }}
              aria-label="Next period"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Daily budget burndown + macro compliance (right under strip) */}
      {baseline && (
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-lg">Daily budget & macros</CardTitle>
            <CardDescription>
              Calorie burndown and macro compliance for the selected day (targets from Profile).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Budget burndown */}
            <div className="space-y-2">
              <p className="text-muted-foreground text-xs font-medium">Calorie budget</p>
              <div className="space-y-1 text-sm">
                <p>
                  <span className="text-muted-foreground">Baseline </span>
                  <span className="font-medium">{baseline.baselineFoodBudget} kcal</span>
                  <span className="text-muted-foreground"> + Workout </span>
                  <span className="font-medium">+{workoutTotalCal} kcal</span>
                  <span className="text-muted-foreground"> = </span>
                  <span className="font-medium">{dailyBudget} kcal</span>
                </p>
              </div>
              {dailyBudget > 0 && (
                <div className="space-y-1">
                  <div className="flex h-8 w-full overflow-hidden rounded-md bg-muted">
                    <div
                      className="flex items-center justify-center bg-primary/80 text-primary-foreground text-xs font-medium transition-[width]"
                      style={{
                        width: `${Math.min(100, (mealsTotalCal / dailyBudget) * 100)}%`,
                        minWidth: mealsTotalCal > 0 ? "2rem" : 0,
                      }}
                    >
                      {mealsTotalCal > 0 && <span className="truncate px-1">{mealsTotalCal} eaten</span>}
                    </div>
                    <div
                      className="flex flex-1 items-center justify-center bg-muted-foreground/20 text-muted-foreground text-xs"
                      style={{ minWidth: remainingCal > 0 ? "2rem" : 0 }}
                    >
                      <span className="truncate px-1">
                        {remainingCal >= 0 ? `${remainingCal} left` : `Over ${-remainingCal}`}
                      </span>
                    </div>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {mealsTotalCal} kcal eaten
                    {remainingCal >= 0 ? ` · ${remainingCal} kcal remaining` : ` · ${-remainingCal} kcal over`}
                  </p>
                </div>
              )}
              {burndownSteps.length > 0 && (
                <div className="space-y-1 pt-2 border-t border-border text-xs">
                  <p className="text-muted-foreground font-medium">By meal</p>
                  <div className="flex justify-between">
                    <span>Start</span>
                    <span>{dailyBudget} kcal</span>
                  </div>
                  {burndownSteps.map((step, i) => (
                    <div key={i} className="flex justify-between">
                      <span className="truncate pr-2">− {step.label}</span>
                      <span className="text-muted-foreground shrink-0">−{step.mealCal} → {step.remaining}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-medium pt-0.5">
                    <span>Remaining</span>
                    <span className={remainingCal < 0 ? "text-destructive" : ""}>{remainingCal} kcal</span>
                  </div>
                </div>
              )}
            </div>

            {/* Macro compliance — donut chart */}
            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-muted-foreground text-xs font-medium">Macro compliance (% of daily goal)</p>
              {(() => {
                const macros = [
                  { key: "protein", actual: mealsTotalProtein, target: baseline.baselineMacros.proteinG, unit: "g", color: "#f59e0b", overColor: "#d97706" },
                  { key: "fat", actual: mealsTotalFat, target: baseline.baselineMacros.fatG, unit: "g", color: "#ec4899", overColor: "#db2777" },
                  { key: "carbs", actual: mealsTotalCarbs, target: baseline.baselineMacros.carbsGAtMaintenance, unit: "g", color: "#38bdf8", overColor: "#0284c7" },
                  { key: "fiber", actual: mealsTotalFiber, target: baseline.baselineMacros.fiberG, unit: "g", color: "#a855f7", overColor: "#9333ea" },
                ].map((m) => ({
                  ...m,
                  pct: m.target > 0 ? Math.min(100, (m.actual / m.target) * 100) : 0,
                  over: m.actual > m.target,
                }));
                const totalG = macros.reduce((sum, m) => sum + m.target, 0);
                const macrosWithAngles = macros.map((m, i) => {
                  const segmentDeg = totalG > 0 ? (360 * m.target) / totalG : 90;
                  const startDeg = macros
                    .slice(0, i)
                    .reduce((s, prev) => s + (totalG > 0 ? (360 * prev.target) / totalG : 90), 0);
                  return { ...m, startDeg, segmentDeg };
                });
                const size = 200;
                const cx = size / 2;
                const cy = size / 2;
                const R = size / 2 - 6;
                const r = R * 0.58;
                const degToRad = (d: number) => (d * Math.PI) / 180;
                const angleToXY = (angleDeg: number, radius: number) => {
                  const rad = degToRad(angleDeg - 90);
                  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
                };
                const segmentPath = (startDeg: number, sweepDeg: number) => {
                  if (sweepDeg <= 0) return "";
                  const endDeg = startDeg + sweepDeg;
                  const o1 = angleToXY(startDeg, R);
                  const o2 = angleToXY(endDeg, R);
                  const i2 = angleToXY(endDeg, r);
                  const i1 = angleToXY(startDeg, r);
                  const large = sweepDeg > 180 ? 1 : 0;
                  return `M ${o1.x} ${o1.y} A ${R} ${R} 0 ${large} 1 ${o2.x} ${o2.y} L ${i2.x} ${i2.y} A ${r} ${r} 0 ${large} 0 ${i1.x} ${i1.y} Z`;
                };
                return (
                  <div className="flex flex-row items-center justify-center gap-6">
                    <div className="relative shrink-0">
                      <svg width={size} height={size} className="overflow-visible">
                        {macrosWithAngles.map((m) => {
                          const sweep = Math.min(m.segmentDeg, (m.pct / 100) * m.segmentDeg);
                          const remaining = m.segmentDeg - sweep;
                          return (
                            <g key={m.key}>
                              {/* achieved: main color (or darker when over goal) */}
                              {sweep > 0 && (
                                <path
                                  d={segmentPath(m.startDeg, sweep)}
                                  fill={m.over ? m.overColor : m.color}
                                  className="transition-[d] duration-300"
                                />
                              )}
                              {/* remaining: darker shade, more see-through */}
                              {remaining > 0 && (
                                <path
                                  d={segmentPath(m.startDeg + sweep, remaining)}
                                  fill={m.overColor}
                                  opacity={0.22}
                                  className="transition-[d] duration-300"
                                />
                              )}
                            </g>
                          );
                        })}
                      </svg>
                      <div
                        className="absolute flex flex-col items-center justify-center gap-0.5 text-center"
                        style={{
                          left: "50%",
                          top: "50%",
                          transform: "translate(-50%, -50%)",
                          width: r * 1.7,
                          maxWidth: "85%",
                        }}
                      >
                        {macros.map((m) => (
                          <span key={m.key} className="text-[11px] leading-snug text-muted-foreground">
                            <span className="capitalize font-medium text-foreground">{m.key}</span> {Math.round(m.actual)}{m.unit}
                          </span>
                        ))}
                      </div>
                    </div>
                    <ul className="flex flex-col gap-2 text-xs">
                      {macros.map((m) => (
                        <li key={m.key} className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: m.over ? m.overColor : m.color }}
                          />
                          <span className="capitalize text-foreground">{m.key}</span>
                          <span className="text-muted-foreground">
                            {Math.round(m.pct)}%{m.over && " (over)"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Meals eaten */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Utensils className="h-5 w-5" />
            Meals
          </CardTitle>
          <CardDescription>Meals you ate this day. Add from saved meals or create a new one in the Meals tab.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {mealsForDay.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data recorded</p>
          ) : (
            <ul className="space-y-2">
              {mealsForDay.map((entry, i) => {
                const meal = getMeal(entry.mealId);
                return (
                  <li
                    key={`${entry.mealId}-${i}`}
                    className="flex items-center justify-between rounded border border-border px-3 py-2 text-sm"
                  >
                    <span>
                      {meal ? meal.title : "Unknown meal"} × {entry.servings} serving{entry.servings !== 1 ? "s" : ""}
                      {meal && (
                        <span className="text-muted-foreground ml-1">
                          ({meal.macrosPerServing.calories * entry.servings} kcal)
                        </span>
                      )}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMealFromDay(selectedDate, i)}
                      aria-label="Remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex flex-wrap items-end gap-2 pt-2">
            <div className="space-y-1">
              <Label className="text-xs">Type</Label>
              <Select value={mealTypeFilterAdd} onValueChange={(v) => { setMealTypeFilterAdd(v); setMealToAdd(""); }}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  {MEAL_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Add saved meal</Label>
              <Select value={mealToAdd} onValueChange={setMealToAdd}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Select meal" />
                </SelectTrigger>
                <SelectContent>
                  {(mealTypeFilterAdd === "all" ? MEAL_TYPES : [mealTypeFilterAdd]).map((type) => {
                    const typeMeals = meals.filter((m) => (m.mealType ?? "snack") === type);
                    return typeMeals.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.title} ({type})
                      </SelectItem>
                    ));
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Servings</Label>
              <Input
                type="number"
                min={0.5}
                step={0.5}
                className="w-20"
                value={servingsToAdd}
                onChange={(e) => setServingsToAdd(Number(e.target.value) || 1)}
              />
            </div>
            <Button
              size="sm"
              disabled={!mealToAdd}
              onClick={() => {
                if (mealToAdd) {
                  addMealToDay(selectedDate, mealToAdd, servingsToAdd);
                  setMealToAdd("");
                  setServingsToAdd(1);
                }
              }}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add
            </Button>
            {setActiveTab && (
              <Button variant="outline" size="sm" onClick={() => setActiveTab("meals")}>
                Add new meal…
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Workouts */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-lg">Workout adjustment</CardTitle>
          <CardDescription>Type, calories burned, and duration. Total workout calories are added to your daily budget.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {workoutsForDay.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data recorded</p>
          ) : (
            <ul className="space-y-2">
              {workoutsForDay.map((w, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded border border-border px-3 py-2 text-sm"
                >
                  <span>
                    {w.type} — {w.calories} kcal, {w.minutes} min
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeWorkoutFromDay(selectedDate, i)}
                    aria-label="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-end gap-2 pt-2">
            <div className="space-y-1">
              <Label className="text-xs">Type</Label>
              <Select value={workoutType} onValueChange={(v) => setWorkoutType(v as WorkoutType)}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {WORKOUT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Calories</Label>
              <Input
                type="number"
                min={0}
                className="w-24"
                placeholder="0"
                value={workoutCalories}
                onChange={(e) => setWorkoutCalories(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Minutes</Label>
              <Input
                type="number"
                min={0}
                className="w-20"
                placeholder="0"
                value={workoutMinutes}
                onChange={(e) => setWorkoutMinutes(e.target.value)}
              />
            </div>
            <Button
              size="sm"
              onClick={() => {
                const cal = Number(workoutCalories) || 0;
                const min = Number(workoutMinutes) || 0;
                addWorkoutToDay(selectedDate, { type: workoutType, calories: cal, minutes: min });
                setWorkoutCalories("");
                setWorkoutMinutes("");
              }}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add workout
            </Button>
          </div>
        </CardContent>
      </Card>

      {!baseline && (
        <Card className="border-border">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              Complete your Profile to see Baseline Food Budget and daily budget.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
