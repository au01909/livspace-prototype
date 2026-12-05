import { useServerFn } from "@tanstack/react-start";
import {
  createContext,
  useCallback,
  useContext,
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
};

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

const sourceIdOf = (s: ProjectState) => s.photos[0]?.id ?? "sample";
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
    if (style) setState((s) => ({ ...s, styleId: id, materials: style.materials, packageId: null }));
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
  const render = useServerFn(renderKitchen);

  const generate = useCallback(() => {
    if (busy.current) return;
    const snapshot = latest.current;
    const key = renderKeyOf(snapshot);
    const sourceId = sourceIdOf(snapshot);
    busy.current = true;
    setRendering(true);
    setRenderProblem(null);
    void (async () => {
      try {
        const image = await toJpegBase64(snapshot.photos[0]?.url ?? SAMPLE_BEFORE);
        const result = await render({
          data: { image, styleId: snapshot.styleId, materials: snapshot.materials },
        });
        if (!result.ok) return setRenderProblem(result.reason);
        const url = await base64ToObjectUrl(result.data, result.mimeType);
        setState((s) => ({ ...s, renders: { ...s.renders, [key]: url }, lastRender: { sourceId, url } }));
      } catch (error) {
        console.error(error);
        setRenderProblem("failed");
      } finally {
        busy.current = false;
        setRendering(false);
      }
    })();
  }, [render]);

  const value = useMemo<Store>(() => {
    const sourceId = sourceIdOf(state);
    const renderKey = renderKeyOf(state);
    const style = STYLES.find((s) => s.id === state.styleId);
    const matchesPreset =
      !!style && CATEGORIES.every((c) => style.materials[c.id] === state.materials[c.id]);
    const exact = state.renders[renderKey];
    const stale = state.lastRender?.sourceId === sourceId ? state.lastRender.url : null;
    let design: Design;
    if (exact) design = { image: exact, upToDate: true, source: "ai" };
    else if (sourceId === "sample" && matchesPreset && style) {
      design = { image: style.image, upToDate: true, source: "sample" };
    } else if (stale) design = { image: stale, upToDate: false, source: "ai" };
    else if (sourceId === "sample") {
      design = { image: style?.image ?? null, upToDate: false, source: "sample" };
    } else design = { image: null, upToDate: false, source: "ai" };

    const dimensions = state.measurement?.method === "dimensions" ? state.measurement.dimensions : null;
    return {
      state,
      update,
      setStyle,
      setMaterial,
      selectPackage,
      beforeImage: state.photos[0]?.url ?? SAMPLE_BEFORE,
      design,
      generate,
      rendering,
      renderProblem,
      estimate: estimate({
        materials: state.materials,
        layout: state.layout,
        dimensions,
        packageId: state.packageId,
      }),
    };
  }, [state, update, setStyle, setMaterial, selectPackage, generate, rendering, renderProblem]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProject(): Store {
  const store = useContext(Ctx);
  if (!store) throw new Error("useProject must be used inside ProjectProvider");
  return store;
}
