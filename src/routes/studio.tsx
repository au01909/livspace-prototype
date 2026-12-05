import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Columns3, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";

import { BeforeAfter } from "@/components/before-after";
import { BackLink } from "@/components/site-header";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { CATEGORIES, STYLES, type StyleId } from "@/lib/catalogue";
import { LIVE_REDESIGN } from "@/lib/features";
import { pageHead } from "@/lib/head";
import { estimate, findOption, formatInr, formatRange, priceImpact } from "@/lib/pricing";
import type { Materials } from "@/lib/catalogue";
import { useProject } from "@/lib/project-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/studio")({
  head: () =>
    pageHead(
      "AI Design Studio",
      "Try kitchen styles and materials and see how each choice changes the price.",
    ),
  component: Studio,
});

function Studio() {
  const {
    state,
    setStyle,
    setMaterial,
    beforeImage,
    estimate: current,
    design,
    generate,
    redesignSoon,
    rendering,
    renderProblem: problem,
  } = useProject();
  const [comparing, setComparing] = useState(false);
  /** Last price change caused by a click, shown next to the estimate so the effect is visible. */
  const [priceChange, setPriceChange] = useState<{
    id: number;
    delta: number;
    what: string;
  } | null>(null);

  function notePriceChange(next: Materials, what: string) {
    const dimensions =
      state.measurement?.method === "dimensions" ? state.measurement.dimensions : null;
    const after = estimate({ materials: next, layout: state.layout, dimensions }).total;
    if (after === null || current.total === null) return setPriceChange(null);
    setPriceChange((p) => ({ id: (p?.id ?? 0) + 1, delta: after - current.total!, what }));
  }
  const [compare, setCompare] = useState<StyleId[]>([]);

  const style = STYLES.find((s) => s.id === state.styleId) ?? STYLES[0];
  if (!style) return null;
  const customised = CATEGORIES.some((c) => style.materials[c.id] !== state.materials[c.id]);

  function startCompare() {
    const others = STYLES.filter((s) => s.id !== state.styleId).map((s) => s.id);
    setCompare([state.styleId, ...others.slice(0, 1)]);
    setComparing(true);
  }

  function toggleCompare(id: StyleId) {
    setCompare((list) => {
      if (list.includes(id)) return list.length > 1 ? list.filter((s) => s !== id) : list;
      return list.length >= 3 ? list : [...list, id];
    });
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-5 pt-6 pb-32">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <BackLink to="/">Photo</BackLink>
          <h1 className="text-3xl font-semibold">Design studio</h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={comparing}
          onClick={() => (comparing ? setComparing(false) : startCompare())}
        >
          <Columns3 /> {comparing ? "Done comparing" : "Compare styles"}
        </Button>
      </div>

      {comparing ? (
        <section aria-label="Compare styles" className="space-y-3">
          <div
            className={cn("grid gap-4", compare.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2")}
          >
            {compare.map((id) => {
              const s = STYLES.find((x) => x.id === id);
              if (!s) return null;
              const active = id === state.styleId && !customised;
              return (
                <article key={id} className="overflow-hidden rounded-xl border bg-card">
                  <img
                    src={s.image}
                    alt={`${s.name} design concept`}
                    width={1536}
                    height={1024}
                    className="aspect-[3/2] w-full object-cover"
                  />
                  <div className="space-y-3 p-4">
                    <div>
                      <h2 className="font-medium">{s.name}</h2>
                      <p className="text-sm text-muted-foreground">
                        {formatRange(estimate({ materials: s.materials, layout: state.layout }))}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={active ? "secondary" : "default"}
                      className="w-full"
                      onClick={() => {
                        notePriceChange(s.materials, `${s.name} style`);
                        setStyle(id);
                        setComparing(false);
                        redesignSoon();
                      }}
                    >
                      {active ? "Current design" : `Use ${s.name}`}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="text-sm text-muted-foreground">
            Pick two or three styles below to compare. Shown on a sample kitchen.
          </p>
        </section>
      ) : (
        <figure className="space-y-3">
          <div className="relative">
            <BeforeAfter
              before={beforeImage}
              after={design.image ?? beforeImage}
              afterAlt={design.image ? `${style.name} design concept` : "Your kitchen photo"}
              priority
            />
            <div
              aria-label="Selected materials"
              className="pointer-events-none absolute bottom-3 left-3 flex gap-1.5 rounded-lg bg-background/90 p-1.5 shadow-soft backdrop-blur-sm"
            >
              {CATEGORIES.map((c) => {
                const option = findOption(c.id, state.materials[c.id]);
                return option ? (
                  <img
                    key={c.id}
                    src={option.image}
                    alt={`${c.label}: ${option.name}`}
                    title={`${c.label}: ${option.name}`}
                    className="size-9 rounded-md object-cover sm:size-11"
                  />
                ) : null;
              })}
            </div>
            {rendering ? (
              <div
                role="status"
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-background/75 text-center backdrop-blur-sm"
              >
                <Loader2 className="size-7 animate-spin text-clay" />
                <p className="font-medium">Redesigning your kitchen…</p>
                <p className="text-sm text-muted-foreground">Usually 10–20 seconds</p>
              </div>
            ) : (
              !design.upToDate && (
                <Button className="absolute right-3 bottom-3 shadow-soft" onClick={generate}>
                  <Sparkles /> {design.image ? "Update preview" : "Visualise my kitchen"}
                </Button>
              )
            )}
          </div>
          <figcaption className="text-xs text-muted-foreground">
            {LIVE_REDESIGN ? (
              <>
                <span className="font-medium text-foreground">{style.name}</span> ·{" "}
                {design.image === null
                  ? "Your photo. Create a design concept to see it redesigned."
                  : design.source === "ai"
                    ? "AI design concept from your photo, not a construction-ready plan. Details may differ from the final build."
                    : "Sample design concept, not a construction-ready plan."}
                {design.image !== null &&
                  !design.upToDate &&
                  " The picture doesn't show your latest choices yet."}
              </>
            ) : (
              <>
                <span className="font-medium text-foreground">Sample kitchen</span> ·{" "}
                {design.upToDate
                  ? "Shown with your selected cabinets, countertop, backsplash and handles. Design concept, not a construction-ready plan."
                  : "You've changed materials. Press Update preview to see them."}
              </>
            )}
          </figcaption>
          {problem && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {problem === "busy"
                ? "Our visualiser is busy right now. Please try again in a minute."
                : problem === "unavailable"
                  ? "Live visualisation isn't available right now. You can still choose materials and see prices."
                  : "We couldn't redesign this photo. Try again, or use a different photo."}
            </p>
          )}
        </figure>
      )}

      <section aria-label="Style" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STYLES.map((s) => {
          const selected = comparing ? compare.includes(s.id) : s.id === state.styleId;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                if (comparing) return toggleCompare(s.id);
                notePriceChange(s.materials, `${s.name} style`);
                setStyle(s.id);
                redesignSoon();
              }}
              className={cn(
                "group overflow-hidden rounded-lg border bg-card text-left transition-all",
                selected
                  ? "border-foreground ring-1 ring-foreground"
                  : "hover:border-foreground/40",
              )}
            >
              <img
                src={s.image}
                alt=""
                width={1536}
                height={1024}
                loading="lazy"
                className="aspect-[3/2] w-full object-cover"
              />
              <span className="flex items-center justify-between px-3 py-2 text-sm font-medium">
                {s.name}
                {selected && <Check className="size-4" />}
              </span>
            </button>
          );
        })}
      </section>

      <Accordion
        type="single"
        collapsible
        defaultValue="cabinet"
        className="rounded-xl border bg-card px-4"
      >
        {CATEGORIES.map((category) => {
          const chosen = findOption(category.id, state.materials[category.id]);
          return (
            <AccordionItem key={category.id} value={category.id} className="last:border-b-0">
              <AccordionTrigger className="hover:no-underline">
                <span className="grid flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 pr-3">
                  <span>{category.label}</span>
                  <span className="truncate text-sm font-normal text-muted-foreground">
                    {chosen?.name}
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <div
                  role="radiogroup"
                  aria-label={category.label}
                  className="grid grid-cols-3 gap-3"
                >
                  {category.options.map((option) => {
                    const selected = chosen?.id === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          notePriceChange(
                            { ...state.materials, [category.id]: option.id },
                            option.name,
                          );
                          setMaterial(category.id, option.id);
                          redesignSoon();
                        }}
                        className={cn(
                          "relative overflow-hidden rounded-lg border bg-background text-left transition-all",
                          selected
                            ? "border-foreground ring-1 ring-foreground"
                            : "hover:border-foreground/40",
                        )}
                      >
                        <img
                          src={option.image}
                          alt=""
                          width={320}
                          height={320}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-cover"
                        />
                        {selected && (
                          <span className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <Check className="size-3" />
                          </span>
                        )}
                        <span className="block space-y-0.5 px-2.5 py-2">
                          <span className="block text-sm leading-snug font-medium">
                            {option.name}
                          </span>
                          <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                            {priceImpact(option)}
                            {option.premium && (
                              <span className="font-medium text-clay">Premium</span>
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Estimated price · illustrative</p>
            <p
              className="text-base font-semibold whitespace-nowrap tabular-nums sm:text-xl"
              data-testid="estimate-range"
            >
              {formatRange(current)}
            </p>
            <p aria-live="polite" className="min-h-4 text-xs">
              {priceChange && (
                <span
                  key={priceChange.id}
                  className={cn(
                    "inline-block animate-in rounded px-1 font-medium duration-500 fade-in slide-in-from-bottom-1",
                    priceChange.delta > 0
                      ? "text-clay"
                      : priceChange.delta < 0
                        ? "text-success"
                        : "text-muted-foreground",
                  )}
                >
                  {priceChange.delta === 0
                    ? "No price change"
                    : `${priceChange.delta > 0 ? "▲ +" : "▼ −"}${formatInr(Math.abs(priceChange.delta))}`}{" "}
                  · {priceChange.what}
                </span>
              )}
            </p>
          </div>
          <Button asChild className="h-10 shrink-0 px-4 sm:px-8">
            <Link to="/pricing">Explore pricing</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
