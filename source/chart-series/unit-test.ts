import { expect, test } from "vitest";
import { seriesTable, seriesTip, seriesValue } from "@sharadox/graphical-user-interface-web-library/chart-series";

const labels = ["Jan", "Feb"];
const series = [
  { label: "Shop", values: [10, 40] },
  { label: "Online", values: [30] },
];
const text = (value: number) => `${value}!`;

test("a series' value in a category, a missing one 0", () => {
  expect(seriesValue(series[0]!, 1)).toBe(40);
  expect(seriesValue(series[1]!, 1)).toBe(0);
});

test("a tip names the category, the series where there are several, and the value", () => {
  expect(seriesTip(labels, series, 0, 1, text)).toBe("Jan · Online: 30!");
  expect(seriesTip(labels, [series[0]!], 1, 0, text)).toBe("Feb: 40!");
});

test("the table: a column per series, a row per category", () => {
  expect(seriesTable(labels, series, text)).toEqual({
    head: ["", "Shop", "Online"],
    rows: [
      ["Jan", "10!", "30!"],
      ["Feb", "40!", "0!"],
    ],
  });
});
