/**
 * What draws a chart's marks: `svg` (each mark an element, every look of the interface), `web-gl` (the graphics
 * card, for thousands of marks), or `automatic` (SVG up to `CHART_WEB_GL_THRESHOLD` marks, WebGL past it).
 */
export type ChartRenderer = "svg" | "web-gl" | "automatic";
