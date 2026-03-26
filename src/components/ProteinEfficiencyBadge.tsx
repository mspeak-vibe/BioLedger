"use client";

import type { ProteinEfficiencyRating } from "@/lib/efficiency";

const TOOLTIP = "Higher isn't always better. Consistency matters more.";

const RATING_CLASS: Record<ProteinEfficiencyRating, string> = {
  "N/A": "bg-muted text-muted-foreground",
  Inefficient: "bg-amber-500/20 text-amber-700 dark:text-amber-400",
  Acceptable: "bg-muted text-muted-foreground",
  Efficient: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400",
};

type ProteinEfficiencyBadgeProps = {
  rating: ProteinEfficiencyRating;
  /** Raw g/100 kcal to show next to badge (optional). */
  proteinPer100kcal?: number | null;
  /** Show raw value in parentheses after rating. */
  showRaw?: boolean;
};

export function ProteinEfficiencyBadge({
  rating,
  proteinPer100kcal,
  showRaw = true,
}: ProteinEfficiencyBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium ${RATING_CLASS[rating]}`}
      title={TOOLTIP}
    >
      <span>{rating}</span>
      {showRaw && proteinPer100kcal != null && Number.isFinite(proteinPer100kcal) && (
        <span className="opacity-90">
          ({proteinPer100kcal.toFixed(1)} g/100 kcal)
        </span>
      )}
    </span>
  );
}
