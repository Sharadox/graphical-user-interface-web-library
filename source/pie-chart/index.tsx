"use client";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, isFilled, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { ChartFrame, markProperties } from "@sharadox/graphical-user-interface-web-library/chart-frame";
import type { ChartCanvas, ChartPoint } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";
import { chartColors } from "@sharadox/graphical-user-interface-web-library/chart-palette";
import type { PieChartProperties } from "@sharadox/graphical-user-interface-web-library/pie-chart/type";
import { formatShare, formatValue } from "@sharadox/graphical-user-interface-web-library/value-format";
import styles from "./index.module.scss";

/** The share of the radius a donut's hole takes by default. */
const DONUT = 0.6;

/** A number short enough for a path. */
const short = (number: number) => Number(number.toFixed(2));

/**
 * A pie chart (a donut with `donut` or an `innerRadius`): a slice per positive value, clockwise from the top
 * (counterclockwise right to left), each in its own color or the palette's next (`CHART_PALETTE`, from the chart's
 * color on). Hovering a slice or reaching it with the keyboard shows its value and share in a tip; a legend names the
 * slices (below by default); screen readers get every value and share in a table. Values read as plain numbers, or as
 * a `currency`, a `unit` or a `format` of your own, in the `locale`.
 *
 * It builds on Box: every base property goes to its figure (outlined index medium, padded 16) and wins over its
 * defaults. Its parts, each with every base property after the figure's look: `mark` (each slice,
 * in its own color: filled on a filled chart, the others turning transparent while one is hovered or reached (or its
 * legend entry hovered); else transparent in its pressed tint, filling while focused; its swatch follows it; see
 * `markProperties`), `legendBox`, `legendItem` and `bubble` (the tip).
 *
 * @example
 * <PieChart label="Spending" donut currency="EUR" data={[{ label: "Rent", value: 800 }, { label: "Food", value: 300 }]} />
 */
export function PieChart({
  data,
  donut = false,
  innerRadius,
  legend = true,
  mark,
  locale,
  currency,
  unit,
  unitDisplay,
  fractionDigits,
  format,
  ...base
}: PieChartProperties) {
  const valueFormat = { locale, currency, unit, unitDisplay, fractionDigits, format };
  const total = data.reduce((sum, slice) => sum + Math.max(0, slice.value), 0);
  const colors = chartColors(
    mark?.color ?? base.color,
    data.map((slice) => slice.color),
    { filled: mark?.color === undefined && isFilled(base.variant) },
  );
  const value = (each: number) => formatValue(each, valueFormat);
  const share = (each: number) => formatShare(total > 0 ? Math.max(0, each) / total : 0, valueFormat);
  const drawn = data.map((slice, index) => ({ ...slice, color: colors[index]! })).filter((slice) => slice.value > 0);
  const hole = innerRadius ?? (donut ? DONUT : 0);

  const draw = ({ width, height, rightToLeft, item }: ChartCanvas) => {
    const center = { x: width / 2, y: height / 2 };
    const outer = Math.max(0, Math.min(width, height) / 2 - 1);
    const inner = outer * hole;
    // A point at a radius and an angle (0 at the top), clockwise, or counterclockwise right to left.
    const at = (radius: number, angle: number): ChartPoint => ({
      x: short(center.x + (rightToLeft ? -1 : 1) * radius * Math.sin(angle)),
      y: short(center.y - radius * Math.cos(angle)),
    });
    const sweep = rightToLeft ? 0 : 1;
    const arc = (radius: number, to: ChartPoint, large: number, turn: number) =>
      `A ${short(radius)} ${short(radius)} 0 ${large} ${turn} ${to.x} ${to.y}`;
    const point = ({ x, y }: ChartPoint) => `${x} ${y}`;
    let angle = 0;
    const anchors: ChartPoint[] = [];
    const content = drawn.map((slice, index) => {
      const from = angle;
      const to = (angle += (slice.value / total) * 2 * Math.PI);
      anchors.push(at((outer + inner) / 2, (from + to) / 2));
      const large = to - from > Math.PI ? 1 : 0;
      // A whole circle can't be one arc: two halves (and the hole's two, the other way round).
      const whole = to - from >= 2 * Math.PI - 1e-9;
      const path = whole
        ? [
            `M ${point(at(outer, 0))}`,
            arc(outer, at(outer, Math.PI), 0, sweep),
            arc(outer, at(outer, 0), 0, sweep),
            "Z",
            ...(inner > 0
              ? [
                  `M ${point(at(inner, 0))}`,
                  arc(inner, at(inner, Math.PI), 0, 1 - sweep),
                  arc(inner, at(inner, 0), 0, 1 - sweep),
                  "Z",
                ]
              : []),
          ]
        : [
            `M ${point(at(outer, from))}`,
            arc(outer, at(outer, to), large, sweep),
            ...(inner > 0
              ? [`L ${point(at(inner, to))}`, arc(inner, at(inner, from), large, 1 - sweep)]
              : [`L ${point(center)}`]),
            "Z",
          ];
      return (
        <Box
          key={index}
          as="path"
          {...markProperties(item(index), partProperties(base, mark), base.variant)}
          color={slice.color}
          d={path.join(" ")}
          {...(whole && { fillRule: "evenodd" })}
          className={classNames(styles.slice, mark?.className)}
        />
      );
    });
    return { content: <g className={styles.pie}>{content}</g>, anchors };
  };

  return (
    <ChartFrame
      {...base}
      tips={drawn.map((slice) => `${slice.label}: ${value(slice.value)} (${share(slice.value)})`)}
      {...(legend && { entries: drawn.map(({ label, color }) => ({ label, color })) })}
      table={{
        head: ["", "", ""],
        rows: data.map((slice) => [slice.label, value(slice.value), share(slice.value)]),
      }}
      draw={draw}
    />
  );
}
