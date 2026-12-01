import type { ChartAxisProperties } from "@sharadox/graphical-user-interface-web-library/chart-axis/type";
import styles from "./index.module.scss";

/**
 * Draws a chart's axes in SVG from its layout (`chartLayout`): the grid (a line at each tick), the baseline, and the
 * values' and the categories' words, in the chart's color and its size's text, always reading left to right in their
 * own order (a chart following right-to-left text mirrors its drawing, never its words). Whatever renders the marks
 * (SVG or WebGL), the axes are SVG.
 *
 * @example
 * <svg><ChartAxis layout={chartLayout(options)} /></svg>
 */
export function ChartAxis({ layout }: ChartAxisProperties) {
  return (
    <>
      {layout.grid.length > 0 && (
        <g data-grid="" className={styles.grid}>
          {layout.grid.map((line, index) => (
            <line key={index} {...line} />
          ))}
        </g>
      )}
      <line data-baseline="" className={styles.baseline} {...layout.axis} />
      {layout.labels.length > 0 && (
        <g data-axis="" className={styles.axis}>
          {layout.labels.map(({ x, y, text, anchor, baseline }, index) => (
            <text key={index} x={x} y={y} textAnchor={anchor} dominantBaseline={baseline}>
              {text}
            </text>
          ))}
        </g>
      )}
    </>
  );
}
