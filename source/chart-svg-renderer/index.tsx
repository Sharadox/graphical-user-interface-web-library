import type { CSSProperties } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box } from "@sharadox/graphical-user-interface-web-library/box";
import { shapePath, short } from "@sharadox/graphical-user-interface-web-library/chart-geometry";
import type { ChartMark } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import type { ChartSvgRendererProperties } from "@sharadox/graphical-user-interface-web-library/chart-svg-renderer/type";
import styles from "./index.module.scss";

/** A whole turn, in radians. */
const TURN = 2 * Math.PI;

/** The SVG element and attributes that draw a mark's shape. */
function shapeProperties({ shape, grow, quiet }: ChartMark): Record<string, unknown> {
  switch (shape.kind) {
    case "rectangle":
      return { as: "rect", x: shape.x, y: shape.y, width: shape.width, height: shape.height, "data-grow": grow };
    case "circle":
      return { as: "circle", cx: shape.x, cy: shape.y, r: shape.radius, ...(quiet && { "data-quiet": "" }) };
    case "sector":
      return {
        as: "path",
        d: shapePath(shape),
        ...(Math.abs(shape.to - shape.from) >= TURN - 1e-9 && { fillRule: "evenodd" }),
      };
    case "area":
      return { as: "path", d: shapePath(shape), "data-area": "" };
    case "line":
      return { as: "path", d: shapePath(shape), pathLength: 1, "data-line": "" };
  }
}

/**
 * Draws a chart's marks in SVG, each a Box drawn as its shape (a bar a `rect`, a point a `circle`, a slice, a line or
 * an area a `path`) with every look of the interface: its variant, color and state, a gradient color's gradient,
 * its outline and corner style (a bar's four corners round with the corner style, the radius never past half its
 * smaller side, so a thin bar has round ends and a wide one round corners and straight sides: never an oval), a
 * line's thickness, and their entry animations where motion is welcome. The default renderer.
 *
 * @example
 * <svg><ChartSvgRenderer model={model} look={(mark, index) => ({ color: mark.color })} /></svg>
 */
export function ChartSvgRenderer({ model, look }: ChartSvgRendererProperties) {
  return (
    <g data-marks="" className={classNames(model.kind === "pie" && styles.pie)}>
      {model.marks.map((mark, index) => {
        const own = look(mark, index);
        const { shape } = mark;
        const half =
          shape.kind === "rectangle" &&
          ({ "--chart-mark-half": `${short(Math.min(shape.width, shape.height) / 2)}px` } as CSSProperties);
        return (
          <Box
            key={index}
            {...own}
            {...shapeProperties(mark)}
            {...(half && { style: { ...(own.style as CSSProperties), ...half } })}
            className={classNames(styles[mark.role], own.className as string | undefined)}
          />
        );
      })}
    </g>
  );
}
