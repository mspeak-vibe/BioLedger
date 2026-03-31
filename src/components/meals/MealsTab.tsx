"use client";

import { useState, useCallback } from "react";
import { useBioLedger } from "@/contexts/bioledger-context";
import type { MealIngredient, MealMacros, MealType, MealUnit } from "@/lib/types";
import { MEAL_TYPES, MEAL_UNITS } from "@/lib/types";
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
import { Plus, Trash2, Utensils } from "lucide-react";

const defaultIngredient: MealIngredient = { name: "", amount: 0, unit: "g" };

export function MealsTab() {
  const { meals, addMeal, updateMeal, removeMeal, getMeal, canWrite } = useBioLedger();
  const readOnly = !canWrite;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [mealTypeFilter, setMealTypeFilter] = useState<string>("all");
  const [title, setTitle] = useState("");
  const [mealType, setMealType] = useState<MealType>("snack");
  const [ingredients, setIngredients] = useState<MealIngredient[]>([{ ...defaultIngredient }]);
  const [servings, setServings] = useState(1);
  const [prepTimeHours, setPrepTimeHours] = useState<number | "">("");
  const [prepTimeMinutes, setPrepTimeMinutes] = useState<number | "">("");
  const [macrosPerServing, setMacrosPerServing] = useState<MealMacros | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const addIngredient = useCallback(() => {
    setIngredients((prev) => [...prev, { ...defaultIngredient }]);
  }, []);

  const removeIngredient = useCallback((index: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateIngredient = useCallback((index: number, patch: Partial<MealIngredient>) => {
    setIngredients((prev) =>
      prev.map((ing, i) => (i === index ? { ...ing, ...patch } : ing))
    );
  }, []);

  const calculateMacros = useCallback(async () => {
    const valid = ingredients.filter((i) => i.name.trim());
    if (!title.trim() || valid.length === 0 || servings < 1) {
      setApiError("Enter a title, at least one ingredient, and servings.");
      return;
    }
    setApiError(null);
    setCalculating(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);
    try {
      const res = await fetch("/api/meals/calculate-macros", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          ingredients: valid.map((i) => ({ name: i.name.trim(), amount: i.amount, unit: i.unit })),
          servings,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const data = await res.json();
      if (!res.ok) {
        setMacrosPerServing(null);
        setApiError(data?.error ?? "Failed to calculate macros");
        return;
      }
      setMacrosPerServing({
        calories: data.calories,
        proteinG: data.proteinG,
        fatG: data.fatG,
        carbsG: data.carbsG,
        fiberG: data.fiberG,
      });
    } catch (err) {
      clearTimeout(timeoutId);
      setMacrosPerServing(null);
      if (err instanceof Error) {
        if (err.name === "AbortError") {
          setApiError("Request timed out. Try again.");
        } else {
          setApiError(err.message || "Network or server error. Check the console.");
        }
      } else {
        setApiError("Something went wrong. Try again.");
      }
    } finally {
      setCalculating(false);
    }
  }, [title, ingredients, servings]);

  const saveMeal = useCallback(() => {
    if (!macrosPerServing || !title.trim() || servings < 1) return;
    const valid = ingredients.filter((i) => i.name.trim());
    if (valid.length === 0) return;
    const totalPrepMinutes =
      (typeof prepTimeHours === "number" ? prepTimeHours * 60 : 0) +
      (typeof prepTimeMinutes === "number" ? prepTimeMinutes : 0);
    addMeal({
      title: title.trim(),
      mealType,
      ingredients: valid.map((i) => ({ ...i, name: i.name.trim() })),
      servings,
      macrosPerServing,
      ...(totalPrepMinutes > 0 && { prepTimeMinutes: totalPrepMinutes }),
    });
    setTitle("");
    setMealType("snack");
    setIngredients([{ ...defaultIngredient }]);
    setServings(1);
    setPrepTimeHours("");
    setPrepTimeMinutes("");
    setMacrosPerServing(null);
    setCreating(false);
    setApiError(null);
  }, [macrosPerServing, title, mealType, servings, ingredients, prepTimeHours, prepTimeMinutes, addMeal]);

  const selectedMeal = selectedId ? getMeal(selectedId) : null;

  return (
    <div className="space-y-6">
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Utensils className="h-5 w-5" />
            Saved meals
          </CardTitle>
          <CardDescription>
            Select a meal to view macros, or create a new one and use AI to calculate macros per serving.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {meals.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Label className="text-xs text-muted-foreground">Filter by type</Label>
                <Select value={mealTypeFilter} onValueChange={setMealTypeFilter}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All types</SelectItem>
                    {MEAL_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-4">
                {(mealTypeFilter === "all" ? MEAL_TYPES : [mealTypeFilter]).map((type) => {
                  const typeMeals = meals.filter((m) => (m.mealType ?? "snack") === type);
                  if (typeMeals.length === 0) return null;
                  return (
                    <div key={type}>
                      <p className="text-muted-foreground text-xs font-medium mb-2 capitalize">{type}</p>
                      <div className="flex flex-wrap gap-2">
                        {typeMeals.map((m) => (
                          <Button
                            key={m.id}
                            variant={selectedId === m.id ? "default" : "outline"}
                            size="sm"
                            onClick={() => {
                              setSelectedId(selectedId === m.id ? null : m.id);
                              setCreating(false);
                            }}
                          >
                            {m.title}
                          </Button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
          {meals.length === 0 && (
            <p className="text-sm text-muted-foreground">No saved meals yet. Create one below.</p>
          )}
          <div className="flex gap-2">
            <Button
              variant={creating ? "secondary" : "default"}
              size="sm"
              disabled={readOnly}
              onClick={() => {
                setCreating(true);
                setSelectedId(null);
                if (!creating) {
                  setTitle("");
                  setMealType("snack");
                  setIngredients([{ ...defaultIngredient }]);
                  setServings(1);
                  setPrepTimeHours("");
                  setPrepTimeMinutes("");
                  setMacrosPerServing(null);
                  setApiError(null);
                }
              }}
            >
              {creating ? "Cancel" : "Create new meal"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {selectedMeal && !creating && (
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-lg">{selectedMeal.title}</CardTitle>
            <CardDescription>
              {selectedMeal.servings} serving{selectedMeal.servings !== 1 ? "s" : ""} — macros below are per serving
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Meal type</Label>
              <Select
                value={selectedMeal.mealType ?? "snack"}
                disabled={readOnly}
                onValueChange={(v) => {
                  updateMeal(selectedMeal.id, {
                    title: selectedMeal.title,
                    mealType: v as MealType,
                    ingredients: selectedMeal.ingredients,
                    servings: selectedMeal.servings,
                    macrosPerServing: selectedMeal.macrosPerServing,
                    prepTimeMinutes: selectedMeal.prepTimeMinutes,
                  });
                }}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEAL_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
            <p className="text-muted-foreground">Ingredients:</p>
            <ul className="list-disc pl-5 space-y-0.5">
              {selectedMeal.ingredients.map((ing, i) => (
                <li key={i}>
                  {ing.name}: {ing.amount} {ing.unit}
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground pt-2">Per serving:</p>
            <p>
              {selectedMeal.macrosPerServing.calories} kcal · P {selectedMeal.macrosPerServing.proteinG}g · F {selectedMeal.macrosPerServing.fatG}g · C {selectedMeal.macrosPerServing.carbsG}g · Fiber {selectedMeal.macrosPerServing.fiberG}g
            </p>
            <div className="space-y-2 pt-2">
              <Label className="text-xs text-muted-foreground">Time to create</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={0}
                  max={24}
                  className="w-20"
                  value={Math.floor((selectedMeal.prepTimeMinutes ?? 0) / 60)}
                  onChange={(e) => {
                    const h = Math.max(0, Math.min(24, Number(e.target.value) || 0));
                    const m = (selectedMeal.prepTimeMinutes ?? 0) % 60;
                    updateMeal(selectedMeal.id, {
                      title: selectedMeal.title,
                      mealType: selectedMeal.mealType,
                      ingredients: selectedMeal.ingredients,
                      servings: selectedMeal.servings,
                      macrosPerServing: selectedMeal.macrosPerServing,
                      prepTimeMinutes: h * 60 + m,
                    });
                  }}
                />
                <span className="text-muted-foreground text-sm">h</span>
                <Input
                  type="number"
                  min={0}
                  max={59}
                  className="w-20"
                  disabled={readOnly}
                  value={(selectedMeal.prepTimeMinutes ?? 0) % 60}
                  onChange={(e) => {
                    const m = Math.max(0, Math.min(59, Number(e.target.value) || 0));
                    const h = Math.floor((selectedMeal.prepTimeMinutes ?? 0) / 60);
                    updateMeal(selectedMeal.id, {
                      title: selectedMeal.title,
                      mealType: selectedMeal.mealType,
                      ingredients: selectedMeal.ingredients,
                      servings: selectedMeal.servings,
                      macrosPerServing: selectedMeal.macrosPerServing,
                      prepTimeMinutes: h * 60 + m,
                    });
                  }}
                />
                <span className="text-muted-foreground text-sm">min</span>
              </div>
            </div>
            </div>
          </CardContent>
        </Card>
      )}

      {creating && !readOnly && (
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-lg">Create new meal</CardTitle>
            <CardDescription>
              Enter title, ingredients with amounts and units, and number of servings. Then calculate macros with AI and save.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="meal-title">Title</Label>
              <Input
                id="meal-title"
                placeholder="e.g. Chicken stir-fry"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Meal type</Label>
              <Select value={mealType} onValueChange={(v) => setMealType(v as MealType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEAL_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-muted-foreground text-xs">Segment for finding this meal later (breakfast, lunch, dinner, snack, drink).</p>
            </div>

            <div className="space-y-2">
              <Label>Ingredients (amount + unit per line)</Label>
              {ingredients.map((ing, index) => (
                <div key={index} className="flex flex-wrap items-center gap-2">
                  <Input
                    placeholder="Ingredient name"
                    className="flex-1 min-w-[120px]"
                    value={ing.name}
                    onChange={(e) => updateIngredient(index, { name: e.target.value })}
                  />
                  <Input
                    type="number"
                    min={0}
                    step={0.1}
                    inputMode="decimal"
                    placeholder="Amount"
                    className="w-24"
                    value={ing.amount === 0 ? "" : ing.amount}
                    onChange={(e) =>
                      updateIngredient(index, { amount: e.target.value === "" ? 0 : Number(e.target.value) })
                    }
                  />
                  <Select
                    value={ing.unit}
                    onValueChange={(v) => updateIngredient(index, { unit: v as MealUnit })}
                  >
                    <SelectTrigger className="w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MEAL_UNITS.map((u) => (
                        <SelectItem key={u} value={u}>
                          {u}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeIngredient(index)}
                    disabled={ingredients.length <= 1}
                    aria-label="Remove ingredient"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addIngredient}>
                <Plus className="h-4 w-4 mr-1" />
                Add ingredient
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="meal-servings">Number of servings</Label>
              <Input
                id="meal-servings"
                type="number"
                min={1}
                inputMode="numeric"
                value={servings}
                onChange={(e) => setServings(e.target.value === "" ? 1 : Math.max(1, Number(e.target.value)))}
              />
            </div>

            <div className="space-y-2">
              <Label>Time to create (optional)</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={0}
                  max={24}
                  inputMode="numeric"
                  placeholder="Hours"
                  className="w-20"
                  value={prepTimeHours === "" ? "" : prepTimeHours}
                  onChange={(e) =>
                    setPrepTimeHours(e.target.value === "" ? "" : Math.max(0, Math.min(24, Number(e.target.value))))
                  }
                />
                <span className="text-muted-foreground text-sm">h</span>
                <Input
                  type="number"
                  min={0}
                  max={59}
                  inputMode="numeric"
                  placeholder="Min"
                  className="w-20"
                  value={prepTimeMinutes === "" ? "" : prepTimeMinutes}
                  onChange={(e) =>
                    setPrepTimeMinutes(e.target.value === "" ? "" : Math.max(0, Math.min(59, Number(e.target.value))))
                  }
                />
                <span className="text-muted-foreground text-sm">min</span>
              </div>
              <p className="text-muted-foreground text-xs">Total time this meal took you to make.</p>
            </div>

            {apiError && (
              <p className="text-sm text-destructive">{apiError}</p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button onClick={calculateMacros} disabled={calculating || readOnly}>
                {calculating ? "Calculating…" : "Calculate macros (AI)"}
              </Button>
              {macrosPerServing && (
                <>
                  <span className="text-sm text-muted-foreground self-center">
                    Per serving: {macrosPerServing.calories} kcal · P {macrosPerServing.proteinG}g · F {macrosPerServing.fatG}g · C {macrosPerServing.carbsG}g · Fiber {macrosPerServing.fiberG}g
                  </span>
                  <Button onClick={saveMeal} disabled={readOnly}>
                    Save meal
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

