"use client";

import type { Profile } from "@/lib/types";
import { GOAL_TYPES } from "@/lib/types";
import { useBioLedger } from "@/contexts/bioledger-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ProfileForm() {
  const { profile, setProfile, dataLoading, canWrite, showProfileNamePrompt } = useBioLedger();
  const readOnly = !canWrite;

  if (dataLoading) {
    return (
      <Card className="border-border">
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">Loading profile…</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle>Foundational profile</CardTitle>
        <CardDescription>
          Long-term assumptions used by the Day in the Life and Meals tabs. No daily training or food logging here—only permanent variables.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <fieldset disabled={readOnly} className="min-w-0 space-y-6 border-0 p-0 disabled:opacity-70">
        {showProfileNamePrompt && (
          <div className="space-y-2">
            <Label htmlFor="displayName">Profile name</Label>
            <Input
              id="displayName"
              type="text"
              autoComplete="nickname"
              disabled={readOnly}
              placeholder="Shown in the top bar"
              value={profile.displayName ?? ""}
              onChange={(e) => setProfile({ displayName: e.target.value || undefined })}
            />
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="sex" title="Biological sex used in the Mifflin–St Jeor BMR equation.">Sex</Label>
            <Select
              value={profile.sex}
              onValueChange={(v: "male" | "female") => setProfile({ sex: v })}
              disabled={readOnly}
            >
              <SelectTrigger id="sex">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="age" title="Age in years; used in BMR and affects calorie needs.">Age</Label>
            <Input
              id="age"
              type="number"
              min={1}
              max={120}
              inputMode="numeric"
              disabled={readOnly}
              value={profile.age === 0 ? "" : profile.age}
              onChange={(e) => {
                const v = e.target.value;
                setProfile({ age: v === "" ? 0 : Number(v) });
              }}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label title="Total height in feet and inches; used for BMR and BMI-related math.">Height</Label>
          <div className="flex gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor="heightFt" className="text-muted-foreground text-xs">ft</Label>
              <Input
                id="heightFt"
                type="number"
                min={0}
                inputMode="numeric"
                value={profile.heightFt === 0 ? "" : profile.heightFt}
                onChange={(e) => {
                  const v = e.target.value;
                  setProfile({ heightFt: v === "" ? 0 : Number(v) });
                }}
              />
            </div>
            <div className="flex-1 space-y-1">
              <Label htmlFor="heightIn" className="text-muted-foreground text-xs">in (0–11)</Label>
              <Input
                id="heightIn"
                type="number"
                min={0}
                max={11}
                inputMode="numeric"
                value={profile.heightIn}
                onChange={(e) => {
                  const v = e.target.value;
                  const n = v === "" ? 0 : Math.min(11, Math.max(0, Number(v)));
                  setProfile({ heightIn: n });
                }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label title="How much time you have available each day for meal prep. Used for planning and time-based metrics.">
            Daily time available for meal prep
          </Label>
          <div className="flex gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor="mealPrepHours" className="text-muted-foreground text-xs">hours</Label>
              <Input
                id="mealPrepHours"
                type="number"
                min={0}
                max={24}
                inputMode="numeric"
                placeholder="0"
                value={
                  profile.dailyMealPrepMinutes === undefined
                    ? ""
                    : Math.floor(profile.dailyMealPrepMinutes / 60)
                }
                onChange={(e) => {
                  const hours = e.target.value === "" ? 0 : Math.min(24, Math.max(0, Number(e.target.value)));
                  const total = profile.dailyMealPrepMinutes ?? 0;
                  const currentMins = total % 60;
                  const newTotal = hours * 60 + currentMins;
                  setProfile({
                    dailyMealPrepMinutes: newTotal === 0 ? undefined : newTotal,
                  });
                }}
              />
            </div>
            <div className="flex-1 space-y-1">
              <Label htmlFor="mealPrepMinutes" className="text-muted-foreground text-xs">minutes</Label>
              <Input
                id="mealPrepMinutes"
                type="number"
                min={0}
                max={59}
                inputMode="numeric"
                placeholder="0"
                value={
                  profile.dailyMealPrepMinutes === undefined
                    ? ""
                    : profile.dailyMealPrepMinutes % 60
                }
                onChange={(e) => {
                  const minutes = e.target.value === "" ? 0 : Math.min(59, Math.max(0, Number(e.target.value)));
                  const total = profile.dailyMealPrepMinutes ?? 0;
                  const hours = Math.floor(total / 60);
                  const newTotal = hours * 60 + minutes;
                  setProfile({
                    dailyMealPrepMinutes: newTotal === 0 ? undefined : newTotal,
                  });
                }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="annualSalary">Annual salary</Label>
          <Input
            id="annualSalary"
            type="text"
            inputMode="numeric"
            placeholder="$0"
            value={
              profile.annualSalary === undefined || profile.annualSalary === 0
                ? ""
                : profile.annualSalary.toLocaleString("en-US", {
                    style: "currency",
                    currency: "USD",
                    maximumFractionDigits: 0,
                    minimumFractionDigits: 0,
                  })
            }
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "");
              const num = digits === "" ? undefined : Math.max(0, parseInt(digits, 10));
              setProfile({ annualSalary: num });
            }}
          />
        </div>

        <div className="space-y-2">
          <Label className="text-muted-foreground">Cost of your time (per minute)</Label>
          <p className="text-sm">
            {profile.annualSalary != null && profile.annualSalary > 0 ? (
              <>
                <span className="font-medium">
                  ${(profile.annualSalary / (52 * 40 * 60)).toFixed(2)}
                </span>
                <span className="text-muted-foreground"> / min</span>
                <span className="text-muted-foreground text-xs ml-1">(based on 40 h/week × 52 weeks)</span>
              </>
            ) : (
              <span className="text-muted-foreground">— Enter annual salary above.</span>
            )}
          </p>
        </div>

        <div className="space-y-2">
          <Label className="text-muted-foreground">Goal type</Label>
          <div className="flex flex-wrap gap-4">
            {GOAL_TYPES.map((goal) => {
              const selected = (profile.goalTypes ?? []).includes(goal);
              return (
                <label key={goal} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => {
                      const current = profile.goalTypes ?? [];
                      const next = selected
                        ? current.filter((g) => g !== goal)
                        : [...current, goal];
                      const updates: Partial<Profile> = { goalTypes: next };
                      if (goal === "body recomposition" && next.includes("body recomposition")) {
                        updates.proteinPreference = "high";
                      }
                      setProfile(updates);
                    }}
                    className="rounded border-input"
                  />
                  <span className="text-sm capitalize">{goal}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="goalStartDate">Goal start date</Label>
          <Input
            id="goalStartDate"
            type="date"
            value={profile.goalStartDate ?? ""}
            onChange={(e) => setProfile({ goalStartDate: e.target.value || undefined })}
          />
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="currentWeightLb" title="Your current body weight in pounds; used for BMR and deficit math.">Current weight (lb)</Label>
            <Input
              id="currentWeightLb"
              type="number"
              min={1}
              step={0.1}
              inputMode="decimal"
              value={profile.currentWeightLb === 0 ? "" : profile.currentWeightLb}
              onChange={(e) => {
                const v = e.target.value;
                setProfile({ currentWeightLb: v === "" ? 0 : Number(v) });
              }}
            />
          </div>
          {(profile.goalTypes ?? []).includes("lose weight") && (
            <div className="space-y-2">
              <Label htmlFor="goalWeightLb" title="Target weight for the end of your timeline; drives suggested deficit.">Goal weight (lb)</Label>
              <Input
                id="goalWeightLb"
                type="number"
                min={0}
                step={0.1}
                inputMode="decimal"
                value={profile.goalWeightLb === 0 ? "" : profile.goalWeightLb}
                onChange={(e) => {
                  const v = e.target.value;
                  setProfile({ goalWeightLb: v === "" ? 0 : Number(v) });
                }}
              />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="timelineMonths" title="Number of months over which you want to reach your goal weight; affects suggested daily deficit.">Timeline (months)</Label>
          <Input
            id="timelineMonths"
            type="number"
            min={1}
            inputMode="numeric"
            value={profile.timelineMonths === 0 ? "" : profile.timelineMonths}
            onChange={(e) => {
              const v = e.target.value;
              setProfile({ timelineMonths: v === "" ? 4 : Number(v) });
            }}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="baselineActivity" title="How active your typical day is without counting workouts. Workouts are logged separately.">
            Baseline Activity (non-exercise)
          </Label>
          <p className="text-muted-foreground text-xs">
            Pick how active your typical day is WITHOUT counting workouts. Workouts will be logged separately and added to your daily budget.
          </p>
          <Select
            value={profile.lifestyle ?? "moderate"}
            onValueChange={(v: Profile["lifestyle"]) => setProfile({ lifestyle: v })}
            disabled={readOnly}
          >
            <SelectTrigger id="baselineActivity">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sedentary" title="Mostly sitting, minimal walking.">
                Sedentary — mostly sitting, minimal walking
              </SelectItem>
              <SelectItem value="light" title="Some walking/errands, but mostly sedentary.">
                Light — some walking/errands, but mostly sedentary
              </SelectItem>
              <SelectItem value="moderate" title="Lots of walking/standing during the day (NOT workouts).">
                Moderate — lots of walking/standing during the day (NOT workouts)
              </SelectItem>
              <SelectItem value="active" title="Very high daily movement/job on feet (NOT workouts).">
                Active — very high daily movement/job on feet (NOT workouts)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {(profile.goalTypes ?? []).includes("body recomposition") && (
          <div className="space-y-2">
            <Label htmlFor="proteinPreference" title="Balanced ≈ 0.8 g per lb body weight; High ≈ 1.0 g per lb. Body recomp auto-sets High.">Protein preference</Label>
            <Select
              value={profile.proteinPreference}
              onValueChange={(v: "balanced" | "high") => setProfile({ proteinPreference: v })}
              disabled={readOnly}
            >
              <SelectTrigger id="proteinPreference">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="balanced">Balanced</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">Auto-set to High for body recomposition; you can change it.</p>
          </div>
        )}
        </fieldset>
      </CardContent>
    </Card>
  );
}
