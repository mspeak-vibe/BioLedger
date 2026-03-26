import path from "path";
import fs from "fs";
import { NextResponse } from "next/server";

function getOpenAIKey(): string | null {
  const fromEnv = process.env.OPENAI_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  // Load directly from .env.local (Next.js may not expose it to Route Handlers)
  const cwd = process.cwd();
  const possiblePaths = [
    path.join(cwd, ".env.local"),
    path.resolve(cwd, ".env.local"),
    path.join(__dirname, ".env.local"),
    path.join(__dirname, "..", "..", "..", "..", ".env.local"), // src/app/api/meals/calculate-macros -> root
    path.join(__dirname, "..", "..", "..", "..", "..", "..", ".env.local"), // .next/server/... -> root
  ];
  for (const envPath of possiblePaths) {
    try {
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, "utf8").replace(/\r\n/g, "\n");
        // Standard: OPENAI_API_KEY=sk-...
        let match = content.match(/OPENAI_API_KEY\s*=\s*(.+)/m);
        if (match) {
          const value = match[1].trim().split(/#/)[0].trim().replace(/^["']|["']$/g, "");
          if (value) return value;
        }
        // Fallback: a line that is just the key (starts with sk-)
        match = content.match(/^\s*(sk-[a-zA-Z0-9_-]+)\s*$/m);
        if (match) {
          return match[1].trim();
        }
      }
    } catch {
      // continue to next path
    }
  }
  return null;
}

type RequestBody = {
  title: string;
  ingredients: { name: string; amount: number; unit: string }[];
  servings: number;
};

type MacrosResponse = {
  calories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  fiberG: number;
};

export async function POST(request: Request) {
  const apiKey = getOpenAIKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "OPENAI_API_KEY is not configured. Add it to .env.local in the project root, then restart the dev server (stop npm run dev and run it again).",
      },
      { status: 503 }
    );
  }

  let body: RequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { title, ingredients, servings } = body;
  if (!title || !Array.isArray(ingredients) || !Number.isFinite(servings) || servings < 1) {
    return NextResponse.json(
      { error: "Missing or invalid: title, ingredients (array), servings (number >= 1)" },
      { status: 400 }
    );
  }

  const validIngredients = ingredients.filter((i) => i?.name?.trim());
  if (validIngredients.length === 0) {
    return NextResponse.json(
      { error: "At least one ingredient with a name is required" },
      { status: 400 }
    );
  }

  // AI only returns standard per-100g nutrition + amount in grams; we do all math so results are consistent and scale correctly
  const ingredientLines = validIngredients
    .map((i) => `${i.name}: ${i.amount} ${i.unit || "serving"}`)
    .join("\n");

  const systemPrompt = `You are a nutrition lookup. Return STANDARD USDA-style nutrition per 100g and the weight in grams for the amount given.

Rules:
- Use values that match what someone would get googling "calories in X grams of Y". Same ingredient = same per100g every time.
- Return a JSON array with one object per ingredient. Each object must have: "caloriesPer100g", "proteinPer100g", "fatPer100g", "carbsPer100g", "fiberPer100g", "amountGrams".
- amountGrams = the weight in grams for the user's amount (e.g. 6.5 oz = 184, 4 oz = 113, 1 cup cooked rice ≈ 195, 1 tbsp olive oil ≈ 14). Convert using standard equivalents.
- All numbers must be whole numbers or one decimal. No explanation, no markdown.`;

  const userPrompt = `Ingredients (amount + unit per line):
${ingredientLines}

Return a JSON array of objects: each has caloriesPer100g, proteinPer100g, fatPer100g, carbsPer100g, fiberPer100g, amountGrams.`;

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      let errMessage: string;
      try {
        const errJson = JSON.parse(errText);
        if (res.status === 429 && errJson?.error?.code === "insufficient_quota") {
          errMessage =
            "Your OpenAI account is out of quota. Add a payment method or check your usage at https://platform.openai.com/account/billing.";
        } else {
          errMessage = errJson?.error?.message || errText;
        }
      } catch {
        errMessage = errText;
      }
      return NextResponse.json(
        { error: `OpenAI API error: ${errMessage}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return NextResponse.json(
        { error: "No response from AI" },
        { status: 502 }
      );
    }

    const jsonStr = content.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
    const items = JSON.parse(jsonStr) as Array<{
      caloriesPer100g: number;
      proteinPer100g: number;
      fatPer100g: number;
      carbsPer100g: number;
      fiberPer100g: number;
      amountGrams: number;
    }>;

    if (!Array.isArray(items) || items.length !== validIngredients.length) {
      return NextResponse.json(
        { error: "AI returned wrong number of ingredients or invalid format" },
        { status: 502 }
      );
    }

    // We do the math: total = sum over ingredients of (amountGrams/100) * per100g; then divide by servings
    let totalCal = 0;
    let totalProtein = 0;
    let totalFat = 0;
    let totalCarbs = 0;
    let totalFiber = 0;
    for (const item of items) {
      const g = Number(item.amountGrams) || 0;
      const scale = g / 100;
      totalCal += (Number(item.caloriesPer100g) || 0) * scale;
      totalProtein += (Number(item.proteinPer100g) || 0) * scale;
      totalFat += (Number(item.fatPer100g) || 0) * scale;
      totalCarbs += (Number(item.carbsPer100g) || 0) * scale;
      totalFiber += (Number(item.fiberPer100g) || 0) * scale;
    }
    const result: MacrosResponse = {
      calories: Math.round(totalCal / servings),
      proteinG: Math.round(totalProtein / servings),
      fatG: Math.round(totalFat / servings),
      carbsG: Math.round(totalCarbs / servings),
      fiberG: Math.round(totalFiber / servings),
    };

    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      { error: `Macro calculation failed: ${message}` },
      { status: 500 }
    );
  }
}
