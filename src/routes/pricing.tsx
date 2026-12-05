import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";

import { BackLink, DemoNote } from "@/components/site-header";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { BUDGETS, PACKAGES, STYLES } from "@/lib/catalogue";
import { pageHead } from "@/lib/head";
import { estimate, formatInr, formatRange } from "@/lib/pricing";
import { useProject } from "@/lib/project-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pricing")({
  head: () =>
    pageHead(
      "Pricing and options",
      "Compare three kitchen packages and see a clear cost breakdown.",
    ),
  component: Pricing,
});

function Pricing() {
  const { state, selectPackage, redesignSoon, estimate: current } = useProject();
  const recommended = BUDGETS.find((b) => b.id === state.budget)?.recommends ?? "balanced";
  const selected = PACKAGES.find((p) => p.id === state.packageId);

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-5 py-8">
      <div className="space-y-2">
        <BackLink to="/studio">Design studio</BackLink>
        <h1 className="text-3xl font-semibold sm:text-4xl">Choose what works for you.</h1>
        <DemoNote>Illustrative packages and prices, not actual Livspace rates.</DemoNote>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {PACKAGES.map((pkg) => {
          const isSelected = state.packageId === pkg.id;
          const isRecommended = pkg.id === recommended;
          const image = STYLES.find((s) => s.id === pkg.styleId)?.image;
          const price = estimate({
            materials: pkg.materials,
            layout: state.layout,
            dimensions:
              state.measurement?.method === "dimensions" ? state.measurement.dimensions : null,
            packageId: pkg.id,
          });
          return (
            <article
              key={pkg.id}
              aria-label={`${pkg.name} package`}
              className={cn(
                "flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow",
                isSelected && "border-foreground ring-1 ring-foreground",
                isRecommended && !isSelected && "border-clay/60 shadow-soft",
              )}
            >
              <div className="relative">
                <img
                  src={image}
                  alt={`${pkg.name} package kitchen concept`}
                  width={1536}
                  height={1024}
                  className="aspect-[3/2] w-full object-cover"
                />
                {isRecommended && (
                  <span className="absolute top-3 left-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium text-clay backdrop-blur-sm">
                    Recommended
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-4 p-5">
                <div>
                  <h2 className="text-lg font-semibold">{pkg.name}</h2>
                  <p className="text-sm text-muted-foreground">{pkg.tagline}</p>
                </div>
                <p className="text-2xl font-semibold tabular-nums">{formatRange(price)}</p>
                <ul className="space-y-1.5 text-sm">
                  {pkg.highlights.map((h) => (
                    <li key={h} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" /> {h}
                    </li>
                  ))}
                </ul>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Not included: {pkg.exclusions.join(", ").toLowerCase()}.
                </p>
                <Button
                  className="mt-auto w-full"
                  variant={isSelected ? "secondary" : isRecommended ? "default" : "outline"}
                  aria-pressed={isSelected}
                  onClick={() => {
                    selectPackage(pkg.id);
                    redesignSoon();
                  }}
                >
                  {isSelected ? (
                    <>
                      <Check /> Selected
                    </>
                  ) : (
                    "Select package"
                  )}
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      <section className="mx-auto max-w-3xl space-y-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 rounded-xl border bg-card p-5">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">
              {selected ? `${selected.name} package` : "Your studio design"}
            </p>
            <p className="text-2xl font-semibold tabular-nums" data-testid="estimate-range">
              {formatRange(current)}
            </p>
          </div>
          <Link to="/studio" className="shrink-0 text-sm underline underline-offset-4">
            Change materials
          </Link>
        </div>

        <Accordion type="single" collapsible className="rounded-xl border bg-card px-5">
          <AccordionItem value="breakdown" className="border-b-0">
            <AccordionTrigger className="text-base hover:no-underline">
              View cost breakdown
            </AccordionTrigger>
            <AccordionContent>
              <dl className="divide-y">
                {current.lines.map((line) => (
                  <div key={line.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-3">
                    <dt className="min-w-0">
                      <span className="block font-medium">{line.label}</span>
                      <span className="block truncate text-muted-foreground">{line.detail}</span>
                    </dt>
                    <dd className="font-medium tabular-nums">{formatInr(line.amount)}</dd>
                  </div>
                ))}
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-3 text-base font-semibold">
                  <dt>Mid-point estimate</dt>
                  <dd className="tabular-nums">{formatInr(current.total)}</dd>
                </div>
              </dl>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <p className="text-sm leading-relaxed text-muted-foreground">
          Your current estimate is indicative. Final pricing depends on verified measurements, site
          conditions and confirmed scope.
        </p>

        <Button asChild size="lg" className="h-12 w-full text-base">
          <Link to="/confirm">Get my detailed quote</Link>
        </Button>
      </section>
    </main>
  );
}
