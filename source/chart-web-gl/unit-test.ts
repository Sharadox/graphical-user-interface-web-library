import { expect, test } from "vitest";
import {
  drawWebGl,
  MAXIMUM_GRADIENT_STOPS,
  releaseWebGl,
} from "@sharadox/graphical-user-interface-web-library/chart-web-gl";
import { fakeWebGlContext } from "@sharadox/graphical-user-interface-web-library/test-fixture/web-gl-context";

const context = () => fakeWebGlContext() as unknown as WebGLRenderingContext & ReturnType<typeof fakeWebGlContext>;

/** Who draws, and in how many device pixels. */
const target = { owner: {}, pixelWidth: 400, pixelHeight: 200 };

const scene = {
  width: 200,
  height: 100,
  mirrored: false,
  batches: [
    {
      mode: "triangles" as const,
      paint: { color: [1, 0, 0, 0.5] as const },
      vertices: new Float32Array([0, 0, 0, 0, 10, 0, 0, 0, 0, 10, 0, 0]),
    },
    {
      mode: "points" as const,
      stroke: { color: [0, 0, 1, 1] as const, width: 2 },
      paint: {
        color: [0, 0, 0, 0] as const,
        gradient: {
          start: { x: 0, y: 50 },
          end: { x: 200, y: 50 },
          stops: [
            { color: [1, 0, 0, 1] as const, offset: 0 },
            { color: [0, 0, 1, 1] as const, offset: 1 },
          ],
        },
      },
      vertices: new Float32Array(24),
    },
  ],
};

