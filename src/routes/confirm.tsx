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
import { useProject, type Measurement } from "@/lib/project-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/confirm")({
  head: () =>
    pageHead("Confirm your kitchen", "Share measurements or book a site visit so an expert can confirm your design and price."),
  component: Confirm,
});

const SLOTS = ["Weekday morning", "Weekday evening", "Weekend"];
type Method = "site" | "dimensions";

function Confirm() {
  const { state, update, estimate } = useProject();
  const saved = state.measurement;
  const [editing, setEditing] = useState(state.review === "draft");
  const [method, setMethod] = useState<Method | null>(saved?.method ?? null);
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const [wallA, setWallA] = useState(saved?.method === "dimensions" ? String(saved.dimensions.wallA) : "");
  const [wallB, setWallB] = useState(saved?.method === "dimensions" ? String(saved.dimensions.wallB) : "");
  const [height, setHeight] = useState(saved?.method === "dimensions" ? String(saved.dimensions.height) : "");
  const [slot, setSlot] = useState(saved?.method === "site" ? saved.slot : "");
  const [pincode, setPincode] = useState(saved?.method === "site" ? saved.pincode : "");
  const [phone, setPhone] = useState(saved?.method === "site" ? saved.phone : "");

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
      if (!slot) return setError("Choose when a visit suits you.");
      if (!/^\d{6}$/.test(pincode)) return setError("Enter a 6-digit pincode.");
      if (!/^\d{10}$/.test(phone)) return setError("Enter a 10-digit mobile number.");
      measurement = { method: "site", slot, pincode, phone };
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
            {state.review === "pending" ? "Thanks. Your kitchen is with our experts." : "Your proposal has been reviewed."}
          </h1>
          <p className="text-muted-foreground">
            {saved?.method === "site"
              ? `Site measurement requested: ${saved.slot.toLowerCase()}, pincode ${saved.pincode}.`
              : saved?.method === "dimensions"
                ? `Dimensions shared: ${saved.dimensions.wallA} ft × ${saved.dimensions.wallB} ft, ${saved.dimensions.height} ft ceiling.`
                : null}{" "}
            {state.review === "pending" && "Your price stays an estimate until the review is complete."}
          </p>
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
        <p className="text-muted-foreground">Exact measurements help us confirm your design and price.</p>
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
          Indicative estimate: <span className="font-medium text-foreground tabular-nums">{formatRange(estimate)}</span>
        </p>
      </section>

      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              { id: "site", title: "Arrange a site measurement", text: "A technician measures for you.", Icon: CalendarCheck },
              { id: "dimensions", title: "Enter dimensions", text: "Takes about a minute.", Icon: Ruler },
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
                method === id ? "border-foreground ring-1 ring-foreground" : "hover:border-foreground/40",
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
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Step {step} of 2</p>
            {step === 1 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="wallA">Longer wall (ft)</Label>
                  <Input id="wallA" inputMode="decimal" placeholder="e.g. 10" value={wallA} onChange={(e) => setWallA(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wallB">Second wall (ft)</Label>
                  <Input id="wallB" inputMode="decimal" placeholder="0 if straight" value={wallB} onChange={(e) => setWallB(e.target.value)} />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 sm:max-w-xs">
                <Label htmlFor="height">Ceiling height (ft)</Label>
                <Input id="height" inputMode="decimal" placeholder="e.g. 9" value={height} onChange={(e) => setHeight(e.target.value)} />
                <button type="button" className="pt-1 text-sm text-muted-foreground underline underline-offset-4" onClick={() => setStep(1)}>
                  Back to wall lengths
                </button>
              </div>
            )}
          </div>
        )}

        {method === "site" && (
          <div className="space-y-4 rounded-xl border bg-card p-5">
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">When suits you?</legend>
              <div className="flex flex-wrap gap-2">
                {SLOTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={slot === s}
                    onClick={() => setSlot(s)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                      slot === s ? "border-primary bg-primary text-primary-foreground" : "hover:border-foreground/40",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pincode">Pincode</Label>
                <Input id="pincode" inputMode="numeric" maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Mobile number</Label>
                <Input id="phone" inputMode="tel" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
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
