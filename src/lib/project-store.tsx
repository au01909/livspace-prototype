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
/** Contact and address details for a site measurement visit. */
export type SiteVisit = {
  name: string;
  phone: string;
  email: string;
  flat: string;
  street: string;
  landmark: string;
  city: string;
  pincode: string;
  /** yyyy-mm-dd */
  date: string;
  window: string;
};
export type Measurement =
  { method: "site"; visit: SiteVisit } | { method: "dimensions"; dimensions: Dimensions };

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
  /** Sample mode: the materials the studio preview currently shows (changes on "Update preview"). */
  previewMaterials: Materials;
};

export type RenderProblem = "unavailable" | "busy" | "failed";

export type Design = {
  /** null when the visitor's own photo has not been redesigned yet. */
  image: string | null;
  /** false when the picture does not match the current style and materials. */
  upToDate: boolean;
  source: "ai" | "sample";
};

/**
 * Sample-mode picture for a set of materials: the sample kitchen with exactly those finishes.
 * One pre-rendered image per combination lives in public/kitchen-materials (see scripts/compose_materials.py).
 */
export function materialImage(m: Materials): string {
  return `/kitchen-materials/${m.cabinet}-${m.counter}-${m.splash}-${m.handle}.webp`;
}

const sameMaterials = (a: Materials, b: Materials) => CATEGORIES.every((c) => a[c.id] === b[c.id]);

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
  previewMaterials: STYLES[0]?.materials ?? {
    cabinet: "white",
    counter: "granite",
    splash: "subway",
    handle: "steel",
  },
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
  /** Picture for the final choices, for review screens (proposal, summaries). */
  finalImage: string | null;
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
    if (!LIVE_REDESIGN) {
      // Sample mode: the picture for every combination is pre-rendered, so updating is instant.
      setState((s) => ({ ...s, previewMaterials: s.materials }));
      return;
    }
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
    let design: Design;
    if (!LIVE_REDESIGN) {
      design = {
        image: materialImage(state.previewMaterials),
        upToDate: sameMaterials(state.previewMaterials, state.materials),
        source: "sample",
      };
    } else if (exact) design = { image: exact, upToDate: true, source: "ai" };
    else if (sourceId === "sample" && matchesPreset && style) {
      design = { image: style.image, upToDate: true, source: "sample" };
    } else if (stale) design = { image: stale, upToDate: false, source: "ai" };
    else if (sourceId === "sample") {
      design = { image: style?.image ?? null, upToDate: false, source: "sample" };
    } else design = { image: null, upToDate: false, source: "ai" };
    const finalImage = LIVE_REDESIGN ? design.image : materialImage(state.materials);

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
      finalImage,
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
