"use client";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, isFilled, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { chartAxes } from "@sharadox/graphical-user-interface-web-library/chart-axis";
import { ChartFrame, markProperties, markVariant } from "@sharadox/graphical-user-interface-web-library/chart-frame";
import type {
  ChartCanvas,
  ChartFocus,
  ChartPoint,
} from "@sharadox/graphical-user-interface-web-library/chart-frame/type";
import { chartColors } from "@sharadox/graphical-user-interface-web-library/chart-palette";
import { seriesTable, seriesTip, seriesValue } from "@sharadox/graphical-user-interface-web-library/chart-series";
import type { LineChartProperties } from "@sharadox/graphical-user-interface-web-library/line-chart/type";
import { formatValue } from "@sharadox/graphical-user-interface-web-library/value-format";
import type { BoxVariant } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import styles from "./index.module.scss";

/**
 * A line's variant: filled (its color's fill, as it always draws) on every variant, except on a filled chart while
 * another series is focused (then transparent, in its pressed tint, as the other marks there).
 */
function lineVariant(variant: unknown, focus: ChartFocus | undefined): Responsive<BoxVariant> {
  if (focus !== "other") return "filled";
  const flip = (each: BoxVariant): BoxVariant => (each === "filled" ? "transparent" : "filled");
  const rest = markVariant(variant);
  if (typeof rest !== "object") return flip(rest);
  return Object.fromEntries(Object.entries(rest).map(([width, each]) => [width, flip(each)])) as Responsive<BoxVariant>;
}

/** A number short enough for a path. */
const short = (number: number) => Number(number.toFixed(2));

/**
 * A line chart: a line per series through its value in each category (each in the middle of its band, from the right
 * in right-to-left text), with a point on each value (only while hovered or reached without `points`) and, with
 * `area`, the area down to the baseline. Each series in its own color or the palette's next (`CHART_PALETTE`, from the
 * chart's color on). Axes with the categories and round values and a grid by default; hovering a point or reaching it
 * with the keyboard shows its category, series and value in a tip and focuses its series, as hovering its legend entry
 * does; a legend names the series where there is more than one; screen readers get every value in a table. Values
 * read as plain numbers, or as a `currency`, a `unit` or a `format` of your own, in the `locale`. The lines draw
 * themselves in where motion is welcome.
 *
 * Its points, lines and areas are marks (see `markProperties`): on a filled chart, points are filled and lines in
 * their color, and while a series is focused every other one's points and line turn transparent (their pressed tint);
 * on any other variant, points rest transparent in their pressed tint and fill while their series is focused, lines
 * keeping their color. Areas rest transparent in their pressed tint on every variant and fill while their series is
 * focused. Each legend swatch follows its series.
 *
 * It builds on Box: every base property goes to its figure (outlined index medium, padded 16) and wins over its
 * defaults. Its parts, each with every base property after the figure's look: `mark` (each point and each area, in
 * its series' color), `legendBox`, `legendItem` and `bubble` (the tip).
 *
 * @example
 * <LineChart label="Visits" labels={["Mon", "Tue"]} series={[{ label: "Visits", values: [120, 180] }]} area />
 */
export function LineChart({
  labels,
  series,
  area = false,
  points = true,
  axes = true,
  grid = true,
  legend = series.length > 1,
  mark,
  locale,
  currency,
  unit,
  unitDisplay,
  fractionDigits,
  format,
  ...base
}: LineChartProperties) {
  const valueFormat = { locale, currency, unit, unitDisplay, fractionDigits, format };
  const text = (value: number) => formatValue(value, valueFormat);
  const colors = chartColors(
    mark?.color ?? base.color,
    series.map((each) => each.color),
    { filled: mark?.color === undefined && isFilled(base.variant) },
  );
  const values = series.flatMap((each) => labels.map((_, category) => seriesValue(each, category)));

  const draw = (canvas: ChartCanvas) => {
    const { value, baseline, slot, content } = chartAxes({
      canvas,
      categories: labels,
      lowest: Math.min(0, ...values),
      highest: Math.max(0, ...values),
      valueText: text,
      orientation: "vertical",
      axes,
      grid,
    });
    const radius = short(canvas.fontSize / 3);
    const anchors: ChartPoint[] = [];
    const lines = series.map((each, order) => {
      const places = labels.map((_, category) => {
        const { start, size } = slot(category, 0, 1);
        return { x: short(start + size / 2), y: short(value(seriesValue(each, category))) };
      });
      anchors.push(...places.map(({ x, y }) => ({ x, y: y - radius })));
      const line = places.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
      const ground = short(baseline);
      const first = places[0]!;
      const last = places[places.length - 1]!;
      return (
        <g key={order} data-series="" data-color={colors[order]} className={styles.series}>
          {area && places.length > 0 && (
            <Box
              as="path"
              {...markProperties(
                { ...canvas.paint(`area-${order}`, "--chart-mark-paint"), ...canvas.focus(order) },
                partProperties(base, mark),
                undefined,
              )}
              color={colors[order]}
              data-area=""
              d={`M ${first.x} ${ground} L ${line.slice(2)} L ${last.x} ${ground} Z`}
              className={classNames(styles.area, mark?.className)}
            />
          )}
          <Box
            as="path"
            variant={lineVariant(base.variant, canvas.focus(order)["data-chart-focus"] as ChartFocus | undefined)}
            {...canvas.paint(`line-${order}`, "--chart-mark-paint")}
            {...canvas.focus(order)}
            state="active"
            color={colors[order]}
            data-line=""
            className={styles.line}
            d={line}
            pathLength={1}
          />
          {places.map(({ x, y }, category) => {
            const index = order * labels.length + category;
            return (
              <Box
                key={category}
                as="circle"
                {...markProperties(
                  { ...canvas.item(index), ...canvas.focus(order) },
                  partProperties(base, mark),
                  base.variant,
                )}
                color={colors[order]}
                cx={x}
                cy={y}
                r={radius}
                {...(!points && { "data-quiet": "" })}
                className={classNames(styles.point, mark?.className)}
              />
            );
          })}
        </g>
      );
    });
    return {
      content: (
        <>
          {content}
          {lines}
        </>
      ),
      anchors,
    };
  };

  return (
    <ChartFrame
      {...base}
      groups={series.flatMap((_, order) => labels.map(() => order))}
      tips={series.flatMap((_, order) =>
        labels.map((__, category) => seriesTip(labels, series, category, order, text)),
      )}
      {...(legend && { entries: series.map((each, index) => ({ label: each.label, color: colors[index]! })) })}
      table={seriesTable(labels, series, text)}
      draw={draw}
    />
  );
}
