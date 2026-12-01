import { expect, test } from "vitest";
import {
  chartFlow,
  directionAt,
  isHorizontalFlow,
} from "@sharadox/graphical-user-interface-web-library/chart-direction";

test("a direction given is the chart's own; none follows the fallback and the reading direction", () => {
  expect(chartFlow("right-to-left", "left-to-right")).toEqual({ direction: "right-to-left", follows: false });
  expect(chartFlow("left-to-right", "top-to-bottom")).toEqual({ direction: "left-to-right", follows: false });
  expect(chartFlow(undefined, "left-to-right")).toEqual({ direction: "left-to-right", follows: true });
  expect(chartFlow(undefined, "top-to-bottom")).toEqual({ direction: "top-to-bottom", follows: true });
});

test("categories down or up still grow their values from where the text starts: they follow the reading direction", () => {
  expect(chartFlow("top-to-bottom", "left-to-right")).toEqual({ direction: "top-to-bottom", follows: true });
  expect(chartFlow("bottom-to-top", "left-to-right")).toEqual({ direction: "bottom-to-top", follows: true });
});

test("a flow is horizontal when its categories run across", () => {
  expect(
    ["left-to-right", "right-to-left", "top-to-bottom", "bottom-to-top"].map((each) => isHorizontalFlow(each as never)),
  ).toEqual([true, true, false, false]);
});

test("a direction per breakpoint: the widest one the viewport reaches, else the base; none before it is measured", () => {
  const direction = { base: "left-to-right", 640: "top-to-bottom", 960: "right-to-left" } as const;
  expect(directionAt(direction, 500)).toBe("left-to-right");
  expect(directionAt(direction, 700)).toBe("top-to-bottom");
  expect(directionAt(direction, 1200)).toBe("right-to-left");
  expect(directionAt(direction, undefined)).toBe("left-to-right");
  expect(directionAt({ 640: "top-to-bottom" }, 500)).toBeUndefined();
  expect(directionAt("bottom-to-top", 500)).toBe("bottom-to-top");
  expect(directionAt(undefined, 500)).toBeUndefined();
});
