import type { ChartDirection } from "@sharadox/graphical-user-interface-web-library/chart-direction/type";

/** The arrow pointing each way a direction can run. */
const AHEAD: Record<ChartDirection, string> = {
  "left-to-right": "ArrowRight",
  "right-to-left": "ArrowLeft",
  "top-to-bottom": "ArrowDown",
  "bottom-to-top": "ArrowUp",
};

/** The arrow pointing back. */
const BACK: Record<string, string> = {
  ArrowRight: "ArrowLeft",
  ArrowLeft: "ArrowRight",
  ArrowDown: "ArrowUp",
  ArrowUp: "ArrowDown",
};

/**
 * Where each arrow moves the keyboard in a chart's marks (1 to the next, -1 to the one before), in its reading order:
 * the arrow pointing the way the categories run goes on, the opposite one back; the other two go on downward (across)
 * or toward where the text ends (down or up). `mirrored` (a chart following right-to-left text) swaps left and right.
 *
 * @example
 * chartKeySteps("left-to-right", false); // { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }
 */
export function chartKeySteps(direction: ChartDirection, mirrored: boolean): Record<string, 1 | -1> {
  const turn = (key: string) => (mirrored && (key === "ArrowRight" || key === "ArrowLeft") ? BACK[key]! : key);
  const ahead = AHEAD[direction];
  const across = ahead === "ArrowRight" || ahead === "ArrowLeft";
  const beside = across ? "ArrowDown" : "ArrowRight";
  return {
    [turn(ahead)]: 1,
    [turn(BACK[ahead]!)]: -1,
    [turn(beside)]: 1,
    [turn(BACK[beside]!)]: -1,
  };
}
