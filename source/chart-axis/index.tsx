import type { ChartAxes, ChartAxesOptions } from "@sharadox/graphical-user-interface-web-library/chart-axis/type";
import { niceTicks, scale } from "@sharadox/graphical-user-interface-web-library/chart-scale";
import styles from "./index.module.scss";

/** About how wide a character is, as a share of the text's size, to make room for words. */
const CHARACTER = 0.6;
/** The space between the axes' words and the drawing. */
const GAP = 8;
/** The share of a category's band its bars (or its point's room) take; the rest parts it from its neighbors. */
const FILLED = 0.7;

/**
 * Lays out a chart's axes in its canvas: round ticks from below the lowest value to above the highest (0 always among
 * them), room for the values' words along one side and the categories' along the other, the category bands (from the
 * right in right-to-left text), and the grid, the baseline and the words themselves (in the chart's color, its size's
 * text).
 *
 * @example
 * const { value, slot, content } = chartAxes({ canvas, categories, lowest, highest, valueText, orientation: "vertical", axes: true, grid: true });
 */
export function chartAxes(options: ChartAxesOptions): ChartAxes {
  const { canvas, categories, valueText, orientation, axes, grid } = options;
  const { width, height, fontSize, rightToLeft } = canvas;
  const ticks = niceTicks(Math.min(0, options.lowest), Math.max(0, options.highest));
  const words = ticks.map(valueText);
  const widest = (texts: readonly string[]) => Math.max(0, ...texts.map((text) => text.length)) * fontSize * CHARACTER;
  const upright = orientation === "vertical";
  // The side words: the values' upright, the categories' lying; the bottom words: the others.
  const side = axes ? widest(upright ? words : categories) + GAP : 0;
  const bottom = axes ? fontSize + GAP : 0;
  const edge = fontSize / 2;
  // The plot, left to right; mirrored afterwards right to left.
  const left = side;
  const right = Math.max(left, width - (upright ? edge : Math.max(edge, widest(words.slice(-1)) / 2)));
  const top = edge;
  const lowest = Math.max(top, height - bottom);
  const domain = [ticks[0]!, ticks[ticks.length - 1]!] as const;
  const mirror = (x: number) => (rightToLeft ? width - x : x);
  const along = upright ? scale(domain, [lowest, top]) : scale(domain, [left, right]);
  const value = (each: number) => (upright ? along(each) : mirror(along(each)));
  const length = upright ? right - left : lowest - top;
  const band = categories.length > 0 ? length / categories.length : length;
  const slot = (category: number, part: number, parts: number) => {
    const size = (band * FILLED) / parts;
    const start = (upright ? left : top) + category * band + (band * (1 - FILLED)) / 2 + part * size;
    return { start: upright && rightToLeft ? width - start - size : start, size };
  };
  const middle = (category: number) => {
    const { start, size } = slot(category, 0, 1);
    return start + size / 2;
  };
  const anchor = rightToLeft ? "start" : "end";
  const content = (
    <>
      {grid && (
        <g data-grid="" className={styles.grid}>
          {ticks.map((tick) =>
            upright ? (
              <line key={tick} x1={mirror(left)} x2={mirror(right)} y1={value(tick)} y2={value(tick)} />
            ) : (
              <line key={tick} x1={value(tick)} x2={value(tick)} y1={top} y2={lowest} />
            ),
          )}
        </g>
      )}
      {upright ? (
        <line
          data-baseline=""
          className={styles.baseline}
          x1={mirror(left)}
          x2={mirror(right)}
          y1={value(0)}
          y2={value(0)}
        />
      ) : (
        <line data-baseline="" className={styles.baseline} x1={value(0)} x2={value(0)} y1={top} y2={lowest} />
      )}
      {axes && (
        <g data-axis="" className={styles.axis}>
          {ticks.map((tick, index) =>
            upright ? (
              <text
                key={`value-${tick}`}
                x={mirror(left - GAP)}
                y={value(tick)}
                textAnchor={anchor}
                dominantBaseline="middle"
              >
                {words[index]}
              </text>
            ) : (
              <text
                key={`value-${tick}`}
                x={value(tick)}
                y={lowest + GAP}
                textAnchor="middle"
                dominantBaseline="hanging"
              >
                {words[index]}
              </text>
            ),
          )}
          {categories.map((category, index) =>
            upright ? (
              <text
                key={`category-${index}`}
                x={middle(index)}
                y={lowest + GAP}
                textAnchor="middle"
                dominantBaseline="hanging"
              >
                {category}
              </text>
            ) : (
              <text
                key={`category-${index}`}
                x={mirror(left - GAP)}
                y={middle(index)}
                textAnchor={anchor}
                dominantBaseline="middle"
              >
                {category}
              </text>
            ),
          )}
        </g>
      )}
    </>
  );
  return { value, baseline: value(0), slot, content };
}
