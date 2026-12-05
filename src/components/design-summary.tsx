import { CATEGORIES, PACKAGES, STYLES } from "@/lib/catalogue";
import { findOption } from "@/lib/pricing";
import { useProject } from "@/lib/project-store";

/** Compact recap of the chosen design, shown wherever the user reviews their choices. */
export function DesignSummary() {
  const { state, design, finalImage, beforeImage } = useProject();
  const style = STYLES.find((s) => s.id === state.styleId);
  const pkg = PACKAGES.find((p) => p.id === state.packageId);

  return (
    <div className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <img
        src={finalImage ?? beforeImage}
        alt={design.image ? `${style?.name ?? "Selected"} design concept` : "Your kitchen photo"}
        width={1536}
        height={1024}
        className="aspect-[3/2] w-full rounded-lg object-cover"
      />
      <div className="min-w-0 space-y-3">
        <p className="font-medium">
          {style?.name}{" "}
          <span className="font-normal text-muted-foreground">
            · {pkg ? `${pkg.name} package` : "Custom selection"}
          </span>
        </p>
        <ul className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
          {CATEGORIES.map((c) => {
            const option = findOption(c.id, state.materials[c.id]);
            return (
              <li
                key={c.id}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 text-sm"
              >
                <img
                  src={option?.image}
                  alt=""
                  className="size-8 shrink-0 rounded-md object-cover"
                />
                <span className="min-w-0">
                  <span className="block text-xs text-muted-foreground">{c.label}</span>
                  <span className="block truncate">{option?.name}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
