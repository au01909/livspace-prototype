import { act, renderHook } from "@testing-library/react";
import { existsSync } from "node:fs";
import path from "node:path";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const render = vi.fn();
vi.mock("@/lib/features", () => ({ LIVE_REDESIGN: false }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => render }));
vi.mock("@/lib/visualise.functions", () => ({ renderKitchen: {} }));

const { CATEGORIES, SAMPLE_BEFORE } = await import("@/lib/catalogue");
const { ProjectProvider, useProject, materialImage } = await import("@/lib/project-store");

const wrapper = ({ children }: { children: ReactNode }) => (
  <ProjectProvider>{children}</ProjectProvider>
);

describe("sample-only prototype", () => {
  it("has a pre-rendered picture for every material combination", () => {
    const [cab, counter, splash, handle] = CATEGORIES.map((c) => c.options.map((o) => o.id));
    let count = 0;
    for (const c of cab ?? [])
      for (const t of counter ?? [])
        for (const s of splash ?? [])
          for (const h of handle ?? []) {
            const url = materialImage({ cabinet: c, counter: t, splash: s, handle: h });
            expect(existsSync(path.join(process.cwd(), "public", url))).toBe(true);
            count++;
          }
    expect(count).toBe(81);
  });

  it("keeps the preview until Update preview, then shows the exact materials", () => {
    const { result } = renderHook(() => useProject(), { wrapper });
    const start = result.current.design.image;
    expect(result.current.design.upToDate).toBe(true);

    act(() => {
      result.current.setMaterial("cabinet", "white");
      result.current.setMaterial("counter", "granite");
      result.current.redesignSoon();
    });
    expect(result.current.design.image).toBe(start);
    expect(result.current.design.upToDate).toBe(false);
    // Review screens always show the final choices.
    expect(result.current.finalImage).toBe("/kitchen-materials/white-granite-subway-steel.webp");

    act(() => result.current.generate());
    expect(result.current.design).toMatchObject({
      image: "/kitchen-materials/white-granite-subway-steel.webp",
      upToDate: true,
      source: "sample",
    });
    expect(render).not.toHaveBeenCalled();
  });

  it("always uses the sample kitchen as the before photo", () => {
    const { result } = renderHook(() => useProject(), { wrapper });
    act(() => result.current.update({ photos: [{ id: "p", url: "blob:mine", name: "mine.jpg" }] }));
    expect(result.current.beforeImage).toBe(SAMPLE_BEFORE);
  });
});
