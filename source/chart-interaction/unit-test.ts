import { expect, test } from "vitest";
import { groupStatus, markStatus } from "@sharadox/graphical-user-interface-web-library/chart-interaction";
import type { ChartMark } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

const shape = { kind: "circle", x: 0, y: 0, radius: 1 } as const;
const bar = (item: number, group: number): ChartMark => ({ role: "bar", shape, color: "index", group, item });
const point = (item: number, group: number): ChartMark => ({ role: "point", shape, color: "index", group, item });
const line = (group: number): ChartMark => ({ role: "line", shape, color: "index", group });

test("nothing on any mark: every one at rest", () => {
  expect(markStatus(bar(0, 0), {})).toBe("rest");
  expect(groupStatus(0, {})).toBe("rest");
});

test("bars and slices focus alone: the one reached is hovered, every other other", () => {
  const interaction = { active: 1, activeGroup: 1 };
  expect(markStatus(bar(1, 1), interaction)).toBe("hover");
  expect(markStatus(bar(3, 1), interaction)).toBe("other");
  expect(groupStatus(1, interaction)).toBe("self");
  expect(groupStatus(0, interaction)).toBe("other");
});

test("points, lines and areas focus their whole series", () => {
  const interaction = { active: 1, activeGroup: 0 };
  expect(markStatus(point(1, 0), interaction)).toBe("hover");
  expect(markStatus(point(2, 0), interaction)).toBe("self");
  expect(markStatus(line(0), interaction)).toBe("self");
  expect(markStatus(line(1), interaction)).toBe("other");
});

test("a legend entry hovered focuses its series, bars too", () => {
  const interaction = { entry: 1 };
  expect(markStatus(bar(3, 1), interaction)).toBe("self");
  expect(markStatus(bar(2, 0), interaction)).toBe("other");
  expect(markStatus(line(1), interaction)).toBe("self");
  expect(groupStatus(1, interaction)).toBe("self");
});
