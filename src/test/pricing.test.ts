import { describe, expect, it } from "vitest";

import { BASE_RATES, CATEGORIES } from "@/lib/catalogue";
import { estimate, formatRange, priceImpact, PENDING_LABEL } from "@/lib/pricing";

const included = { cabinet: "white", counter: "granite", splash: "subway", handle: "steel" };

describe("kitchen estimate", () => {
  it("adds up the configured base rates when every option is the included one", () => {
    const sum = Object.values(BASE_RATES).reduce<number>((a, b) => a + (b ?? 0), 0);
    const e = estimate({ materials: included, layout: "l" });
    expect(e.total).toBe(sum);
    expect(e.lines.reduce((a, l) => a + (l.amount ?? 0), 0)).toBe(sum);
  });

  it("raises the total by an upgrade's configured rate", () => {
    const quartz = CATEGORIES.find((c) => c.id === "counter")?.options.find((o) => o.id === "quartz");
    const base = estimate({ materials: included, layout: "l" }).total ?? 0;
    const upgraded = estimate({ materials: { ...included, counter: "quartz" }, layout: "l" });
    expect(upgraded.total).toBe(base + (quartz?.rate ?? NaN));
  });

  it("adds a package's add-ons to the total", () => {
    const base = estimate({ materials: included }).total ?? 0;
    expect(estimate({ materials: included, packageId: "balanced" }).total).toBe(base + 24000);
  });

  it("scales with the entered wall lengths", () => {
    const small = estimate({ materials: included, dimensions: { wallA: 8, wallB: 6, height: 9 } });
    const large = estimate({ materials: included, dimensions: { wallA: 14, wallB: 10, height: 9 } });
    expect(small.total ?? 0).toBeLessThan(large.total ?? 0);
  });

  it("shows the estimate as pending when an option has no configured price", () => {
    const e = estimate({ materials: { ...included, counter: "not-in-catalogue" } });
    expect(e.total).toBeNull();
    expect(formatRange(e)).toBe(PENDING_LABEL);
  });

  it("labels a zero-rate option as included", () => {
    expect(priceImpact({ id: "x", name: "x", image: "", rate: 0 })).toBe("Included");
    expect(priceImpact({ id: "x", name: "x", image: "", rate: 9000 })).toBe("+₹9,000");
  });
});
