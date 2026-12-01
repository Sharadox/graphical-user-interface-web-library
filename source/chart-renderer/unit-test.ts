import { expect, test } from "vitest";
import { CHART_WEB_GL_THRESHOLD, chartRenderer } from "@sharadox/graphical-user-interface-web-library/chart-renderer";

test("automatically SVG up to the threshold, WebGL past it; either can be forced", () => {
  expect(CHART_WEB_GL_THRESHOLD).toBeGreaterThanOrEqual(2000);
  expect(CHART_WEB_GL_THRESHOLD).toBeLessThanOrEqual(5000);
  expect(chartRenderer(undefined, CHART_WEB_GL_THRESHOLD)).toBe("svg");
  expect(chartRenderer("automatic", CHART_WEB_GL_THRESHOLD + 1)).toBe("web-gl");
  expect(chartRenderer("svg", 100_000)).toBe("svg");
  expect(chartRenderer("web-gl", 1)).toBe("web-gl");
});
