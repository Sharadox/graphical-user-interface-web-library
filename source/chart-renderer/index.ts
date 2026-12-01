import type { ChartRenderer } from "@sharadox/graphical-user-interface-web-library/chart-renderer/type";

/**
 * How many marks a chart draws in SVG at most when its renderer is `automatic`: past it, the graphics card (WebGL)
 * draws them.
 *
 * @example
 * chartRenderer("automatic", CHART_WEB_GL_THRESHOLD + 1); // "web-gl"
 */
export const CHART_WEB_GL_THRESHOLD = 3000;

/**
 * The renderer a chart of `marks` marks draws with: the one asked, or automatically SVG up to
 * `CHART_WEB_GL_THRESHOLD` marks and WebGL past it.
 *
 * @example
 * chartRenderer(undefined, 120); // "svg"
 */
export function chartRenderer(renderer: ChartRenderer = "automatic", marks: number): "svg" | "web-gl" {
  if (renderer !== "automatic") return renderer;
  return marks > CHART_WEB_GL_THRESHOLD ? "web-gl" : "svg";
}
