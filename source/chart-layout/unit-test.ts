import { expect, test } from "vitest";
import { chartLayout } from "@sharadox/graphical-user-interface-web-library/chart-layout";
import type { ChartLayoutOptions } from "@sharadox/graphical-user-interface-web-library/chart-layout/type";

const options: ChartLayoutOptions = {
  width: 400,
  height: 200,
  fontSize: 10,
  categories: ["A", "B"],
  lowest: 0,
  highest: 40,
  valueText: (value) => String(value),
  direction: "left-to-right",
  axes: true,
  grid: true,
};

test("categories across: the values upward, their words at the side the categories start from", () => {
  const layout = chartLayout(options);
  // The values' words are two characters wide (about 0.6 of the text's size each), then a gap of 8.
  expect(layout.plot).toEqual({ x: 20, y: 5, width: 375, height: 177 });
  expect(layout.value(0)).toBe(182);
  expect(layout.value(40)).toBe(5);
  expect(layout.baseline).toBe(182);
  expect(layout.axis).toEqual({ x1: 20, y1: 182, x2: 395, y2: 182 });
  expect(layout.grid).toHaveLength(5);
  expect(layout.grid[4]).toEqual({ x1: 20, y1: 5, x2: 395, y2: 5 });
  // Bands of half the plot, 70% of each holding its marks, from the left.
  expect(layout.slot(0, 0, 1)).toEqual({ start: 20 + 187.5 * 0.15, size: 187.5 * 0.7 });
  expect(layout.slot(1, 1, 2).start).toBeCloseTo(20 + 187.5 + 187.5 * 0.15 + (187.5 * 0.7) / 2);
  expect(layout.middle(1)).toBeCloseTo(20 + 187.5 * 1.5);
  const values = layout.labels.filter((label) => label.kind === "value");
  expect(values[0]).toEqual({ x: 12, y: 182, text: "0", anchor: "end", baseline: "middle", kind: "value" });
  const categories = layout.labels.filter((label) => label.kind === "category");
  expect(categories.map(({ text, anchor, baseline, y }) => [text, anchor, baseline, y])).toEqual([
    ["A", "middle", "hanging", 190],
    ["B", "middle", "hanging", 190],
  ]);
});

test("right to left, the categories run from the right and the values' words sit there", () => {
  const layout = chartLayout({ ...options, direction: "right-to-left" });
  expect(layout.plot).toEqual({ x: 5, y: 5, width: 375, height: 177 });
  // The first category's first slot is the rightmost.
  const first = layout.slot(0, 0, 2);
  const second = layout.slot(0, 1, 2);
  expect(first.start).toBeGreaterThan(second.start);
  expect(first.start + first.size).toBeCloseTo(380 - 187.5 * 0.15);
  expect(layout.middle(0)).toBeGreaterThan(layout.middle(1));
  expect(layout.labels[0]).toMatchObject({ x: 388, anchor: "start" });
});

test("categories down: the values from the left, their words below, the categories' at the left", () => {
  const layout = chartLayout({ ...options, direction: "top-to-bottom" });
  // The categories' words are a character wide; the last value's words need half their width at the right.
  expect(layout.plot.x).toBe(14);
  expect(layout.plot.x + layout.plot.width).toBe(394);
  expect(layout.value(0)).toBe(14);
  expect(layout.value(40)).toBe(394);
  expect(layout.axis).toEqual({ x1: 14, y1: 5, x2: 14, y2: 182 });
  expect(layout.grid[1]).toEqual({ x1: layout.value(10), y1: 5, x2: layout.value(10), y2: 182 });
  expect(layout.slot(0, 0, 1).start).toBeLessThan(layout.slot(1, 0, 1).start);
  expect(layout.labels.find((label) => label.kind === "value")).toMatchObject({
    y: 190,
    anchor: "middle",
    baseline: "hanging",
  });
  expect(layout.labels.find((label) => label.kind === "category")).toMatchObject({
    x: 6,
    anchor: "end",
    baseline: "middle",
  });
});

test("categories up: the first at the bottom", () => {
  const layout = chartLayout({ ...options, direction: "bottom-to-top" });
  expect(layout.slot(0, 0, 1).start).toBeGreaterThan(layout.slot(1, 0, 1).start);
  expect(layout.middle(0)).toBeGreaterThan(layout.middle(1));
});

test("without axes no words and no room for them; without the grid no lines; without categories one band", () => {
  const layout = chartLayout({ ...options, axes: false, grid: false, categories: [] });
  expect(layout.labels).toEqual([]);
  expect(layout.grid).toEqual([]);
  expect(layout.plot).toEqual({ x: 0, y: 5, width: 395, height: 195 });
  expect(layout.slot(0, 0, 1).size).toBeCloseTo(395 * 0.7);
});

test("a drawing too small for its words keeps an empty plot, never a negative one", () => {
  const layout = chartLayout({ ...options, width: 10, height: 10 });
  expect(layout.plot.width).toBe(0);
  expect(layout.plot.height).toBe(0);
});

const many = Array.from({ length: 10_000 }, (_, index) => `Day ${index + 1}`);
const spans = (layout: ReturnType<typeof chartLayout>, across: boolean) =>
  layout.labels
    .filter((label) => label.kind === "category")
    .map(({ x, y, text }) => (across ? [x - (text.length * 6) / 2, x + (text.length * 6) / 2] : [y - 5, y + 5]));

test("thousands of categories: their words thinned evenly so none overlap, the first and the last always kept", () => {
  for (const direction of ["left-to-right", "right-to-left", "top-to-bottom", "bottom-to-top"] as const) {
    const layout = chartLayout({ ...options, width: 800, height: 400, categories: many, direction });
    const across = direction === "left-to-right" || direction === "right-to-left";
    const words = layout.labels.filter((label) => label.kind === "category").map((label) => label.text);
    expect(words.length).toBeGreaterThan(2);
    expect(words.length).toBeLessThan(across ? 80 : 40);
    expect(words[0]).toBe("Day 1");
    expect(words.at(-1)).toBe("Day 10000");
    // In order along the axis, never touching.
    const sorted = spans(layout, across).sort((first, second) => first[0]! - second[0]!);
    for (let index = 1; index < sorted.length; index++)
      expect(sorted[index]![0]).toBeGreaterThan(sorted[index - 1]![1]!);
  }
});

test("categories with room for every word keep them all", () => {
  const layout = chartLayout(options);
  expect(layout.labels.filter((label) => label.kind === "category")).toHaveLength(2);
});
