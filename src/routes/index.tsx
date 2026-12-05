import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, ImagePlus, RefreshCw, Upload, X } from "lucide-react";
import { useRef, useState } from "react";

import { BeforeAfter } from "@/components/before-after";
import { Button } from "@/components/ui/button";
import { BUDGETS, LAYOUTS, SAMPLE_BEFORE, STORAGE_NEEDS, STYLES } from "@/lib/catalogue";
import { LIVE_REDESIGN } from "@/lib/features";
import { pageHead } from "@/lib/head";
import { useProject, type Photo } from "@/lib/project-store";
import { cn } from "@/lib/utils";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Your kitchen, reimagined",
      "Upload a photo of your kitchen and see what it could look like before you commit.",
    ),
  component: Index,
});

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_PHOTOS = 4;

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-card text-foreground hover:border-foreground/40",
      )}
    >
      {children}
    </button>
  );
}

function Index() {
  const { state, update, setStyle, beforeImage, generate } = useProject();
  const navigate = useNavigate();
  const uploadRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPrefs, setShowPrefs] = useState(false);

  function visualise() {
    // Start the live redesign for the visitor's own photo; the studio shows its progress.
    if (state.photos.length > 0) generate();
    void navigate({ to: "/studio" });
  }

  function readFiles(files: FileList | null): Photo[] {
    setError(null);
    const accepted: Photo[] = [];
    for (const file of Array.from(files ?? [])) {
      if (!file.type.startsWith("image/")) {
        setError(`"${file.name}" isn't a photo. Please choose a JPG, PNG or HEIC image.`);
      } else if (file.size > MAX_BYTES) {
        setError(`"${file.name}" is larger than 12 MB. Please choose a smaller photo.`);
      } else {
        accepted.push({ id: crypto.randomUUID(), url: URL.createObjectURL(file), name: file.name });
      }
    }
    return accepted;
  }

  function addPhotos(files: FileList | null) {
    const accepted = readFiles(files);
    if (accepted.length === 0) return;
    const photos = [...state.photos, ...accepted].slice(0, MAX_PHOTOS);
    if (state.photos.length + accepted.length > MAX_PHOTOS) {
      setError(`You can add up to ${MAX_PHOTOS} photos.`);
    }
    update({ photos, usingSample: false });
  }

  function replaceMain(files: FileList | null) {
    const next = readFiles(files)[0];
    if (!next) return;
    update({ photos: [next, ...state.photos.slice(1)], usingSample: false });
  }

  function removePhoto(id: string) {
    update({ photos: state.photos.filter((p) => p.id !== id) });
  }

  function photoFailed(photo: Photo) {
    removePhoto(photo.id);
    setError(`We couldn't open "${photo.name}". Please try a different photo.`);
  }

  const started = state.photos.length > 0 || state.usingSample;
  const errorBox = error && (
    <p
      role="alert"
      className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
    >
      {error}
    </p>
  );
  const inputs = (
    <>
      <input
        ref={uploadRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        aria-label="Choose kitchen photos"
        tabIndex={-1}
        onChange={(e) => {
          addPhotos(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        aria-label="Take a kitchen photo"
        tabIndex={-1}
        onChange={(e) => {
          addPhotos(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={replaceRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Replace main photo"
        tabIndex={-1}
        onChange={(e) => {
          replaceMain(e.target.files);
          e.target.value = "";
        }}
      />
    </>
  );

  if (!started) {
    return (
      <main className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 lg:grid-cols-[5fr_6fr] lg:py-20">
        {inputs}
        <div className="space-y-6">
          <h1 className="text-4xl font-semibold text-balance sm:text-6xl">
            Your kitchen, reimagined.
          </h1>
          <p className="max-w-md text-lg text-muted-foreground">
            See what your kitchen could look like before you commit.
          </p>
          {LIVE_REDESIGN ? (
            <div className="space-y-3 pt-2">
              <Button
                size="lg"
                className="h-12 w-full text-base sm:w-auto"
                onClick={() => uploadRef.current?.click()}
              >
                <Upload /> Upload kitchen photo
              </Button>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                  onClick={() => cameraRef.current?.click()}
                >
                  <Camera className="size-4" /> Take a photo
                </button>
                <button
                  type="button"
                  className="underline-offset-4 hover:underline"
                  onClick={() => update({ usingSample: true })}
                >
                  Explore a sample kitchen
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              <Button
                size="lg"
                className="h-12 w-full text-base sm:w-auto"
                onClick={() => update({ usingSample: true })}
              >
                Explore the sample kitchen
              </Button>
              <p className="text-sm text-muted-foreground">
                This prototype uses a sample kitchen photo.
              </p>
            </div>
          )}
          {errorBox}
          <p className="text-sm text-muted-foreground">No measurements needed to start.</p>
        </div>
        <figure className="space-y-2">
          <BeforeAfter
            before={SAMPLE_BEFORE}
            after={STYLES[0]?.image ?? SAMPLE_BEFORE}
            afterAlt="Sample kitchen redesigned in a modern style"
            priority
          />
          <figcaption className="text-xs text-muted-foreground">
            Sample kitchen. Drag to compare. Design concept, not a construction-ready plan.
          </figcaption>
        </figure>
        <ol className="grid gap-6 border-t pt-8 sm:grid-cols-3 lg:col-span-2">
          {["Visualise your kitchen.", "Understand the cost.", "Know what happens next."].map(
            (line, i) => (
              <li key={line} className="flex items-baseline gap-3">
                <span className="text-sm text-clay tabular-nums">0{i + 1}</span>
                <span className="text-lg font-medium">{line}</span>
              </li>
            ),
          )}
        </ol>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-8">
      {inputs}
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold">Your kitchen</h1>
        <p className="text-muted-foreground">
          {!LIVE_REDESIGN || (state.usingSample && state.photos.length === 0)
            ? "You're exploring our sample kitchen."
            : "Looks good. Add another angle if you have one."}
        </p>
      </div>

      <div className="relative overflow-hidden rounded-xl bg-muted shadow-soft">
        <img
          src={beforeImage}
          alt={LIVE_REDESIGN ? "Your kitchen photo" : "Sample kitchen photo"}
          width={1536}
          height={1024}
          fetchPriority="high"
          className="aspect-[3/2] w-full object-cover"
          onError={() => {
            const main = state.photos[0];
            if (main) photoFailed(main);
          }}
        />
        <div className={cn("absolute right-3 bottom-3 flex gap-2", !LIVE_REDESIGN && "hidden")}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => (state.photos.length > 0 ? replaceRef : uploadRef).current?.click()}
          >
            <RefreshCw /> {state.photos.length > 0 ? "Replace photo" : "Use my own photo"}
          </Button>
        </div>
      </div>

      {LIVE_REDESIGN && state.photos.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {state.photos.slice(1).map((photo) => (
            <li key={photo.id} className="relative">
              <img
                src={photo.url}
                alt={`Extra angle: ${photo.name}`}
                className="size-20 rounded-lg object-cover"
                onError={() => photoFailed(photo)}
              />
              <button
                type="button"
                aria-label={`Remove ${photo.name}`}
                onClick={() => removePhoto(photo.id)}
                className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border bg-background"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
          {state.photos.length < MAX_PHOTOS && (
            <li>
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-xs text-muted-foreground hover:border-foreground/40"
              >
                <ImagePlus className="size-4" /> Add angle
              </button>
            </li>
          )}
        </ul>
      )}

      {errorBox}

      <section className="rounded-xl border bg-card">
        <button
          type="button"
          aria-expanded={showPrefs}
          onClick={() => setShowPrefs((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-medium"
        >
          Add preferences <span className="font-normal text-muted-foreground">Optional</span>
        </button>
        {showPrefs && (
          <div className="space-y-5 border-t px-4 py-4">
            <fieldset className="space-y-2">
              <legend className="text-sm text-muted-foreground">Kitchen type</legend>
              <div className="flex flex-wrap gap-2">
                {LAYOUTS.map((l) => (
                  <Chip
                    key={l.id}
                    selected={state.layout === l.id}
                    onClick={() => update({ layout: state.layout === l.id ? null : l.id })}
                  >
                    {l.name}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm text-muted-foreground">Budget</legend>
              <div className="flex flex-wrap gap-2">
                {BUDGETS.map((b) => (
                  <Chip
                    key={b.id}
                    selected={state.budget === b.id}
                    onClick={() => update({ budget: state.budget === b.id ? null : b.id })}
                  >
                    {b.name}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm text-muted-foreground">Style</legend>
              <div className="flex flex-wrap gap-2">
                {STYLES.map((s) => (
                  <Chip key={s.id} selected={state.styleId === s.id} onClick={() => setStyle(s.id)}>
                    {s.name}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm text-muted-foreground">Storage needs</legend>
              <div className="flex flex-wrap gap-2">
                {STORAGE_NEEDS.map((need) => {
                  const on = state.storage.includes(need);
                  return (
                    <Chip
                      key={need}
                      selected={on}
                      onClick={() =>
                        update({
                          storage: on
                            ? state.storage.filter((n) => n !== need)
                            : [...state.storage, need],
                        })
                      }
                    >
                      {need}
                    </Chip>
                  );
                })}
              </div>
            </fieldset>
          </div>
        )}
      </section>

      <div className="space-y-3">
        <Button size="lg" className="h-12 w-full text-base" onClick={visualise}>
          {LIVE_REDESIGN ? "Visualise my kitchen" : "Visualise this kitchen"}
        </Button>
        {LIVE_REDESIGN && state.photos.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Your photo is sent to Google Gemini to create the design concept. It usually takes 10–20
            seconds.
          </p>
        )}
      </div>
    </main>
  );
}
