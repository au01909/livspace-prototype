import { useServerFn } from "@tanstack/react-start";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  CATEGORIES,
  PACKAGES,
  SAMPLE_BEFORE,
  STYLES,
  type BudgetId,
  type CategoryId,
  type LayoutId,
  type Materials,
  type PackageId,
  type StyleId,
} from "./catalogue";
import { LIVE_REDESIGN } from "./features";
import { base64ToObjectUrl, toJpegBase64 } from "./photo";
import { estimate, type Dimensions, type Estimate } from "./pricing";
import { renderKitchen } from "./visualise.functions";

export type Photo = { id: string; url: string; name: string };
export type Measurement =
  | { method: "site"; slot: string; pincode: string; phone: string }
  | { method: "dimensions"; dimensions: Dimensions };

export type ProjectState = {
  photos: Photo[];
  usingSample: boolean;
  layout: LayoutId | null;
  budget: BudgetId | null;
  storage: string[];
  styleId: StyleId;
  materials: Materials;
  packageId: PackageId | null;
  measurement: Measurement | null;
  /** draft: nothing submitted. pending: awaiting review. reviewed: an employee has reviewed it. */
  review: "draft" | "pending" | "reviewed";
  decision: "none" | "approved" | "change-requested";
  changeNote: string;
  approvedAt: string | null;
  /** AI redesigns already made this visit, keyed by photo + style + materials. */
  renders: Record<string, string>;
  lastRender: { sourceId: string; url: string } | null;
};

export type RenderProblem = "unavailable" | "busy" | "failed";

export type Design = {
  /** null when the visitor's own photo has not been redesigned yet. */
  image: string | null;
  /** false when the picture does not match the current style and materials. */
  upToDate: boolean;
  source: "ai" | "sample";
  /** Sample mode only: true when the sample picture shows every chosen material exactly. */
  exact: boolean;
  /** Sample mode only: the style whose concept picture is shown. */
  shownStyleId: StyleId;
};

/**
 * Sample concept that best matches the choices: most materials in common, ties go to the
 * selected style. Used when live redesigns are off.
 */
export function closestSample(styleId: StyleId, materials: Materials) {
  let best = STYLES.find((s) => s.id === styleId) ?? STYLES[0];
  let bestScore = -1;
  for (const s of STYLES) {
    const score =
      CATEGORIES.filter((c) => s.materials[c.id] === materials[c.id]).length +
      (s.id === styleId ? 0.5 : 0);
    if (score > bestScore) {
      best = s;
      bestScore = score;
    }
  }
  if (!best) throw new Error("Catalogue has no styles");
  const exact = CATEGORIES.every((c) => best.materials[c.id] === materials[c.id]);
  return { style: best, exact };
}

const initial: ProjectState = {
  photos: [],
  usingSample: false,
  layout: null,
  budget: null,
  storage: [],
  styleId: "modern",
  materials: STYLES[0]?.materials ?? {
    cabinet: "white",
    counter: "granite",
    splash: "subway",
    handle: "steel",
  },
  packageId: null,
  measurement: null,
  review: "draft",
  decision: "none",
  changeNote: "",
  approvedAt: null,
  renders: {},
  lastRender: null,
};

/** Pause after a material click before redesigning, so tapping through swatches makes one request. */
const AUTO_REDESIGN_DELAY_MS = 700;

const sourceIdOf = (s: ProjectState) => s.photos[0]?.id ?? "sample";
/** The sample kitchen in an untouched preset style already has a ready-made concept image. */
const showsSamplePreset = (s: ProjectState) => {
  if (sourceIdOf(s) !== "sample") return false;
  const style = STYLES.find((x) => x.id === s.styleId);
  return !!style && CATEGORIES.every((c) => style.materials[c.id] === s.materials[c.id]);
};
const renderKeyOf = (s: ProjectState) => {
  const m = s.materials;
  return `${sourceIdOf(s)}|${s.styleId}|${m.cabinet},${m.counter},${m.splash},${m.handle}`;
};

type Store = {
  state: ProjectState;
  update: (patch: Partial<ProjectState>) => void;
  setStyle: (id: StyleId) => void;
  setMaterial: (category: CategoryId, optionId: string) => void;
  selectPackage: (id: PackageId) => void;
  beforeImage: string;
  estimate: Estimate;
  design: Design;
  /** Redesigns the current photo with the current choices. Call only from a visitor's click. */
  generate: () => void;
  /**
   * Call from a visitor's click that changes style or materials, right after the setter.
   * Redesigns shortly afterwards so the "after" picture follows the newest choices.
   */
  redesignSoon: () => void;
  rendering: boolean;
  renderProblem: RenderProblem | null;
};

