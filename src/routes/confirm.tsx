import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, Clock, Ruler } from "lucide-react";
import { useState, type FormEvent } from "react";

import { DesignSummary } from "@/components/design-summary";
import { BackLink, DemoNote } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";
import { formatRange } from "@/lib/pricing";
import { useProject, type Measurement, type SiteVisit } from "@/lib/project-store";
import {
  VISIT_WINDOWS,
  cleanVisit,
  emptyVisit,
  formatVisitDate,
  validateVisit,
  visitDateRange,
  type VisitErrors,
} from "@/lib/site-visit";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/confirm")({
  head: () =>
    pageHead(
      "Confirm your kitchen",
      "Share measurements or book a site visit so an expert can confirm your design and price.",
    ),
  component: Confirm,
});

type Method = "site" | "dimensions";

function Confirm() {
  const { state, update, estimate } = useProject();
  const saved = state.measurement;
  const [editing, setEditing] = useState(state.review === "draft");
  const [method, setMethod] = useState<Method | null>(saved?.method ?? null);
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const [wallA, setWallA] = useState(
    saved?.method === "dimensions" ? String(saved.dimensions.wallA) : "",
  );
  const [wallB, setWallB] = useState(
    saved?.method === "dimensions" ? String(saved.dimensions.wallB) : "",
  );
  const [height, setHeight] = useState(
    saved?.method === "dimensions" ? String(saved.dimensions.height) : "",
  );
  const [visit, setVisit] = useState<SiteVisit>(
    saved?.method === "site" ? saved.visit : emptyVisit,
  );
  const [visitErrors, setVisitErrors] = useState<VisitErrors>({});
  const dateRange = visitDateRange();
  const setField = (key: keyof SiteVisit, value: string) => {
    setVisit((v) => ({ ...v, [key]: value }));
    setError(null);
    if (visitErrors[key]) setVisitErrors((errs) => ({ ...errs, [key]: undefined }));
  };
  const field = (
    key: keyof SiteVisit,
    label: string,
    props: Partial<React.ComponentProps<typeof Input>> = {},
    className = "",
  ) => (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={`visit-${key}`}>{label}</Label>
      <Input
        id={`visit-${key}`}
        name={key}
        value={visit[key]}
        onChange={(e) => setField(key, e.target.value)}
        aria-invalid={!!visitErrors[key]}
        aria-describedby={visitErrors[key] ? `visit-${key}-error` : undefined}
        {...props}
      />
      {visitErrors[key] && (
        <p id={`visit-${key}-error`} className="text-xs text-destructive">
          {visitErrors[key]}
        </p>
      )}
    </div>
  );

  const inRange = (v: string, min: number, max: number) => {
    const n = Number(v);
    return v.trim() !== "" && Number.isFinite(n) && n >= min && n <= max;
  };

  function nextStep() {
    if (!inRange(wallA, 3, 40) || !inRange(wallB, 0, 40)) {
      setError("Enter wall lengths in feet. The longer wall should be between 3 and 40 ft.");
      return;
    }
    setError(null);
    setStep(2);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    let measurement: Measurement;
    if (method === "dimensions") {
      if (step === 1) return nextStep();
      if (!inRange(height, 6, 16)) {
        setError("Enter the ceiling height in feet, between 6 and 16.");
        return;
      }
      measurement = {
        method: "dimensions",
        dimensions: { wallA: Number(wallA), wallB: Number(wallB), height: Number(height) },
      };
    } else if (method === "site") {
      const errs = validateVisit(visit);
      setVisitErrors(errs);
      const first = Object.keys(errs)[0];
      if (first) {
        setError("Please check the highlighted details.");
        document.getElementById(`visit-${first}`)?.focus();
        return;
      }
      measurement = { method: "site", visit: cleanVisit(visit) };
    } else {
      return setError("Choose how you'd like to share measurements.");
    }
    setError(null);
    update({ measurement, review: "pending", decision: "none", approvedAt: null });
    setEditing(false);
    window.scrollTo({ top: 0 });
  }

  if (!editing && state.review !== "draft") {
    return (
      <main className="mx-auto max-w-3xl space-y-6 px-5 py-8">
        <div className="space-y-3 rounded-xl border bg-card p-6" role="status">
          <span className="inline-flex items-center gap-2 rounded-full bg-clay-soft px-3 py-1 text-sm font-medium">
            <Clock className="size-4 text-clay" />
            {state.review === "pending" ? "Awaiting Livspace review" : "Reviewed"}
          </span>
          <h1 className="text-3xl font-semibold">
            {state.review === "pending"
              ? "Thanks. Your kitchen is with our experts."
              : "Your proposal has been reviewed."}
          </h1>
          <p className="text-muted-foreground">
            {saved?.method === "site"
              ? `Site measurement requested for ${formatVisitDate(saved.visit.date)}, ${saved.visit.window.toLowerCase()}.`
              : saved?.method === "dimensions"
                ? `Dimensions shared: ${saved.dimensions.wallA} ft × ${saved.dimensions.wallB} ft, ${saved.dimensions.height} ft ceiling.`
                : null}{" "}
            {state.review === "pending" &&
              "Your price stays an estimate until the review is complete."}
          </p>
          {saved?.method === "site" && (
            <dl className="grid gap-x-6 gap-y-3 rounded-lg border bg-background p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Name</dt>
                <dd className="font-medium">{saved.visit.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Mobile</dt>
                <dd className="font-medium tabular-nums">+91 {saved.visit.phone}</dd>
              </div>
              {saved.visit.email && (
                <div>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="font-medium break-all">{saved.visit.email}</dd>
                </div>
              )}
              <div>
                <dt className="text-muted-foreground">Visit</dt>
                <dd className="font-medium">
                  {formatVisitDate(saved.visit.date)} · {saved.visit.window}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Address</dt>
                <dd className="font-medium">
                  {[
                    saved.visit.flat,
                    saved.visit.street,
                    saved.visit.landmark && `near ${saved.visit.landmark}`,
                    saved.visit.city,
                  ]
                    .filter(Boolean)
                    .join(", ")}{" "}
                  {saved.visit.pincode}
                </dd>
              </div>
            </dl>
          )}
          <div className="flex flex-wrap gap-3 pt-1">
            <Button asChild>
              <Link to="/proposal">View proposal status</Link>
            </Button>
            <Button variant="outline" onClick={() => setEditing(true)}>
              Edit details
            </Button>
          </div>
        </div>
        <DemoNote>Nothing is sent to Livspace from this prototype.</DemoNote>
        <DesignSummary />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-7 px-5 py-8">
      <div className="space-y-2">
        <BackLink to="/pricing">Pricing</BackLink>
        <h1 className="text-3xl font-semibold sm:text-4xl">Let's get the details right.</h1>
        <p className="text-muted-foreground">
          Exact measurements help us confirm your design and price.
        </p>
      </div>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Your choices</h2>
          <Link to="/studio" className="text-sm underline underline-offset-4">
            Edit design
          </Link>
        </div>
        <DesignSummary />
        <p className="text-sm text-muted-foreground">
          Indicative estimate:{" "}
          <span className="font-medium text-foreground tabular-nums">{formatRange(estimate)}</span>
        </p>
      </section>

      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              {
                id: "site",
                title: "Arrange a site measurement",
                text: "A technician measures for you.",
                Icon: CalendarCheck,
              },
              {
                id: "dimensions",
                title: "Enter dimensions",
                text: "Takes about a minute.",
                Icon: Ruler,
              },
            ] as const
          ).map(({ id, title, text, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={method === id}
              onClick={() => {
                setMethod(id);
                setStep(1);
                setError(null);
              }}
              className={cn(
                "rounded-xl border bg-card p-4 text-left transition-all",
                method === id
                  ? "border-primary bg-primary text-primary-foreground [&_svg]:text-primary-foreground [&_span]:text-primary-foreground"
                  : "hover:border-foreground/40",
              )}
            >
              <Icon className="mb-3 size-5 text-clay" />
              <span className="block font-medium">{title}</span>
              <span className="block text-sm text-muted-foreground">{text}</span>
            </button>
          ))}
        </div>

        {method === "dimensions" && (
          <div className="space-y-4 rounded-xl border bg-card p-5">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Step {step} of 2
            </p>
            {step === 1 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="wallA">Longer wall (ft)</Label>
                  <Input
                    id="wallA"
                    inputMode="decimal"
                    placeholder="e.g. 10"
                    value={wallA}
                    onChange={(e) => setWallA(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wallB">Second wall (ft)</Label>
                  <Input
                    id="wallB"
                    inputMode="decimal"
                    placeholder="0 if straight"
                    value={wallB}
                    onChange={(e) => setWallB(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 sm:max-w-xs">
                <Label htmlFor="height">Ceiling height (ft)</Label>
                <Input
                  id="height"
                  inputMode="decimal"
                  placeholder="e.g. 9"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                />
                <button
                  type="button"
                  className="pt-1 text-sm text-muted-foreground underline underline-offset-4"
                  onClick={() => setStep(1)}
                >
                  Back to wall lengths
                </button>
              </div>
            )}
          </div>
        )}

        {method === "site" && (
          <div className="space-y-6 rounded-xl border bg-card p-5">
            <fieldset className="space-y-4">
              <legend className="mb-1 text-sm font-semibold">Your details</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {field("name", "Full name", { autoComplete: "name" }, "sm:col-span-2")}
                {field("phone", "Mobile number", {
                  type: "tel",
                  inputMode: "tel",
                  autoComplete: "tel-national",
                  placeholder: "10-digit mobile",
                  maxLength: 14,
                })}
                {field("email", "Email (optional)", {
                  type: "email",
                  autoComplete: "email",
                  placeholder: "For your visit confirmation",
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="mb-1 text-sm font-semibold">Site address</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {field(
                  "flat",
                  "Flat / house no., building",
                  { autoComplete: "address-line1", placeholder: "e.g. B-402, Green Meadows" },
                  "sm:col-span-2",
                )}
                {field(
                  "street",
                  "Street / area",
                  { autoComplete: "address-line2", placeholder: "e.g. 5th Cross, HSR Layout" },
                  "sm:col-span-2",
                )}
                {field("landmark", "Landmark (optional)", { placeholder: "e.g. Near City Mall" })}
                {field("city", "City", { autoComplete: "address-level2" })}
                {field("pincode", "Pincode", {
                  inputMode: "numeric",
                  autoComplete: "postal-code",
                  maxLength: 6,
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="mb-1 text-sm font-semibold">When suits you?</legend>
              {field(
                "date",
                "Preferred date",
                { type: "date", min: dateRange.min, max: dateRange.max },
                "sm:max-w-xs",
              )}
              <div className="space-y-2">
                <p className="text-sm font-medium" id="visit-window-label">
                  Preferred time
                </p>
                <div
                  role="radiogroup"
                  aria-labelledby="visit-window-label"
                  className="flex flex-wrap gap-2"
                  id="visit-window"
                  tabIndex={-1}
                >
                  {VISIT_WINDOWS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      role="radio"
                      aria-checked={visit.window === w}
                      onClick={() => setField("window", w)}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                        visit.window === w
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-background text-foreground hover:border-foreground/40",
                      )}
                    >
                      {w}
                    </button>
                  ))}
                </div>
                {visitErrors.window && (
                  <p className="text-xs text-destructive">{visitErrors.window}</p>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                A Livspace technician will call to confirm the exact time. The visit takes about 30
                minutes.
              </p>
            </fieldset>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        {method === "dimensions" && step === 1 ? (
          <Button type="button" size="lg" className="h-12 w-full text-base" onClick={nextStep}>
            Next
          </Button>
        ) : (
          <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={!method}>
            Submit for expert review
          </Button>
        )}
      </form>
    </main>
  );
}
