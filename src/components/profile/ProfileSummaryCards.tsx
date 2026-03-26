"use client";

import { useProfileStore, useHydrated } from "@/lib/store";
import { computeDerivedBaseline } from "@/lib/nutrition";
import { getTargetEfficiencyPer100kcal } from "@/lib/efficiency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ProfileSummaryCards() {
  const hasHydrated = useHydrated();
  const profile = useProfileStore((s) => s.profile);
  const baseline = hasHydrated ? computeDerivedBaseline(profile) : null;
  const hasLoseWeight = (profile.goalTypes ?? []).includes("lose weight");

  if (!hasHydrated) {
    return null;
  }

  if (!baseline) {
    return (
      <Card className="border-border">
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">
            Complete profile (age, height, weight, goal, timeline, baseline activity, protein) to see baselines. Inches must be 0–11.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-lg">Run Rate</CardTitle>
          <p className="text-sm italic text-muted-foreground">
            Your body&apos;s ongoing daily cost to operate, before workouts are added.
          </p>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="space-y-1">
            <p>
              <span className="text-muted-foreground">BMR: </span>
              {baseline.bmr} kcal/day
            </p>
            <p>
              <span className="text-muted-foreground">TDEE: </span>
              {baseline.tdee} kcal/day — maintenance from body + baseline activity.
            </p>
          </div>
          <div className="space-y-1 border-t border-border pt-3">
            <p className="text-muted-foreground font-medium">Macro guardrails</p>
            <p>
              <span className="text-muted-foreground">Protein: </span>
              {baseline.baselineMacros.proteinG} g/day
            </p>
            <p>
              <span className="text-muted-foreground">Fat: </span>
              {baseline.baselineMacros.fatG} g/day
            </p>
            <p>
              <span className="text-muted-foreground">Carbs (maintenance): </span>
              {baseline.baselineMacros.carbsGAtMaintenance} g/day
            </p>
            <p>
              <span className="text-muted-foreground">Fiber: </span>
              {baseline.baselineMacros.fiberG} g/day
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-lg">Protein Efficiency Target</CardTitle>
          <p className="text-sm italic text-muted-foreground">
            Meals above this make it easier to hit your protein goal within your budget.
          </p>
        </CardHeader>
        <CardContent className="text-sm">
          <p className="font-medium">
            {baseline.baselineFoodBudget > 0
              ? `${getTargetEfficiencyPer100kcal(profile, baseline.baselineFoodBudget).toFixed(1)} g / 100 kcal`
              : "—"}
          </p>
        </CardContent>
      </Card>

      {hasLoseWeight && (
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-lg">Weight-loss plan → Baseline Food Budget</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>
              <span className="text-muted-foreground">Goal loss: </span>
              {Math.max(0, profile.currentWeightLb - profile.goalWeightLb).toFixed(1)} lb over {profile.timelineMonths} months
            </p>
            <p>
              <span className="text-muted-foreground">Suggested daily deficit: </span>
              {baseline.suggestedDailyCalorieDeficit} kcal (subtracted from TDEE)
            </p>
            <p>
              <span className="text-muted-foreground">Baseline Food Budget: </span>
              <span className="font-medium">{baseline.baselineFoodBudget} kcal/day</span> — TDEE minus deficit. Your daily food target before any workout adjustment.
            </p>
            <p>
              <span className="text-muted-foreground">Projected weekly loss: </span>
              {baseline.projectedWeeklyLossLb.toFixed(2)} lb
            </p>
          </CardContent>
        </Card>
      )}

      <p className="text-muted-foreground text-sm">
        Daily budget = Baseline Food Budget + Workout Adjustment. Set in Day in the Life.
      </p>
    </div>
  );
}