const Ctx = createContext<Store | null>(null);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);

  const update = useCallback(
    (patch: Partial<ProjectState>) => setState((s) => ({ ...s, ...patch })),
    [],
  );
  const setStyle = useCallback((id: StyleId) => {
    const style = STYLES.find((s) => s.id === id);
    if (style)
      setState((s) => ({ ...s, styleId: id, materials: style.materials, packageId: null }));
  }, []);
  const setMaterial = useCallback((category: CategoryId, optionId: string) => {
    setState((s) => ({
      ...s,
      materials: { ...s.materials, [category]: optionId },
      packageId: null,
    }));
  }, []);
  const selectPackage = useCallback((id: PackageId) => {
    const pkg = PACKAGES.find((p) => p.id === id);
    if (pkg) {
      setState((s) => ({ ...s, packageId: id, styleId: pkg.styleId, materials: pkg.materials }));
    }
  }, []);

  // Lives here, not in a screen, so a redesign survives moving between steps and never starts twice.
  const [rendering, setRendering] = useState(false);
  const [renderProblem, setRenderProblem] = useState<RenderProblem | null>(null);
  const latest = useRef(state);
  latest.current = state;
  const busy = useRef(false);
  /** The visitor changed their choices while a redesign was running: redo it with the newest choices. */
  const again = useRef(false);
  /** Set when the key is missing or rejected, so material clicks stop re-trying until a manual retry. */
  const autoOff = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const render = useServerFn(renderKitchen);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const generate = useCallback(() => {
    if (!LIVE_REDESIGN) return;
    const snapshot = latest.current;
    const key = renderKeyOf(snapshot);
    if (snapshot.renders[key] || showsSamplePreset(snapshot)) return;
    if (busy.current) {
      again.current = true;
      return;
    }
    const sourceId = sourceIdOf(snapshot);
    busy.current = true;
    again.current = false;
    autoOff.current = false;
    setRendering(true);
    setRenderProblem(null);
    void (async () => {
      let ok = false;
      try {
        const image = await toJpegBase64(snapshot.photos[0]?.url ?? SAMPLE_BEFORE);
        const result = await render({
          data: { image, styleId: snapshot.styleId, materials: snapshot.materials },
        });
        if (!result.ok) {
          if (result.reason === "unavailable") autoOff.current = true;
          setRenderProblem(result.reason);
          return;
        }
        const url = await base64ToObjectUrl(result.data, result.mimeType);
        setState((s) => ({
          ...s,
          renders: { ...s.renders, [key]: url },
          lastRender: { sourceId, url },
        }));
        ok = true;
      } catch (error) {
        console.error(error);
        setRenderProblem("failed");
      } finally {
        busy.current = false;
        const rerun = ok && again.current && renderKeyOf(latest.current) !== key;
        again.current = false;
        if (rerun) generate();
        else setRendering(false);
      }
    })();
  }, [render]);

  const redesignSoon = useCallback(() => {
    if (!LIVE_REDESIGN || autoOff.current) return;
    if (timer.current) clearTimeout(timer.current);
    // Runs after React has applied the click's selection, and folds quick successive clicks into one request.
    timer.current = setTimeout(() => {
      timer.current = null;
      generate();
    }, AUTO_REDESIGN_DELAY_MS);
  }, [generate]);

  const value = useMemo<Store>(() => {
    const sourceId = sourceIdOf(state);
    const renderKey = renderKeyOf(state);
    const style = STYLES.find((s) => s.id === state.styleId);
    const matchesPreset =
      !!style && CATEGORIES.every((c) => style.materials[c.id] === state.materials[c.id]);
    const exact = state.renders[renderKey];
    const stale = state.lastRender?.sourceId === sourceId ? state.lastRender.url : null;
    const base = { exact: true, shownStyleId: state.styleId };
    let design: Design;
    if (!LIVE_REDESIGN) {
      const closest = closestSample(state.styleId, state.materials);
      design = {
        image: closest.style.image,
        upToDate: true,
        source: "sample",
        exact: closest.exact,
        shownStyleId: closest.style.id,
      };
    } else if (exact) design = { ...base, image: exact, upToDate: true, source: "ai" };
    else if (sourceId === "sample" && matchesPreset && style) {
      design = { ...base, image: style.image, upToDate: true, source: "sample" };
    } else if (stale) design = { ...base, image: stale, upToDate: false, source: "ai" };
    else if (sourceId === "sample") {
      design = { ...base, image: style?.image ?? null, upToDate: false, source: "sample" };
    } else design = { ...base, image: null, upToDate: false, source: "ai" };

    const dimensions =
      state.measurement?.method === "dimensions" ? state.measurement.dimensions : null;
    return {
      state,
      update,
      setStyle,
      setMaterial,
      selectPackage,
      beforeImage: (LIVE_REDESIGN && state.photos[0]?.url) || SAMPLE_BEFORE,
      design,
      generate,
      redesignSoon,
      rendering,
      renderProblem,
      estimate: estimate({
        materials: state.materials,
        layout: state.layout,
        dimensions,
        packageId: state.packageId,
      }),
    };
  }, [
    state,
    update,
    setStyle,
    setMaterial,
    selectPackage,
    generate,
    redesignSoon,
    rendering,
    renderProblem,
  ]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProject(): Store {
  const store = useContext(Ctx);
  if (!store) throw new Error("useProject must be used inside ProjectProvider");
  return store;
}
