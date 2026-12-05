import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const render = vi.fn();

vi.mock("@tanstack/react-start", () => ({ useServerFn: () => render }));
vi.mock("@/lib/features", () => ({ LIVE_REDESIGN: true }));
vi.mock("@/lib/visualise.functions", () => ({ renderKitchen: {} }));
vi.mock("@/lib/photo", () => ({
  toJpegBase64: async () => "base64",
  base64ToObjectUrl: async (data: string) => `blob:${data}`,
}));

const { ProjectProvider, useProject } = await import("@/lib/project-store");

const wrapper = ({ children }: { children: ReactNode }) => (
  <ProjectProvider>{children}</ProjectProvider>
);
const flush = () =>
  act(async () => {
    await vi.runAllTimersAsync();
  });

describe("after-preview follows material changes", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    render.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("redesigns once after quick material clicks, using the last choice", async () => {
    render.mockImplementation(async ({ data }) => ({
      ok: true,
      data: data.materials.cabinet,
      mimeType: "image/png",
    }));
    const { result } = renderHook(() => useProject(), { wrapper });

    act(() => {
      result.current.setMaterial("cabinet", "olive");
      result.current.redesignSoon();
    });
    act(() => {
      result.current.setMaterial("cabinet", "oak");
      result.current.redesignSoon();
    });
    await flush();

    expect(render).toHaveBeenCalledTimes(1);
    expect(render.mock.calls[0]?.[0].data.materials.cabinet).toBe("oak");
    expect(result.current.design).toMatchObject({
      image: "blob:oak",
      upToDate: true,
      source: "ai",
    });
  });

  it("redoes a redesign that finished after the choices changed", async () => {
    let finish: (() => void) | undefined;
    render.mockImplementation(
      ({ data }) =>
        new Promise((resolve) => {
          const done = () =>
            resolve({ ok: true, data: data.materials.counter, mimeType: "image/png" });
          if (render.mock.calls.length === 1) finish = done;
          else done();
        }),
    );
    const { result } = renderHook(() => useProject(), { wrapper });

    act(() => {
      result.current.setMaterial("counter", "granite");
      result.current.redesignSoon();
    });
    await flush();
    expect(render).toHaveBeenCalledTimes(1);

    // Visitor picks another countertop while the first picture is still being made.
    act(() => {
      result.current.setMaterial("counter", "marble");
      result.current.redesignSoon();
    });
    await flush();
    await act(async () => finish?.());
    await flush();

    expect(render).toHaveBeenCalledTimes(2);
    expect(render.mock.calls[1]?.[0].data.materials.counter).toBe("marble");
    expect(result.current.design).toMatchObject({ image: "blob:marble", upToDate: true });
    expect(result.current.rendering).toBe(false);
  });

  it("stops redesigning on clicks when the visualiser is unavailable", async () => {
    render.mockResolvedValue({ ok: false, reason: "unavailable" });
    const { result } = renderHook(() => useProject(), { wrapper });

    act(() => {
      result.current.setMaterial("splash", "slab");
      result.current.redesignSoon();
    });
    await flush();
    act(() => {
      result.current.setMaterial("splash", "zellige");
      result.current.redesignSoon();
    });
    await flush();

    expect(render).toHaveBeenCalledTimes(1);
    expect(result.current.renderProblem).toBe("unavailable");
  });
});