test("draws every batch in one program: the whole drawing cleared, blended, each mark over the ones before", () => {
  const gl = context();
  expect(drawWebGl(gl, scene, target)).toBe(true);
  expect(gl.createProgram).toHaveBeenCalledOnce();
  // Into the bottom of the shared drawing buffer, as large as the chart in device pixels.
  expect(gl.viewport).toHaveBeenCalledWith(0, 0, 400, 200);
  expect(gl.clear).toHaveBeenCalledWith(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  expect(gl.blendFunc).toHaveBeenCalledWith(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  expect(gl.depthFunc).toHaveBeenCalledWith(gl.LESS);
  expect(gl.uniform2f).toHaveBeenCalledWith({ name: "size" }, 200, 100);
  expect(gl.uniform1f).toHaveBeenCalledWith({ name: "mirrored" }, 0);
  expect(gl.drawArrays.mock.calls).toEqual([
    [gl.TRIANGLES, 0, 3],
    [gl.POINTS, 0, 6],
  ]);
  // A flat color, then a gradient along its line.
  expect(gl.uniform4f).toHaveBeenCalledWith({ name: "color" }, 1, 0, 0, 0.5);
  expect(gl.uniform1i.mock.calls.filter(([location]) => location.name === "stops")).toEqual([
    [{ name: "stops" }, 0],
    [{ name: "stops" }, 2],
  ]);
  expect(gl.uniform2f).toHaveBeenCalledWith({ name: "gradientEnd" }, 200, 50);
  const colors = gl.uniform4fv.mock.calls[0]![1] as Float32Array;
  expect(colors.length).toBe(4 * MAXIMUM_GRADIENT_STOPS);
  expect([...colors.slice(0, 8)]).toEqual([1, 0, 0, 1, 0, 0, 1, 1]);
  expect([...(gl.uniform1fv.mock.calls[0]![1] as Float32Array).slice(0, 2)]).toEqual([0, 1]);
  expect(gl.bufferData).toHaveBeenCalledWith(gl.ARRAY_BUFFER, scene.batches[0]!.vertices, gl.STATIC_DRAW);
});

test("its program is made once per context; mirrored, it says so", () => {
  const gl = context();
  drawWebGl(gl, scene, target);
  drawWebGl(gl, { ...scene, mirrored: true, batches: [] }, target);
  expect(gl.createProgram).toHaveBeenCalledOnce();
  expect(gl.uniform1f).toHaveBeenCalledWith({ name: "mirrored" }, 1);
});

test("a gradient past the stops it can hold keeps the first ones", () => {
  const gl = context();
  const stops = Array.from({ length: MAXIMUM_GRADIENT_STOPS + 3 }, (_, index) => ({
    color: [0, 0, 0, 1] as const,
    offset: index / (MAXIMUM_GRADIENT_STOPS + 2),
  }));
  const batch = {
    mode: "triangles" as const,
    paint: { ...scene.batches[1]!.paint, gradient: { ...scene.batches[1]!.paint.gradient!, stops } },
    vertices: new Float32Array(12),
  };
  drawWebGl(gl, { ...scene, batches: [batch] }, target);
  expect(gl.uniform1i).toHaveBeenCalledWith({ name: "stops" }, MAXIMUM_GRADIENT_STOPS);
});

test("shaders the card can't compile: nothing drawn, and it says so", () => {
  const gl = fakeWebGlContext({ compiles: false }) as unknown as WebGLRenderingContext &
    ReturnType<typeof fakeWebGlContext>;
  expect(drawWebGl(gl, scene, target)).toBe(false);
  expect(gl.drawArrays).not.toHaveBeenCalled();
  // And never tried again on that context.
  expect(drawWebGl(gl, scene, target)).toBe(false);
  expect(gl.createProgram).not.toHaveBeenCalled();
});

test("a program the card can't link: nothing drawn", () => {
  const gl = context();
  gl.getProgramParameter.mockReturnValue(false);
  expect(drawWebGl(gl, scene, target)).toBe(false);
});

test("an array drawn before is not uploaded again; the buffers of arrays no longer drawn are deleted", () => {
  const gl = context();
  drawWebGl(gl, scene, target);
  expect(gl.bufferData).toHaveBeenCalledTimes(2);
  drawWebGl(gl, scene, target);
  expect(gl.bufferData).toHaveBeenCalledTimes(2);
  expect(gl.deleteBuffer).not.toHaveBeenCalled();
  drawWebGl(gl, { ...scene, batches: scene.batches.slice(1) }, target);
  expect(gl.deleteBuffer).toHaveBeenCalledOnce();
});

test("many charts share one context: each keeps its own buffers, released when it goes", () => {
  const gl = context();
  const other = { ...target, owner: {} };
  drawWebGl(gl, scene, target);
  drawWebGl(gl, scene, other);
  // The same arrays for another chart: its own buffers, and drawing one never deletes the other's.
  expect(gl.createBuffer).toHaveBeenCalledTimes(4);
  drawWebGl(gl, { ...scene, batches: [] }, other);
  expect(gl.deleteBuffer).toHaveBeenCalledTimes(2);
  drawWebGl(gl, scene, target);
  expect(gl.bufferData).toHaveBeenCalledTimes(4);
  releaseWebGl(gl, target.owner);
  expect(gl.deleteBuffer).toHaveBeenCalledTimes(4);
  // Releasing what holds nothing, or on a context that never drew, does nothing.
  releaseWebGl(gl, {});
  releaseWebGl(context(), {});
  expect(gl.deleteBuffer).toHaveBeenCalledTimes(4);
});

test("points are drawn round by the card, their outline in the same draw, sized for the screen's pixels", () => {
  const gl = context();
  drawWebGl(gl, scene, target);
  expect(gl.uniform1f).toHaveBeenCalledWith({ name: "ratio" }, 2);
  expect(gl.uniform1i).toHaveBeenCalledWith({ name: "points" }, 1);
  expect(gl.uniform4f).toHaveBeenCalledWith({ name: "strokeColor" }, 0, 0, 1, 1);
  expect(gl.uniform1f).toHaveBeenCalledWith({ name: "strokeWidth" }, 2);
  expect(gl.vertexAttribPointer).toHaveBeenCalledWith(0, 4, gl.FLOAT, false, 0, 0);
});

test("its shaders share no uniform, whose precisions would differ between them (a link error on real cards)", () => {
  const gl = context();
  drawWebGl(gl, scene, target);
  const [vertex, fragment] = gl.shaderSource.mock.calls.map(([, source]) => source as string);
  const uniforms = (source: string) => new Set([...source.matchAll(/uniform \w+ (\w+)/g)].map((match) => match[1]));
  const shared = [...uniforms(vertex!)].filter((name) => uniforms(fragment!).has(name));
  expect(shared).toEqual([]);
});
