"use client";
import { isFilled } from "@sharadox/graphical-user-interface-web-library/box";
import { barChartModel } from "@sharadox/graphical-user-interface-web-library/bar-chart-model";
import type { BarChartProperties } from "@sharadox/graphical-user-interface-web-library/bar-chart/type";
import { chartFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction";
import { ChartFrame } from "@sharadox/graphical-user-interface-web-library/chart-frame";
import { chartColors } from "@sharadox/graphical-user-interface-web-library/chart-palette";
import { seriesTable, seriesTip } from "@sharadox/graphical-user-interface-web-library/chart-series";
import { formatValue } from "@sharadox/graphical-user-interface-web-library/value-format";

/**
 * A bar chart: a bar per category and series, standing up from the baseline (`vertical`, the default) or lying from
 * the side the text starts at (`horizontal`), the series side by side or `stacked` (negative values below the
 * baseline). Its `direction` (Box's words) says the way its categories run, and wins over the orientation: across
 * (`left-to-right`, `right-to-left`) the bars stand, down or up (`top-to-bottom`, `bottom-to-top`) they lie; none
 * follows the text's direction (mirrored where it runs right to left, with no flash). Each series in its own color or
 * the palette's next (`CHART_PALETTE`, from the chart's color on). Axes with the categories and round values and a
 * grid by default; hovering a bar or reaching it with the keyboard shows its category, series and value in a tip
 * (and screen readers hear it); a legend names the series where there is more than one; screen readers get every
 * value in a table. Values read as plain numbers, or as a `currency`, a `unit` or a `format` of your own, in the
 * `locale`. Drawn in SVG (each bar's four corners the corner style's, the radius never past half its smaller side,
 * growing in from the baseline where motion is welcome), or by the graphics card past `CHART_WEB_GL_THRESHOLD` bars
 * or with `renderer="web-gl"`.
 *
 * It builds on Box: every base property goes to its figure (outlined index medium, padded 16) and wins over its
 * defaults. Its parts, each with every base property after the figure's look: `mark` (each bar in its series' color:
 * filled on a filled chart, the others turning transparent while one is hovered or reached; else transparent in its
 * pressed tint, filling while hovered or reached; hovering a legend entry focuses every bar of its series, and its
 * swatch follows; see `markProperties`), `legendBox`, `legendItem` and `bubble` (the tip).
 *
 * @example
 * <BarChart label="Sales" labels={["Jan", "Feb"]} series={[{ label: "Shop", values: [10, 40] }]} currency="EUR" />
 */
export function BarChart({
  labels,
  series,
  orientation = "vertical",
  direction,
  stacked = false,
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
}: BarChartProperties) {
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
      flow={(now) => chartFlow(now, orientation === "horizontal" ? "top-to-bottom" : "left-to-right")}
      model={(size, flow) =>
        barChartModel({
          ...size,
          labels,
          series,
          colors,
          stacked,
          direction: flow.direction,
          axes,
          grid,
          valueText: text,
        })
      }
      tips={labels.flatMap((_, category) =>
        series.map((__, order) => seriesTip(labels, series, category, order, text)),
      )}
      {...(legend && { entries: series.map((each, index) => ({ label: each.label, color: colors[index]! })) })}
      table={seriesTable(labels, series, text)}
    />
  );
}
