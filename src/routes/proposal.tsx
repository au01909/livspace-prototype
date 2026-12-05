import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, MessageSquare, Phone } from "lucide-react";
import { useState } from "react";

import { DesignSummary } from "@/components/design-summary";
import { BackLink, DemoNote } from "@/components/site-header";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MILESTONES, SAMPLE_TERMS, STYLES } from "@/lib/catalogue";
import { pageHead } from "@/lib/head";
import { formatInr, formatRange } from "@/lib/pricing";
import { useProject } from "@/lib/project-store";

export const Route = createFileRoute("/proposal")({
  head: () =>
    pageHead(
      "Your proposal",
      "See your reviewed kitchen proposal with confirmed price, scope and terms.",
    ),
  component: Proposal,
});

function Proposal() {
  const { state, update, estimate, design, finalImage, beforeImage } = useProject();
  const [panel, setPanel] = useState<"change" | "expert" | null>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState(false);
  const style = STYLES.find((s) => s.id === state.styleId);
  const totalDays = MILESTONES.reduce((sum, m) => sum + m.days, 0);

  if (state.review === "draft") {
    return (
      <main className="mx-auto max-w-2xl space-y-4 px-5 py-16 text-center">
        <h1 className="text-3xl font-semibold">No proposal yet</h1>
        <p className="text-muted-foreground">
          Submit your kitchen for expert review and your proposal will appear here.
        </p>
        <Button asChild size="lg">
          <Link to="/confirm">Confirm your kitchen</Link>
        </Button>
      </main>
    );
  }

  if (state.review === "pending") {
    return (
      <main className="mx-auto max-w-3xl space-y-6 px-5 py-8">
        <div className="space-y-3 rounded-xl border bg-card p-6" role="status">
          <span className="inline-flex items-center gap-2 rounded-full bg-clay-soft px-3 py-1 text-sm font-medium">
            <Clock className="size-4 text-clay" /> Awaiting Livspace review
          </span>
          <h1 className="text-3xl font-semibold">Your proposal is being prepared.</h1>
          <p className="text-muted-foreground">
            {state.decision === "change-requested"
              ? "Your change request has been added. The proposal will be reviewed again."
              : "An expert is checking your design, measurements and scope."}{" "}
            Nothing here is confirmed yet.
          </p>
          <p className="text-sm">
            Indicative estimate:{" "}
            <span className="font-medium tabular-nums">{formatRange(estimate)}</span>
          </p>
          {state.decision === "change-requested" && state.changeNote && (
            <p className="rounded-md bg-muted px-3 py-2 text-sm">Your note: "{state.changeNote}"</p>
          )}
        </div>
        <DesignSummary />
        <div className="space-y-3 rounded-xl border border-dashed p-5">
          <DemoNote>
            No Livspace employee is connected to this prototype. Use the button below to preview the
            reviewed proposal screen with sample figures.
          </DemoNote>
          <Button
            variant="outline"
            onClick={() => update({ review: "reviewed", decision: "none" })}
          >
            Simulate completed review
          </Button>
        </div>
      </main>
    );
  }

  const approved = state.decision === "approved";

  return (
    <main className="mx-auto max-w-4xl space-y-7 px-5 py-8">
      <div className="space-y-2">
        <BackLink to="/confirm">Confirm</BackLink>
        <h1 className="text-3xl font-semibold sm:text-4xl">Your kitchen plan is ready.</h1>
        <DemoNote>
          Simulated review with sample figures. This is not an actual Livspace quote and no employee
          has approved it.
        </DemoNote>
      </div>

      <div className="grid gap-5 md:grid-cols-[3fr_2fr]">
        <img
          src={finalImage ?? beforeImage}
          alt={`Final ${style?.name ?? ""} design preview`}
          width={1536}
          height={1024}
          fetchPriority="high"
          className="aspect-[3/2] w-full rounded-xl object-cover shadow-soft"
        />
        <div className="flex flex-col justify-center gap-2 rounded-xl border bg-card p-6">
          <p className="text-sm text-muted-foreground">Confirmed total · sample</p>
          <p className="text-4xl font-semibold tabular-nums" data-testid="confirmed-total">
            {estimate.total === null ? "Pending" : formatInr(estimate.total)}
          </p>
          <p className="text-sm text-muted-foreground">
            {style?.name} design · about {Math.round(totalDays / 7)} weeks from approval
          </p>
        </div>
      </div>

      <Accordion type="multiple" className="rounded-xl border bg-card px-5">
        <AccordionItem value="scope">
          <AccordionTrigger className="text-base hover:no-underline">
            Itemised scope and materials
          </AccordionTrigger>
          <AccordionContent>
            <dl className="divide-y">
              {estimate.lines.map((line) => (
                <div key={line.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-2.5">
                  <dt className="min-w-0">
                    <span className="block font-medium">{line.label}</span>
                    <span className="block truncate text-muted-foreground">{line.detail}</span>
                  </dt>
                  <dd className="tabular-nums">{formatInr(line.amount)}</dd>
                </div>
              ))}
            </dl>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="services">
          <AccordionTrigger className="text-base hover:no-underline">
            Included services and exclusions
          </AccordionTrigger>
          <AccordionContent className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="mb-2 font-medium">Included</p>
              <ul className="space-y-1.5">
                {SAMPLE_TERMS.services.map((s) => (
                  <li key={s} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" /> {s}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 font-medium">Not included</p>
              <ul className="space-y-1.5 text-muted-foreground">
                {SAMPLE_TERMS.exclusions.map((s) => (
                  <li key={s}>– {s}</li>
                ))}
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="duration">
          <AccordionTrigger className="text-base hover:no-underline">
            Estimated project duration
          </AccordionTrigger>
          <AccordionContent className="space-y-2">
            <p>
              About {Math.round(totalDays / 7)} weeks ({totalDays} days) from approval to handover.
              Dates are estimates until each step is confirmed.
            </p>
            <Link to="/timeline" className="underline underline-offset-4">
              See the step-by-step timeline
            </Link>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="warranty">
          <AccordionTrigger className="text-base hover:no-underline">
            Warranty details and terms
          </AccordionTrigger>
          <AccordionContent>
            <ul className="space-y-1.5">
              {SAMPLE_TERMS.warranty.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="payments" className="border-b-0">
          <AccordionTrigger className="text-base hover:no-underline">
            Payment milestones
          </AccordionTrigger>
          <AccordionContent>
            <dl className="divide-y">
              {SAMPLE_TERMS.payments.map((p) => (
                <div key={p.label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-2.5">
                  <dt>
                    {p.label} <span className="text-muted-foreground">· {p.share}%</span>
                  </dt>
                  <dd className="tabular-nums">
                    {formatInr(
                      estimate.total === null ? null : Math.round((estimate.total * p.share) / 100),
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {approved ? (
        <div className="space-y-3 rounded-xl border border-success/40 bg-card p-6" role="status">
          <p className="inline-flex items-center gap-2 font-medium">
            <Check className="size-5 text-success" /> Proposal approved
          </p>
          <p className="text-muted-foreground">
            Next, we verify measurements on site. Here's what happens from here.
          </p>
          <Button asChild size="lg">
            <Link to="/timeline">View project timeline</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
            <Button
              size="lg"
              className="h-12 text-base"
              onClick={() => update({ decision: "approved", approvedAt: new Date().toISOString() })}
            >
              Approve proposal
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12"
              aria-expanded={panel === "change"}
              onClick={() => setPanel(panel === "change" ? null : "change")}
            >
              <MessageSquare /> Request a change
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12"
              aria-expanded={panel === "expert"}
              onClick={() => setPanel(panel === "expert" ? null : "expert")}
            >
              <Phone /> Speak to an expert
            </Button>
          </div>

          {panel === "change" && (
            <form
              className="space-y-3 rounded-xl border bg-card p-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (note.trim().length < 3) return setNoteError(true);
                update({
                  review: "pending",
                  decision: "change-requested",
                  changeNote: note.trim(),
                });
                window.scrollTo({ top: 0 });
              }}
            >
              <label htmlFor="change" className="block font-medium">
                What would you like to change?
              </label>
              <Textarea
                id="change"
                rows={3}
                maxLength={500}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setNoteError(false);
                }}
              />
              {noteError && (
                <p role="alert" className="text-sm text-destructive">
                  Tell us briefly what to change.
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                Your proposal goes back for review after a change.
              </p>
              <Button type="submit">Send change request</Button>
            </form>
          )}

          {panel === "expert" && (
            <div className="space-y-2 rounded-xl border bg-card p-5" role="status">
              <p className="font-medium">Callback requested</p>
              <p className="text-muted-foreground">
                A design expert would call you to walk through this proposal.
              </p>
              <DemoNote>No call is actually scheduled from this prototype.</DemoNote>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
