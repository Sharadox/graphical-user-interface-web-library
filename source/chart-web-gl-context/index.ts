import type { ChartSharedWebGl } from "@sharadox/graphical-user-interface-web-library/chart-web-gl-context/type";

/** The shared context: none made yet (undefined), none possible (null), or made. */
let shared: ChartSharedWebGl | null | undefined;

/**
 * The one WebGL context every chart on the page shares (browsers allow only about sixteen at once, losing the oldest
 * past them), on a canvas off the page, grown to hold the largest drawing asked (never shrunk, so it is never
 * reallocated back and forth). Each chart draws into it, then copies its drawing to its own canvas. A lost context is
 * made again; none where the browser has no WebGL (and it is never asked again).
 *
 * @example
 * const { gl, canvas } = sharedWebGl(960, 512)!;
 */
export function sharedWebGl(width: number, height: number): ChartSharedWebGl | undefined {
  if (shared?.gl.isContextLost()) shared = undefined;
  if (shared === undefined) {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [width, height];
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      depth: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    }) as WebGLRenderingContext | null;
    shared = gl && { canvas, gl };
  }
  if (!shared) return undefined;
  if (shared.canvas.width < width) shared.canvas.width = width;
  if (shared.canvas.height < height) shared.canvas.height = height;
  return shared;
}

/**
 * Lets the shared context go: the next chart drawn makes a new one (or finds there is none).
 *
 * @example
 * releaseSharedWebGl();
 */
export function releaseSharedWebGl() {
  shared = undefined;
}
