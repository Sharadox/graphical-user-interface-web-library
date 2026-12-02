import { expect, test } from "vitest";
import {
  keyboardValue,
  pointerValue,
  shareOf,
  snap,
  widestTexts,
} from "@sharadox/graphical-user-interface-web-library/track-value";

const range = { minimum: 0, maximum: 100, step: 1 };

test("a value's share of its range, held between 0 and 1; an empty range is empty", () => {
  expect(shareOf(25, 0, 100)).toBe(0.25);
  expect(shareOf(-5, 0, 100)).toBe(0);
  expect(shareOf(500, 0, 100)).toBe(1);
  expect(shareOf(15, 10, 20)).toBe(0.5);
  expect(shareOf(4, 4, 4)).toBe(0);
});

test("a value snaps to the nearest step from the minimum, within the range, without floating noise", () => {
  expect(snap(42.4, range)).toBe(42);
  expect(snap(0.30000000000000004, { minimum: 0, maximum: 1, step: 0.1 })).toBe(0.3);
  expect(snap(7, { minimum: 1, maximum: 10, step: 3 })).toBe(7);
  expect(snap(8.6, { minimum: 1, maximum: 10, step: 3 })).toBe(10);
  expect(snap(-3, range)).toBe(0);
  expect(snap(130, range)).toBe(100);
});

test("the keys move a value by a step, a page (a tenth of the range, at least a step), or to either end", () => {
  const at = (key: string, value = 50, options = {}) => keyboardValue(key, value, { ...range, ...options });
  expect(at("ArrowRight")).toBe(51);
  expect(at("ArrowUp")).toBe(51);
  expect(at("ArrowLeft")).toBe(49);
  expect(at("ArrowDown")).toBe(49);
  expect(at("PageUp")).toBe(60);
  expect(at("PageDown")).toBe(40);
  expect(at("PageUp", 50, { step: 25 })).toBe(75);
  expect(at("Home")).toBe(0);
  expect(at("End")).toBe(100);
  expect(at("ArrowRight", 100)).toBe(100);
  expect(at("Enter")).toBeUndefined();
  // Right to left, a horizontal track's arrows follow what they point at: left raises it.
  expect(at("ArrowLeft", 50, { rightToLeft: true })).toBe(51);
  expect(at("ArrowRight", 50, { rightToLeft: true })).toBe(49);
  expect(at("ArrowUp", 50, { rightToLeft: true })).toBe(51);
  // A vertical one doesn't turn around.
  expect(at("ArrowLeft", 50, { rightToLeft: true, orientation: "vertical" })).toBe(49);
});

test("a point along the track gives the value whose thumb centers on it", () => {
  // 200 long, a 20 thumb: its center travels from 10 to 190.
  expect(pointerValue(10, 200, 20, range)).toBe(0);
  expect(pointerValue(100, 200, 20, range)).toBe(50);
  expect(pointerValue(190, 200, 20, range)).toBe(100);
  expect(pointerValue(-40, 200, 20, range)).toBe(0);
  expect(pointerValue(400, 200, 20, range)).toBe(100);
  // A track no longer than its thumb has nowhere to go.
  expect(pointerValue(5, 10, 20, range)).toBe(0);
});

test("the texts as wide as any value's: one per shape (digits all as wide), the longest first, whatever the format", () => {
  const euro = (value: number) => `${value} €`;
  // Every value from 0 to 1000: one text per count of digits.
  expect(widestTexts({ minimum: 0, maximum: 1000, step: 1 }, euro)).toEqual(["1000 €", "100 €", "10 €", "0 €"]);
  // Signs and decimals are shapes of their own.
  expect(widestTexts({ minimum: -1, maximum: 1, step: 0.5 }, String)).toEqual(["-0.5", "0.5", "-1", "0"]);
  // A format of words: each word is a shape; at most `limit`, the longest kept.
  const words = (value: number) => ["none", "a few", "many", "a great many"][value]!;
  expect(widestTexts({ minimum: 0, maximum: 3, step: 1 }, words, 2)).toEqual(["a great many", "a few"]);
  // A maximum off the steps is still a value.
  expect(widestTexts({ minimum: 0, maximum: 10, step: 3 }, String)).toEqual(["10", "0"]);
  // An empty range, or no step: its minimum alone.
  expect(widestTexts({ minimum: 5, maximum: 5, step: 1 }, String)).toEqual(["5"]);
  expect(widestTexts({ minimum: 0, maximum: 10, step: 0 }, String)).toEqual(["10", "0"]);
});

test("a range with too many steps to read each is sampled: its ends, the steps beside them and points across it", () => {
  const seen: number[] = [];
  const texts = widestTexts({ minimum: 0, maximum: 1_000_000, step: 0.01 }, (value) => {
    seen.push(value);
    return String(value);
  });
  expect(seen.length).toBeLessThan(1100);
  expect(seen).toEqual(expect.arrayContaining([0, 0.01, 0.04, 1_000_000, 999_999.99, 999_999.96, 500_000]));
  // 999999.99 has the most characters.
  expect(texts[0]).toBe("999999.99");
});
