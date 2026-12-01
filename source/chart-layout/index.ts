import { isHorizontalFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction";
import type {
  ChartLabel,
  ChartLayout,
  ChartLayoutOptions,
  ChartSegment,
} from "@sharadox/graphical-user-interface-web-library/chart-layout/type";
import { niceTicks, scale } from "@sharadox/graphical-user-interface-web-library/chart-scale";

/** About how wide a character is, as a share of the text's size, to make room for words. */
const CHARACTER = 0.6;
/** The space between the axes' words and the plot. */
const GAP = 8;
/** The share of a category's band its marks take; the rest parts it from its neighbors. */
const FILLED = 0.7;

/**
 * Lays out a chart's axes, independent of any drawing: round ticks from below the lowest value to above the highest
 * (0 always among them), room for the values' and the categories' words (the categories' thinned evenly where they don't all fit, never overlapping, the first and the last always shown), the plot, the category bands in the way the
 * categories run, the grid, the baseline and every word's place.
 *
 * Categories running across (`left-to-right`, `right-to-left`): the values upward, their words at the side the
 * categories start from, the categories' below. Running down or up (`top-to-bottom`, `bottom-to-top`): the values
 * from the left, their words below, the categories' at the left (a chart following right-to-left text is mirrored
 * whole, its words never).
 *
 * @example
 * const layout = chartLayout({ width: 480, height: 256, fontSize: 14, categories, lowest: 0, highest: 40, valueText: String, direction: "left-to-right", axes: true, grid: true });
 * layout.value(40); // the top of the plot
 */
export function chartLayout(options: ChartLayoutOptions): ChartLayout {
  const { width, height, fontSize, categories, valueText, direction, axes, grid } = options;
  const ticks = niceTicks(Math.min(0, options.lowest), Math.max(0, options.highest));
  const words = ticks.map(valueText);
  const widest = (texts: readonly string[]) => Math.max(0, ...texts.map((text) => text.length)) * fontSize * CHARACTER;
  const across = isHorizontalFlow(direction);
  const backward = direction === "right-to-left" || direction === "bottom-to-top";
  // The side words (the values' across, the categories' down or up) and the bottom ones.
  const side = axes ? widest(across ? words : categories) + GAP : 0;
  const bottom = axes ? fontSize + GAP : 0;
  const edge = fontSize / 2;
  const sideAtRight = direction === "right-to-left";
  const left = sideAtRight ? edge : side;
  const farRight = across ? (sideAtRight ? side : edge) : Math.max(edge, widest(words.slice(-1)) / 2);
  const right = Math.max(left, width - farRight);
  const top = edge;
  const lowest = Math.max(top, height - bottom);
  const domain = [ticks[0]!, ticks[ticks.length - 1]!] as const;
  const value = across ? scale(domain, [lowest, top]) : scale(domain, [left, right]);
  const [start, length] = across ? [left, right - left] : [top, lowest - top];
  const band = categories.length > 0 ? length / categories.length : length;
  const slot = (category: number, part: number, parts: number) => {
    const size = (band * FILLED) / parts;
    const offset = category * band + (band * (1 - FILLED)) / 2 + part * size;
    return { start: backward ? start + length - offset - size : start + offset, size };
  };
  const middle = (category: number) => {
    const { start: from, size } = slot(category, 0, 1);
    return from + size / 2;
  };
  // The categories' words, thinned evenly so none overlap: each takes its widest word's width across (its line's
  // height down or up) and a gap, the first and the last always kept.
  const room = (across ? widest(categories) : fontSize) + GAP;
  const every = Math.max(1, Math.ceil(room / Math.max(band, Number.EPSILON)));
  const last = categories.length - 1;
  const steps = every === 1 ? last : Math.floor(last / every);
  const shown =
    steps < 1
      ? categories.slice(0, Math.min(1, categories.length)).map((_, index) => index)
      : Array.from({ length: steps + 1 }, (_, step) => Math.round((step * last) / steps));
  const line = (at: number): ChartSegment =>
    across ? { x1: left, y1: at, x2: right, y2: at } : { x1: at, y1: top, x2: at, y2: lowest };
  const labels: ChartLabel[] = !axes
    ? []
    : [
        ...ticks.map((tick, index): ChartLabel =>
          across
            ? {
                x: sideAtRight ? right + GAP : left - GAP,
                y: value(tick),
                text: words[index]!,
                anchor: sideAtRight ? "start" : "end",
                baseline: "middle",
                kind: "value",
              }
            : {
                x: value(tick),
                y: lowest + GAP,
                text: words[index]!,
                anchor: "middle",
                baseline: "hanging",
                kind: "value",
              },
        ),
        ...shown.map((index): ChartLabel => {
          const category = categories[index]!;
          return across
            ? {
                x: middle(index),
                y: lowest + GAP,
                text: category,
                anchor: "middle",
                baseline: "hanging",
                kind: "category",
              }
            : { x: left - GAP, y: middle(index), text: category, anchor: "end", baseline: "middle", kind: "category" };
        }),
      ];
  return {
    direction,
    plot: { x: left, y: top, width: right - left, height: lowest - top },
    value,
    baseline: value(0),
    slot,
    middle,
    grid: grid ? ticks.map((tick) => line(value(tick))) : [],
    axis: line(value(0)),
    labels,
  };
}
