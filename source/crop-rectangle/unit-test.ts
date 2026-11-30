import { expect, test } from "vitest";
import { cropRectangle, roundRectangle } from "@sharadox/graphical-user-interface-web-library/crop-rectangle";

const WIDE = { width: 400, height: 200 };
const TALL = { width: 200, height: 400 };

test("at zoom 1, the largest rectangle of the ratio inside the picture, around its center", () => {
  expect(cropRectangle(WIDE, 1, 1, { x: 200, y: 100 })).toEqual({ x: 100, y: 0, width: 200, height: 200 });
  expect(cropRectangle(TALL, 1, 1, { x: 100, y: 200 })).toEqual({ x: 0, y: 100, width: 200, height: 200 });
  expect(cropRectangle(WIDE, 2, 1, { x: 200, y: 100 })).toEqual({ x: 0, y: 0, width: 400, height: 200 });
  expect(cropRectangle(TALL, 0.5, 1, { x: 100, y: 200 })).toEqual({ x: 0, y: 0, width: 200, height: 400 });
});

test("zooming in makes it smaller around the center", () => {
  expect(cropRectangle(WIDE, 1, 2, { x: 200, y: 100 })).toEqual({ x: 150, y: 50, width: 100, height: 100 });
});

test("it never leaves the picture: a center too far is held to the edges", () => {
  expect(cropRectangle(WIDE, 1, 2, { x: 0, y: 0 })).toEqual({ x: 0, y: 0, width: 100, height: 100 });
  expect(cropRectangle(WIDE, 1, 2, { x: 1000, y: 1000 })).toEqual({ x: 300, y: 100, width: 100, height: 100 });
});

test("roundRectangle: whole pixels, inside the picture", () => {
  expect(roundRectangle({ x: 10.4, y: 0.6, width: 99.5, height: 100.2 }, WIDE)).toEqual({
    x: 10,
    y: 1,
    width: 100,
    height: 100,
  });
  expect(roundRectangle({ x: 300.6, y: 100.5, width: 99.6, height: 99.6 }, WIDE)).toEqual({
    x: 300,
    y: 100,
    width: 100,
    height: 100,
  });
});
