import { useState } from "react";

import { cn } from "@/lib/utils";

type Props = {
  before: string;
  after: string;
  afterAlt: string;
  priority?: boolean;
  className?: string;
};

/** Drag (or use arrow keys) to wipe between the existing kitchen and the design concept. */
export function BeforeAfter({ before, after, afterAlt, priority = false, className }: Props) {
  const [pos, setPos] = useState(38);

  return (
    <div
      className={cn(
        "relative aspect-[3/2] w-full overflow-hidden rounded-xl bg-muted shadow-soft select-none",
        className,
      )}
    >
      <img
        src={after}
        alt={afterAlt}
        width={1536}
        height={1024}
        {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
        className="absolute inset-0 size-full object-cover"
      />
      <img
        src={before}
        alt="Existing kitchen"
        width={1536}
        height={1024}
        className="absolute inset-0 size-full object-cover"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      />
      <span className="absolute top-3 left-3 rounded-full bg-background/85 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur-sm">
        Before
      </span>
      <span className="absolute top-3 right-3 rounded-full bg-background/85 px-2.5 py-1 text-xs font-medium text-foreground backdrop-blur-sm">
        After
      </span>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-background"
        style={{ left: `${pos}%` }}
      >
        <span className="absolute top-1/2 left-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-background text-sm text-foreground shadow-soft">
          ↔
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Before and after slider"
        className="absolute inset-0 size-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
