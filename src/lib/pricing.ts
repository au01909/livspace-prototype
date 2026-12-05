import {
  BASE_RATES,
  BASE_RUNNING_FEET,
  BREAKDOWN_LABELS,
  BREAKDOWN_ORDER,
  CATEGORIES,
  LAYOUTS,
  PACKAGES,
  type BreakdownKey,
  type CategoryId,
  type LayoutId,
  type MaterialOption,
  type Materials,
  type PackageId,
} from "./catalogue";

export type Dimensions = { wallA: number; wallB: number; height: number };

export type EstimateInput = {
  materials: Materials;
  layout?: LayoutId | null;
  dimensions?: Dimensions | null;
  packageId?: PackageId | null;
};

export type EstimateLine = {
  key: BreakdownKey;
  label: string;
  detail: string;
  amount: number | null;
};

export type Estimate = {
  lines: EstimateLine[];
  /** null when any part has no configured rate. */
  total: number | null;
  low: number | null;
  high: number | null;
};

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

export function findOption(category: CategoryId, optionId: string): MaterialOption | undefined {
  return CATEGORIES.find((c) => c.id === category)?.options.find((o) => o.id === optionId);
}

/** How much bigger or smaller this kitchen is than the one the base rates assume. */
export function sizeFactor(layout?: LayoutId | null, dimensions?: Dimensions | null): number {
  if (dimensions) {
    const factor = (dimensions.wallA + dimensions.wallB) / BASE_RUNNING_FEET;
    return Math.min(1.6, Math.max(0.7, factor));
  }
  return LAYOUTS.find((l) => l.id === layout)?.factor ?? 1;
}

export function estimate(input: EstimateInput): Estimate {
  const factor = sizeFactor(input.layout, input.dimensions);
  const pkg = PACKAGES.find((p) => p.id === input.packageId);

  const lines = BREAKDOWN_ORDER.map((key): EstimateLine => {
    const base = BASE_RATES[key];
    const category = CATEGORIES.find((c) => c.breakdown === key);
    const option = category ? findOption(category.id, input.materials[category.id]) : undefined;
    const label = BREAKDOWN_LABELS[key];

    if (key === "other") {
      const extras = pkg ? pkg.extras : 0;
      return {
        key,
        label,
        detail: pkg ? `${pkg.name} package add-ons` : "Site protection and debris removal",
        amount: base === null || extras === null ? null : base + extras,
      };
    }
    if (!category) {
      return {
        key,
        label,
        detail: "Fitting, supervision and finishing",
        amount: base === null ? null : roundTo(base * factor, 100),
      };
    }
    const rate = option ? option.rate : null;
    return {
      key,
      label,
      detail: option?.name ?? "Not selected",
      amount: base === null || rate === null ? null : roundTo((base + rate) * factor, 100),
    };
  });

  let total: number | null = 0;
  for (const line of lines) {
    total = total === null || line.amount === null ? null : total + line.amount;
  }
  return {
    lines,
    total,
    low: total === null ? null : roundTo(total * 0.92, 5000),
    high: total === null ? null : roundTo(total * 1.12, 5000),
  };
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const PENDING_LABEL = "Estimate pending review";

export function formatInr(amount: number | null): string {
  return amount === null ? "Pending" : inr.format(amount);
}

export function formatRange(e: Pick<Estimate, "low" | "high">): string {
  if (e.low === null || e.high === null) return PENDING_LABEL;
  return `${inr.format(e.low)}–${inr.format(e.high)}`;
}

export function priceImpact(option: MaterialOption): string {
  if (option.rate === null) return "Price pending";
  if (option.rate === 0) return "Included";
  return `+${inr.format(option.rate)}`;
}
