import { expect, test } from "vitest";
import { barChartModel } from "@sharadox/graphical-user-interface-web-library/bar-chart-model";
import type { BarChartModelOptions } from "@sharadox/graphical-user-interface-web-library/bar-chart-model/type";
import type { ChartRectangle } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

const options: BarChartModelOptions = {
  width: 480,
  height: 256,
  fontSize: 14,
  labels: ["Jan", "Feb", "Mar"],
  series: [
    { label: "Shop", values: [10, 40, 20] },
    { label: "Online", values: [30, 20] },
  ],
  colors: ["index", "blue"],
  stacked: false,
  direction: "left-to-right",
  axes: true,
  grid: true,
  valueText: String,
};

const boxes = (model: ReturnType<typeof barChartModel>) => model.marks.map((mark) => mark.shape as ChartRectangle);

test("a bar per category and series, category by category: the keyboard's order, side by side, on one baseline", () => {
  const model = barChartModel(options);
  expect(model.kind).toBe("bar");
  expect(model.layout!.direction).toBe("left-to-right");
  expect(model.marks.map((mark) => [mark.role, mark.color, mark.group, mark.item])).toEqual([
    ["bar", "index", 0, 0],
    ["bar", "blue", 1, 1],
    ["bar", "index", 0, 2],
    ["bar", "blue", 1, 3],
    ["bar", "index", 0, 4],
    ["bar", "blue", 1, 5],
  ]);
  const [january, januaryOnline, february] = boxes(model);
  expect(january!.x).toBeLessThan(januaryOnline!.x);
  expect(januaryOnline!.x).toBeLessThan(february!.x);
  expect(january!.y + january!.height).toBeCloseTo(february!.y + february!.height);
  expect(february!.height / january!.height).toBeCloseTo(4);
  expect(model.marks[0]!.grow).toBe("up");
  // A missing value is nothing.
  expect(boxes(model)[5]!.height).toBe(0);
  // Each item is found by its box, its tip at its top's middle.
  expect(model.items[0]).toEqual({
    anchor: { x: january!.x + january!.width / 2, y: january!.y },
    group: 0,
    target: january,
  });
});

test("stacked: each category's series one on another, negatives below the baseline", () => {
  const [shop, online] = boxes(barChartModel({ ...options, stacked: true }));
  expect(shop!.x).toBe(online!.x);
  expect(online!.y + online!.height).toBeCloseTo(shop!.y);
  const negative = barChartModel({
    ...options,
    stacked: true,
    labels: ["Q1"],
    series: [
      { label: "A", values: [-10] },
      { label: "B", values: [-20] },
    ],
  });
  const [first, second] = boxes(negative);
  expect(second!.y).toBeCloseTo(first!.y + first!.height);
  expect(negative.marks[0]!.grow).toBe("down");
});

test("right to left: the categories, and each one's series, from the right", () => {
  const [january, januaryOnline, february] = boxes(barChartModel({ ...options, direction: "right-to-left" }));
  expect(january!.x).toBeGreaterThan(januaryOnline!.x);
  expect(januaryOnline!.x).toBeGreaterThan(february!.x);
});

test("down: bars lying from the left, the categories from the top; up, from the bottom", () => {
  const model = barChartModel({
    ...options,
    direction: "top-to-bottom",
    labels: ["Gain", "Loss"],
    series: [{ label: "Sales", values: [10, -5] }],
  });
  const [gain, loss] = boxes(model);
  expect(gain!.y).toBeLessThan(loss!.y);
  expect(gain!.x).toBeCloseTo(loss!.x + loss!.width);
  expect(gain!.width / loss!.width).toBeCloseTo(2);
  expect(model.marks.map((mark) => mark.grow)).toEqual(["right", "left"]);
  expect(model.items[0]!.anchor).toEqual({ x: gain!.x + gain!.width / 2, y: gain!.y });
  const [upGain, upLoss] = boxes(
    barChartModel({
      ...options,
      direction: "bottom-to-top",
      labels: ["Gain", "Loss"],
      series: [{ label: "Sales", values: [10, -5] }],
    }),
  );
  expect(upGain!.y).toBeGreaterThan(upLoss!.y);
});

test("no categories: no bars", () => {
  const model = barChartModel({ ...options, labels: [], series: [] });
  expect(model.marks).toEqual([]);
  expect(model.items).toEqual([]);
});
