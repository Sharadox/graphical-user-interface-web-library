import { afterEach, expect, test, vi } from "vitest";
import { releaseSharedWebGl, sharedWebGl } from "@sharadox/graphical-user-interface-web-library/chart-web-gl-context";
import { fakeWebGlContext } from "@sharadox/graphical-user-interface-web-library/test-fixture/web-gl-context";

afterEach(() => {
  releaseSharedWebGl();
  vi.restoreAllMocks();
});

test("every chart on the page shares one WebGL context, on a canvas off the page that only ever grows", () => {
  const gl = fakeWebGlContext();
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(gl as never);
  const first = sharedWebGl(300, 100)!;
  expect(first.gl).toBe(gl);
  expect(first.canvas.isConnected).toBe(false);
  expect([first.canvas.width, first.canvas.height]).toEqual([300, 100]);
  expect(getContext).toHaveBeenCalledWith("webgl", expect.objectContaining({ premultipliedAlpha: true, depth: true }));
  const second = sharedWebGl(200, 400)!;
  expect(second).toBe(first);
  expect([second.canvas.width, second.canvas.height]).toEqual([300, 400]);
  expect([sharedWebGl(500, 10)!.canvas.width, first.canvas.height]).toEqual([500, 400]);
  expect(getContext).toHaveBeenCalledOnce();
});

test("a lost context is made again on the next draw; where there is no WebGL, none", () => {
  const lost = fakeWebGlContext();
  const spy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(lost as never);
  sharedWebGl(10, 10);
  lost.isContextLost.mockReturnValue(true);
  const fresh = fakeWebGlContext();
  spy.mockReturnValue(fresh as never);
  expect(sharedWebGl(10, 10)!.gl).toBe(fresh);
  releaseSharedWebGl();
  spy.mockReturnValue(null);
  expect(sharedWebGl(10, 10)).toBeUndefined();
  // Never asked again once there is none.
  expect(sharedWebGl(10, 10)).toBeUndefined();
  expect(spy).toHaveBeenCalledTimes(3);
});
