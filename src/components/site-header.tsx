import { Link, useLocation } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

export const STEPS = [
  { to: "/", label: "Photo" },
  { to: "/studio", label: "Design" },
  { to: "/pricing", label: "Pricing" },
  { to: "/confirm", label: "Confirm" },
  { to: "/proposal", label: "Proposal" },
  { to: "/timeline", label: "Timeline" },
] as const;

export function SiteHeader() {
  const { pathname } = useLocation();
  const found = STEPS.findIndex((s) => s.to === pathname);
  const current = found === -1 ? 0 : found;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3">
        <Link to="/" className="min-w-0 truncate text-base font-semibold tracking-tight">
          Livspace <span className="font-normal text-muted-foreground">Kitchen Visualiser</span>
        </Link>
        <span className="shrink-0 text-xs text-muted-foreground md:hidden">
          Step {current + 1} of {STEPS.length}
        </span>
        <nav aria-label="Steps" className="hidden md:block">
          <ol className="flex items-center gap-1">
            {STEPS.map((step, i) => (
              <li key={step.to}>
                <Link
                  to={step.to}
                  aria-current={i === current ? "step" : undefined}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-sm transition-colors hover:bg-secondary",
                    i === current ? "bg-secondary font-medium text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span className="mr-1.5 text-xs tabular-nums opacity-60">{i + 1}</span>
                  {step.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div className="h-0.5 bg-border md:hidden">
        <div
          className="h-full bg-clay transition-all"
          style={{ width: `${((current + 1) / STEPS.length) * 100}%` }}
        />
      </div>
    </header>
  );
}

export function DemoNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex items-start gap-2 rounded-md bg-clay-soft px-3 py-2 text-xs leading-relaxed text-foreground">
      <span className="mt-px shrink-0 rounded-sm bg-clay px-1.5 py-px text-[10px] font-semibold tracking-wide text-clay-foreground uppercase">
        Demo
      </span>
      <span>{children}</span>
    </p>
  );
}

export function BackLink({ to, children }: { to: (typeof STEPS)[number]["to"]; children: string }) {
  return (
    <Link to={to} className="text-sm text-muted-foreground underline-offset-4 hover:underline">
      ← {children}
    </Link>
  );
}
