import type { InterfaceConfiguration } from "@sharadox/graphical-user-interface-web-library/interface-configuration/type";
import type {
  GradientLine,
  InterfaceGradient,
} from "@sharadox/graphical-user-interface-web-library/interface-gradient/type";

/** The turns in one unit of each CSS angle. */
const TURNS: Readonly<Record<string, number>> = { deg: 1 / 360, grad: 1 / 400, rad: 1 / (2 * Math.PI), turn: 1 };

/** Rounded to the millionth, so the ends of a line at a right angle are whole. */
const round = (value: number) => Math.round(value * 1e6) / 1e6 + 0;

/**
 * The id of a gradient color's paint server: what its icons are filled with (`fill: url(#…)`), as its text is
 * painted with its gradient.
 *
 * @example
 * interfaceGradientId("rainbow"); // "interface-gradient-rainbow"
 */
export function interfaceGradientId(name: string): string {
  return `interface-gradient-${name}`;
}

/**
 * The line a CSS gradient angle draws across a box (0deg upward, 90deg to the right, clockwise), its ends as shares of
 * the box's sides, for an SVG gradient drawn over each shape. Anything but an angle (a variable, a keyword) draws the
 * default, to the right.
 *
 * @example
 * gradientLine("90deg"); // { x1: 0, y1: 0.5, x2: 1, y2: 0.5 }
 */
export function gradientLine(angle: string | undefined): GradientLine {
  const [, amount, unit] = /^(-?[\d.]+)(deg|grad|rad|turn)$/.exec(angle?.trim() ?? "") ?? ["90deg", "90", "deg"];
  const radians = Number(amount) * TURNS[unit!]! * 2 * Math.PI;
  const x = Math.sin(radians) / 2;
  const y = Math.cos(radians) / 2;
  return { x1: round(0.5 - x), y1: round(0.5 + y), x2: round(0.5 + x), y2: round(0.5 - y) };
}

/**
 * The paint server of every color with a gradient of its own: its colors at the color's alpha, along the interface's
 * `gradient-angle`, the same gradient its text is painted with. `InterfaceGradients` draws them.
 *
 * @example
 * interfaceGradients(defineInterface()); // [{ id: "interface-gradient-rainbow", line: { x1: 0, … }, stops: [ "rgb(var(--red-color-rgb) / …)", … ] }]
 */
export function interfaceGradients(configuration: InterfaceConfiguration): InterfaceGradient[] {
  const line = gradientLine(configuration.values["gradient-angle"]);
  return Object.entries(configuration.colors).flatMap(([name, color]) =>
    color.gradient
      ? [
          {
            id: interfaceGradientId(name),
            line,
            stops: color.gradient.map((stop) => `rgb(var(--${stop}-color-rgb) / var(--${name}-color-rgb-alpha))`),
          },
        ]
      : [],
  );
}
