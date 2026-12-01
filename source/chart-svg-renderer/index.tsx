import { useMemo, type CSSProperties, type ReactElement } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box } from "@sharadox/graphical-user-interface-web-library/box";
import { chartBatches } from "@sharadox/graphical-user-interface-web-library/chart-batch";
import { isHorizontalFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction";
import { shapePath, short } from "@sharadox/graphical-user-interface-web-library/chart-geometry";
import type { ChartMark } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import type { ChartMarkStatus } from "@sharadox/graphical-user-interface-web-library/chart-interaction/type";
import type { ChartSvgRendererProperties } from "@sharadox/graphical-user-interface-web-library/chart-svg-renderer/type";
import styles from "./index.module.scss";

/** A whole turn, in radians. */
const TURN = 2 * Math.PI;

/** A mark as a lean SVG element of its shape (its look comes from its group). */
function shapeElement(mark: ChartMark, key: number, own: Record<string, unknown>): ReactElement {
  const { shape, grow } = mark;
  const className = styles[mark.role];
  switch (shape.kind) {
    case "rectangle":
      return (
        <rect
          key={key}
          {...own}
          className={className}
          x={shape.x}
          y={shape.y}
          width={shape.width}
          height={shape.height}
          data-grow={grow}
          style={{ "--chart-mark-half": `${short(Math.min(shape.width, shape.height) / 2)}px` } as CSSProperties}
        />
      );
    case "circle":
      return <circle key={key} {...own} className={className} cx={shape.x} cy={shape.y} r={shape.radius} />;
    case "sector":
      return (
        <path
          key={key}
          {...own}
          className={className}
          d={shapePath(shape)}
          {...(Math.abs(shape.to - shape.from) >= TURN - 1e-9 && { fillRule: "evenodd" })}
        />
      );
    case "area":
      return <path key={key} {...own} className={className} d={shapePath(shape)} data-area="" />;
    case "line":
      return <path key={key} {...own} className={className} d={shapePath(shape)} pathLength={1} data-line="" />;
  }
}

/**
 * Draws a chart's marks in SVG with every look of the interface, lean enough for thousands: marks drawn alike (one
 * role, color and status; see `chartBatches`) share one Box group carrying their look (variant, color, state, a
 * gradient color's gradient, outline), which their fill and stroke inherit; each mark is a plain element of its shape
 * (a bar a `rect` whose four corners round with the corner style, never past half its smaller side, never an oval; a
 * point a `circle`; a slice, a line or an area a `path`), made once per model. The mark hovered or reached rests in
 * its focus with the others and is drawn again over everything in its hover look, so moving between marks changes
 * two groups at most; a quiet point (a line chart's without `points`) is drawn only then. Where motion is welcome,
 * entry animations run per group, never per mark (the bars grow together from their baseline, points and areas fade
 * in, each line draws itself in, the pie turns in). The default renderer.
 *
 * @example
 * <svg><ChartSvgRenderer model={model} statusOf={statusOf} look={look} paint={paint} /></svg>
 */
export function ChartSvgRenderer({ model, statusOf, look, paint }: ChartSvgRendererProperties) {
  const { marks } = model;
  // Each mark's element, made once per model: unchanged groups hand React the very same elements.
  const shapes = useMemo(
    () =>
      marks.map((mark, index) =>
        shapeElement(mark, index, mark.item === undefined ? {} : { "data-chart-item": mark.item }),
      ),
    [marks],
  );
  const statuses = marks.map(statusOf);
  const rest = (status: ChartMarkStatus) => (status === "hover" ? "self" : status);
  const batches = chartBatches(marks, (mark, index) =>
    mark.quiet ? undefined : `${mark.role} ${mark.color} ${rest(statuses[index]!)}`,
  );
  const hovered = statuses.indexOf("hover");
  // Bars grow in together from their baseline: one animation, never one per bar.
  const layout = model.kind === "bar" ? model.layout : undefined;
  const across = layout && isHorizontalFlow(layout.direction);
  const growth =
    layout &&
    ({
      "--chart-grow-origin": across ? `0px ${layout.baseline}px` : `${layout.baseline}px 0px`,
      "--grow-scale": across ? "1 0" : "0 1",
    } as CSSProperties);
  const group = (
    mark: ChartMark,
    status: ChartMarkStatus,
    name: string,
    own: Record<string, unknown>,
    fades = false,
  ) => {
    const properties = look(mark.role, mark.color, status, paint(name));
    return {
      ...properties,
      ...own,
      "data-chart-group": "",
      className: classNames(
        styles.group,
        mark.role === "line" && styles.lines,
        fades && (mark.role === "point" || mark.role === "area") && styles.fades,
        properties.className as string,
      ),
    };
  };
  return (
    <g
      data-marks=""
      className={classNames(model.kind === "pie" && styles.pie, growth && styles.grow)}
      {...(growth && { style: growth })}
    >
      {batches.map(({ marks: members }, index) => {
        const first = marks[members[0]!]!;
        // Keyed by what it draws, not its status: a group changing its look keeps its elements.
        return (
          <Box
            key={`${first.role} ${first.color} ${members[0]}`}
            as="g"
            {...group(first, rest(statuses[members[0]!]!), `group-${index}`, {}, true)}
          >
            {members.map((member) => shapes[member])}
          </Box>
        );
      })}
      {hovered >= 0 && (
        <Box as="g" {...group(marks[hovered]!, "hover", "overlay", { "data-chart-overlay": "" })}>
          {shapeElement(marks[hovered]!, hovered, { "data-chart-overlay-item": marks[hovered]!.item })}
        </Box>
      )}
    </g>
  );
}
