# BioLedger — FinOps for Nutrition

Local-only MVP for nutrition baselines and planning. No backend, no auth, no external APIs.

## Tech

- Next.js 14+ (App Router), TypeScript, TailwindCSS
- shadcn/ui, Zustand with localStorage persistence
- Dark mode by default, emerald/green accents

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use the **Profile** tab to set foundational variables; baselines and macro guardrails appear below. **Day in the Life** adds workout adjustments to your baseline food budget. **Meals**: create meals with title, ingredients (amount + unit), and servings; use "Calculate macros (AI)" to estimate macros per serving (requires `OPENAI_API_KEY` in `.env.local`; see `.env.example`).

## Files created

| Path | Purpose |
|------|--------|
| `src/app/layout.tsx` | Root layout, dark theme, max-width container |
| `src/app/page.tsx` | Main page with TabNav and tab content |
| `src/app/globals.css` | Dark + emerald CSS variables |
| `src/lib/types.ts` | Profile, DerivedBaseline types |
| `src/lib/nutrition.ts` | Baseline calculation engine (BMR, TDEE, deficit, macros) |
| `src/lib/store.ts` | Zustand store + persist + hydration-safe hook |
| `src/lib/utils.ts` | cn() for Tailwind |
| `src/components/TabNav.tsx` | Pill/segmented tab bar |
| `src/components/profile/ProfileForm.tsx` | Profile inputs bound to store |
| `src/components/profile/ProfileSummaryCards.tsx` | Baselines, Plan, Macros cards |
| `src/components/ui/*` | shadcn-style button, card, input, label, select, tabs |
