import { createFileRoute, Link } from "@tanstack/react-router";
import { addDays, format } from "date-fns";
import { Check } from "lucide-react";

import { BackLink, DemoNote } from "@/components/site-header";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { MILESTONES } from "@/lib/catalogue";
import { pageHead } from "@/lib/head";
import { useProject } from "@/lib/project-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/timeline")({
  head: () =>
    pageHead("Project timeline", "Follow each step from design approval to handover of your new kitchen."),
  component: Timeline,
});

type Status = "Completed" | "In progress" | "Upcoming";

function Timeline() {
  const { state } = useProject();
  const approved = state.decision === "approved" && state.approvedAt !== null;
  const start = state.approvedAt ? new Date(state.approvedAt) : null;
  const totalDays = MILESTONES.reduce((sum, m) => sum + m.days, 0);

  let elapsed = 0;
  const rows = MILESTONES.map((m, i) => {
    elapsed += m.days;
    const status: Status = !approved ? "Upcoming" : i === 0 ? "Completed" : i === 1 ? "In progress" : "Upcoming";
    const date = approved && start ? format(addDays(start, elapsed), "d MMM yyyy") : null;
    return { ...m, status, date, offset: elapsed };
  });

  return (
    <main className="mx-auto max-w-3xl space-y-7 px-5 py-8">
      <div className="space-y-2">
        <BackLink to="/proposal">Proposal</BackLink>
        <h1 className="text-3xl font-semibold sm:text-4xl">From design to your dream kitchen.</h1>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <p className="text-sm text-muted-foreground">Estimated completion</p>
        <p className="text-4xl font-semibold" data-testid="completion">
          {approved && start ? format(addDays(start, totalDays), "d MMMM yyyy") : `About ${Math.round(totalDays / 7)} weeks after approval`}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {approved
            ? "Estimated, not guaranteed. Dates firm up as each step is confirmed."
            : "Dates are set once you approve your proposal. Every project's schedule is different."}
        </p>
        {!approved && (
          <Button asChild variant="outline" className="mt-4">
            <Link to="/proposal">Go to proposal</Link>
          </Button>
        )}
      </div>

      <DemoNote>Sample sequence and durations. Your actual schedule is set for your project.</DemoNote>

      <Accordion type="multiple" asChild>
        <ol className="relative">
          {rows.map((row, i) => (
            <AccordionItem key={row.title} value={row.title} asChild className="border-b-0">
              <li className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
                {i < rows.length - 1 && (
                  <span
                    aria-hidden
                    className={cn("absolute top-8 bottom-0 left-[0.9375rem] w-px", row.status === "Completed" ? "bg-success" : "bg-border")}
                  />
                )}
                <span
                  className={cn(
                    "relative mt-3.5 flex size-8 items-center justify-center rounded-full border text-xs font-medium tabular-nums",
                    row.status === "Completed" && "border-success bg-success text-primary-foreground",
                    row.status === "In progress" && "border-clay bg-clay-soft text-clay",
                    row.status === "Upcoming" && "bg-background text-muted-foreground",
                  )}
                >
                  {row.status === "Completed" ? <Check className="size-4" /> : i + 1}
                </span>
                <div className="min-w-0 border-b">
                  <AccordionTrigger className="gap-3 py-4 hover:no-underline">
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-medium">{row.title}</span>
                      <span className="block font-normal text-muted-foreground">{row.summary}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-medium",
                            row.status === "Completed" && "bg-success/10 text-success",
                            row.status === "In progress" && "bg-clay-soft text-clay",
                            row.status === "Upcoming" && "bg-muted text-muted-foreground",
                          )}
                        >
                          {row.status}
                        </span>
                        <span className="text-muted-foreground">
                          {row.date
                            ? row.status === "Completed"
                              ? `Confirmed ${row.date}`
                              : `Estimated ${row.date}`
                            : row.offset === 0
                              ? "Starts the schedule"
                              : `About day ${row.offset}`}
                        </span>
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{row.detail}</AccordionContent>
                </div>
              </li>
            </AccordionItem>
          ))}
        </ol>
      </Accordion>
    </main>
  );
}
