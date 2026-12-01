import { afterEach, expect, test, vi } from "vitest";
import { parseColor } from "@sharadox/graphical-user-interface-web-library/chart-color";

afterEach(() => vi.restoreAllMocks());

test("the browser's computed colors, as red, green, blue and alpha from 0 to 1", () => {
  expect(parseColor("rgb(255, 0, 51)")).toEqual([1, 0, 0.2, 1]);
  expect(parseColor("rgba(255, 0, 51, 0.5)")).toEqual([1, 0, 0.2, 0.5]);
  expect(parseColor("rgb(255 0 51 / 50%)")).toEqual([1, 0, 0.2, 0.5]);
  expect(parseColor("color(srgb 1 0 0.2 / 0.25)")).toEqual([1, 0, 0.2, 0.25]);
  expect(parseColor("color(srgb 1 0 0.2)")).toEqual([1, 0, 0.2, 1]);
  expect(parseColor("transparent")).toEqual([0, 0, 0, 0]);
  expect(parseColor(" RGB(0 0 0) ")).toEqual([0, 0, 0, 1]);
});

test("any other color is drawn once in a canvas and read back; none at all where there is no canvas", () => {
  const context = {
    fillStyle: "",
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    getImageData: () => ({ data: [255, 0, 0, 128] }),
  };
  const spy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
  expect(parseColor("oklch(0.6 0.2 30)")).toEqual([1, 0, 0, 128 / 255]);
  expect(context.fillStyle).toBe("oklch(0.6 0.2 30)");
  // A wider space than sRGB too.
  expect(parseColor("color(display-p3 1 0 0)")).toEqual([1, 0, 0, 128 / 255]);
  spy.mockReturnValue(null);
  expect(parseColor("oklch(0.6 0.2 30)")).toBeUndefined();
  expect(parseColor("")).toBeUndefined();
});
