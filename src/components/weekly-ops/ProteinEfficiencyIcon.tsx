"use client";

import { Clock, DollarSign, Zap } from "lucide-react";
import type { ProteinEfficiencyRating } from "@/lib/efficiency";

export const RATING_CLASS: Record<ProteinEfficiencyRating, string> = {
  "N/A": "text-muted-foreground",
  Inefficient: "text-amber-500 dark:text-amber-400",
  Acceptable: "text-emerald-500 dark:text-emerald-400",
  Efficient: "text-emerald-700 dark:text-emerald-300 fill-emerald-700 dark:fill-emerald-300",
};

/** Background color for rating swatches (color-only key). */
const RATING_BG_CLASS: Record<ProteinEfficiencyRating, string> = {
  "N/A": "bg-muted-foreground",
  Inefficient: "bg-amber-500 dark:bg-amber-400",
  Acceptable: "bg-emerald-500 dark:bg-emerald-400",
  Efficient: "bg-emerald-700 dark:bg-emerald-300",
};

type ProteinEfficiencyIconProps = {
  rating: ProteinEfficiencyRating;
  /** Size in pixels (icon is square). */
  size?: number;
};

export function ProteinEfficiencyIcon({ rating, size = 16 }: ProteinEfficiencyIconProps) {
  return (
    <span title={rating} className="inline-flex">
      <Zap className={RATING_CLASS[rating]} size={size} aria-label={rating} />
    </span>
  );
}

const TOOLTIP = "Higher isn't always better. Consistency matters more.";

/** Label + range for the key. */
const RATING_KEY_ENTRIES: { rating: ProteinEfficiencyRating; label: string; range: string }[] = [
  { rating: "Efficient", label: "Above target", range: "≥1.3× target" },
  { rating: "Acceptable", label: "On track", range: "0.8–1.3× target" },
  { rating: "Inefficient", label: "Below target", range: "<0.8× target" },
  { rating: "N/A", label: "No data", range: "" },
];

export function ProteinEfficiencyIconKey() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground" title={TOOLTIP}>
      {RATING_KEY_ENTRIES.map(({ rating, label, range }) => (
        <span key={rating} className="inline-flex items-center gap-1.5">
          <ProteinEfficiencyIcon rating={rating} size={14} />
          <span>
            {label}
            {range && <span className="opacity-90"> ({range})</span>}
          </span>
        </span>
      ))}
    </div>
  );
}

/** Swatch for the legend: two greens = filled (Above target) vs hollow ring (On track). */
function RatingKeySwatch({ rating }: { rating: ProteinEfficiencyRating }) {
  if (rating === "Acceptable") {
    return (
      <span
        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border-2 border-emerald-500 bg-background dark:border-emerald-400"
        aria-hidden
      />
    );
  }
  return (
    <span
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${RATING_BG_CLASS[rating]}`}
      aria-hidden
    />
  );
}

/** Color-only key: same meaning for ⚡ g/100 kcal, 🕐 g/prep min, $ g/$. */
export function RatingColorKey() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground" title={TOOLTIP}>
      {RATING_KEY_ENTRIES.map(({ rating, label, range }) => (
        <span key={rating} className="inline-flex items-center gap-1.5">
          <RatingKeySwatch rating={rating} />
          <span>
            {label}
            {range && <span className="opacity-90"> ({range})</span>}
          </span>
        </span>
      ))}
    </div>
  );
}

type MetricRatingIconProps = {
  rating: ProteinEfficiencyRating;
  size?: number;
};

export function PrepMinRatingIcon({ rating, size = 16 }: MetricRatingIconProps) {
  return (
    <span title={rating} className="inline-flex">
      <Clock className={RATING_CLASS[rating]} size={size} aria-label={rating} />
    </span>
  );
}

export function DollarRatingIcon({ rating, size = 16 }: MetricRatingIconProps) {
  return (
    <span title={rating} className="inline-flex">
      <DollarSign className={RATING_CLASS[rating]} size={size} aria-label={rating} />
    </span>
  );
}
