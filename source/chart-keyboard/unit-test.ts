import { expect, test } from "vitest";
import { chartKeySteps } from "@sharadox/graphical-user-interface-web-library/chart-keyboard";

test("across, the arrow pointing the way the categories run goes to the next mark; down goes on, up goes back", () => {
  expect(chartKeySteps("left-to-right", false)).toEqual({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 });
  expect(chartKeySteps("right-to-left", false)).toEqual({ ArrowLeft: 1, ArrowRight: -1, ArrowDown: 1, ArrowUp: -1 });
});

test("down or up, the arrow along them goes on; across, the one toward where the text ends", () => {
  expect(chartKeySteps("top-to-bottom", false)).toEqual({ ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 });
  expect(chartKeySteps("bottom-to-top", false)).toEqual({ ArrowUp: 1, ArrowDown: -1, ArrowRight: 1, ArrowLeft: -1 });
});

test("mirrored by right-to-left text, left and right swap; up and down never do", () => {
  expect(chartKeySteps("left-to-right", true)).toEqual({ ArrowLeft: 1, ArrowRight: -1, ArrowDown: 1, ArrowUp: -1 });
  expect(chartKeySteps("top-to-bottom", true)).toEqual({ ArrowDown: 1, ArrowUp: -1, ArrowLeft: 1, ArrowRight: -1 });
});
