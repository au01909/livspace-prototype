import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const render = vi.fn();
vi.mock("@/lib/features", () => ({ LIVE_REDESIGN: false }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => render }));
vi.mock("@/lib/visualise.functions", () => ({ renderKitchen: {} }));

const { STYLES, SAMPLE_BEFORE } = await import("@/lib/catalogue");
const { ProjectProvider, useProject, closestSample } = await import("@/lib/project-store");

const wrapper = ({ children }: { children: ReactNode }) => (
  <ProjectProvider>{children}</ProjectProvider>
);
const imageOf = (id: string) => STYLES.find((s) => s.id === id)?.image;

describe("sample-only prototype", () => {
  it("shows the preset concept when the choices match a style exactly", () => {
    const wood = STYLES.find((s) => s.id === "wood")!;
    expect(closestSample("wood", wood.materials)).toMatchObject({
      style: { id: "wood" },
      exact: true,
    });
  });

  it("switches the after-image to the closest sample as materials change", () => {
    const { result } = renderHook(() => useProject(), { wrapper });
    expect(result.current.design.image).toBe(imageOf("modern"));

    // Modern is olive/quartz/subway/steel. Oak + sintered stone + slab + brass is the Warm wood set.
    act(() => {
      result.current.setMaterial("cabinet", "oak");
      result.current.setMaterial("counter", "marble");
      result.current.setMaterial("splash", "slab");
      result.current.setMaterial("handle", "brass");
      result.current.redesignSoon();
      result.current.generate();
    });
    expect(result.current.design).toMatchObject({
      image: imageOf("wood"),
      shownStyleId: "wood",
      exact: true,
      upToDate: true,
      source: "sample",
    });
    expect(result.current.state.styleId).toBe("modern");
    expect(render).not.toHaveBeenCalled();
  });

  it("marks a partial match as the closest sample", () => {
    const { result } = renderHook(() => useProject(), { wrapper });
    act(() => result.current.setMaterial("cabinet", "white"));
    // white/quartz/subway/steel is exactly the Minimal set.
    expect(result.current.design).toMatchObject({ shownStyleId: "minimal", exact: true });

    act(() => result.current.setMaterial("handle", "black"));
    // Minimal still shares 3 of the 4 materials, so it stays the closest sample.
    expect(result.current.design).toMatchObject({ shownStyleId: "minimal", exact: false });
  });

  it("breaks a tie in favour of the selected style", () => {
    // oak/quartz/subway/steel shares 3 materials with both Modern and Minimal.
    expect(
      closestSample("minimal", {
        cabinet: "oak",
        counter: "quartz",
        splash: "subway",
        handle: "steel",
      }).style.id,
    ).toBe("minimal");
    expect(
      closestSample("modern", {
        cabinet: "oak",
        counter: "quartz",
        splash: "subway",
        handle: "steel",
      }).style.id,
    ).toBe("modern");
  });

  it("always uses the sample kitchen as the before photo", () => {
    const { result } = renderHook(() => useProject(), { wrapper });
    act(() => result.current.update({ photos: [{ id: "p", url: "blob:mine", name: "mine.jpg" }] }));
    expect(result.current.beforeImage).toBe(SAMPLE_BEFORE);
  });
});
