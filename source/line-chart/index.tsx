"use client";
import { isFilled } from "@sharadox/graphical-user-interface-web-library/box";
import { chartFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction";
import { ChartFrame } from "@sharadox/graphical-user-interface-web-library/chart-frame";
import { chartColors } from "@sharadox/graphical-user-interface-web-library/chart-palette";
import { seriesTable, seriesTip } from "@sharadox/graphical-user-interface-web-library/chart-series";
import { lineChartModel } from "@sharadox/graphical-user-interface-web-library/line-chart-model";
import type { LineChartProperties } from "@sharadox/graphical-user-interface-web-library/line-chart/type";
import { formatValue } from "@sharadox/graphical-user-interface-web-library/value-format";

/**
 * A line chart: a line per series through its value in each category (each in the middle of its band), with a point
 * on each value (`points`: `automatic` by default, hiding every dot while neighboring points sit closer than a dot's
 * own size; `always`; or `never`; the point hovered or reached always shows its dot) and, with `area`, the area down to the baseline. Its
 * `direction` (Box's words) says the way its categories run: across (`left-to-right`, `right-to-left`; the values
 * upward) or down or up (`top-to-bottom`, `bottom-to-top`; the values from where the text starts); none follows the
 * text's direction (mirrored where it runs right to left, with no flash). Each series in its own color or the
 * palette's next (`CHART_PALETTE`, from the chart's color on). Axes with the categories and round values and a grid by
 * default; the pointer finds the nearest point anywhere over the drawing, and it, or the keyboard reaching a point,
 * shows its category, series and value in a tip (screen readers hear it) and focuses its series, as hovering its
 * legend entry does; a legend names the series where there is more than one; screen readers get every value in a
 * table. Values read as plain numbers, or as a `currency`, a `unit` or a `format` of your own, in the `locale`. Drawn
 * in SVG (the lines drawing themselves in where motion is welcome), or by the graphics card past
 * `CHART_WEB_GL_THRESHOLD` marks or with `renderer="web-gl"`.
 *
 * Its points, lines and areas are marks (see `markProperties`), and follow one rule: on a filled chart, points and
 * lines are filled, and while a series is focused every other one's turn transparent (their pressed tint); on any
 * other variant, they rest transparent in their pressed tint and fill while their series is focused. Areas rest
 * transparent in their pressed tint on every variant and fill while their series is focused. Each legend swatch
 * follows its series' marks.
 *
 * It builds on Box: every base property goes to its figure (outlined index 32, padded 16) and wins over its
 * defaults. Its parts, each with every base property after the figure's look: `mark` (each point, line and area, in
 * its series' color), `legendBox`, `legendItem` and `bubble` (the tip).
 *
 * @example
 * <LineChart label="Visits" labels={["Mon", "Tue"]} series={[{ label: "Visits", values: [120, 180] }]} area />
 * <LineChart label="Visits" labels={days} series={series} points="never" />
 */
export function LineChart({
  labels,
  series,
  area = false,
  points = "automatic",
  direction,
  axes = true,
  grid = true,
  legend = series.length > 1,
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
    base.mark?.color ?? base.color,
    series.map((each) => each.color),
    { filled: base.mark?.color === undefined && isFilled(base.variant) },
  );
  return (
    <ChartFrame
      {...base}
      direction={direction}
      flow={(now) => chartFlow(now, "left-to-right")}
      model={(size, flow) =>
        lineChartModel({
          ...size,
          labels,
          series,
          colors,
          area,
          points,
          direction: flow.direction,
          axes,
          grid,
          valueText: text,
        })
      }
      tip={(item) => seriesTip(labels, series, item % labels.length, Math.floor(item / labels.length), text)}
      {...(legend && { entries: series.map((each, index) => ({ label: each.label, color: colors[index]! })) })}
      table={() => seriesTable(labels, series, text)}
    />
  );
}
