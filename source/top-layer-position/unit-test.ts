import { expect, test } from "vitest";
import { topLayerPosition } from "@sharadox/graphical-user-interface-web-library/top-layer-position";

// A field 200 by 40 at (100, 100), in a 1000 by 800 viewport; a panel 300 by 200.
const ANCHOR = { top: 100, left: 100, width: 200, height: 40 };
const PANEL = { width: 300, height: 200 };
const VIEWPORT = { width: 1000, height: 800 };

test("a list sits below its field, its start edge on the field's, the end edge in right-to-left text", () => {
  expect(topLayerPosition(ANCHOR, PANEL, VIEWPORT, { horizontal: "aligned", vertical: "end" })).toEqual({
    top: 140,
    left: 100,
  });
  expect(topLayerPosition(ANCHOR, PANEL, VIEWPORT, { horizontal: "aligned", vertical: "bottom" }, true)).toEqual({
    top: 140,
    left: 0,
  });
});

test("it flips above when there is no room below, and stays below when there is none above either", () => {
  const low = { ...ANCHOR, top: 700 };
  expect(topLayerPosition(low, PANEL, VIEWPORT, { horizontal: "aligned", vertical: "end" }).top).toBe(500);
  const tall = { width: 300, height: 750 };
  expect(topLayerPosition(low, tall, VIEWPORT, { horizontal: "aligned", vertical: "end" }).top).toBe(740);
});

test("above, it flips below when there is no room above, and stays above when there is none below either", () => {
  expect(topLayerPosition(ANCHOR, PANEL, VIEWPORT, { horizontal: "center", vertical: "start" }).top).toBe(140);
  expect(
    topLayerPosition({ ...ANCHOR, top: 400 }, PANEL, VIEWPORT, { horizontal: "center", vertical: "top" }).top,
  ).toBe(200);
  const tall = { width: 300, height: 750 };
  expect(topLayerPosition(ANCHOR, tall, VIEWPORT, { horizontal: "center", vertical: "start" }).top).toBe(-650);
});

test("centered down its anchor, or across it", () => {
  expect(topLayerPosition(ANCHOR, PANEL, VIEWPORT, { horizontal: "center", vertical: "center" })).toEqual({
    top: 20,
    left: 50,
  });
});

test("beside its anchor: start and end follow the text's direction, left and right don't", () => {
  const middle = { ...ANCHOR, left: 400 };
  const at = (horizontal: string, rightToLeft = false) =>
    topLayerPosition(middle, PANEL, VIEWPORT, { horizontal, vertical: "center" }, rightToLeft).left;
  expect(at("start")).toBe(100);
  expect(at("end")).toBe(600);
  expect(at("start", true)).toBe(600);
  expect(at("end", true)).toBe(100);
  expect(at("left", true)).toBe(100);
  expect(at("right", true)).toBe(600);
});

test("beside, it flips to the other side when there is no room, and is kept inside the viewport", () => {
  // No room on the left: to the right.
  expect(topLayerPosition(ANCHOR, PANEL, VIEWPORT, { horizontal: "left", vertical: "center" }).left).toBe(300);
  // No room on the right: to the left.
  const right = { ...ANCHOR, left: 750 };
  expect(topLayerPosition(right, PANEL, VIEWPORT, { horizontal: "right", vertical: "center" }).left).toBe(450);
  // No room on either side: inside the viewport.
  const narrow = { width: 400, height: 800 };
  const wide = { width: 500, height: 200 };
  expect(
    topLayerPosition(
      { ...ANCHOR, left: 150 },
      wide,
      { ...narrow, width: 600 },
      { horizontal: "end", vertical: "center" },
    ).left,
  ).toBe(100);
  expect(
    topLayerPosition(
      { ...ANCHOR, left: 150 },
      wide,
      { ...narrow, width: 600 },
      { horizontal: "start", vertical: "center" },
    ).left,
  ).toBe(0);
});

test("aligned, it takes the other edge when there is no room, and is kept inside the viewport", () => {
  // Too far right for its start edge: its end edge on the field's.
  const right = { ...ANCHOR, left: 800 };
  expect(topLayerPosition(right, PANEL, VIEWPORT, { horizontal: "aligned", vertical: "end" }).left).toBe(700);
  // Right to left, too far left for its end edge: its start edge on the field's.
  expect(
    topLayerPosition({ ...ANCHOR, left: 0 }, PANEL, VIEWPORT, { horizontal: "aligned", vertical: "end" }, true).left,
  ).toBe(0);
  // Wider than the viewport: from its start.
  expect(
    topLayerPosition(ANCHOR, { width: 1200, height: 200 }, VIEWPORT, { horizontal: "aligned", vertical: "end" }).left,
  ).toBe(0);
  // Centered past an edge: inside again.
  expect(
    topLayerPosition({ ...ANCHOR, left: 0 }, PANEL, VIEWPORT, { horizontal: "center", vertical: "end" }).left,
  ).toBe(0);
});
