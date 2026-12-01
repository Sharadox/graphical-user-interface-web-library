"use client";
import { isFilled } from "@sharadox/graphical-user-interface-web-library/box";
import { chartFlow, isHorizontalFlow } from "@sharadox/graphical-user-interface-web-library/chart-direction";
import { ChartFrame } from "@sharadox/graphical-user-interface-web-library/chart-frame";
import { chartColors } from "@sharadox/graphical-user-interface-web-library/chart-palette";
import { pieChartModel } from "@sharadox/graphical-user-interface-web-library/pie-chart-model";
import type { PieChartProperties } from "@sharadox/graphical-user-interface-web-library/pie-chart/type";
import { formatShare, formatValue } from "@sharadox/graphical-user-interface-web-library/value-format";

/** The share of the radius a donut's hole takes by default. */
const DONUT = 0.6;

/**
 * A pie chart (a donut with `donut` or an `innerRadius`): a slice per positive value, clockwise from the top, each in
 * its own color or the palette's next (`CHART_PALETTE`, from the chart's color on). With `direction`
 * `right-to-left` it turns counterclockwise, `left-to-right` clockwise; none (or down or up) follows the text's
 * direction (mirrored, so counterclockwise, where it runs right to left, with no flash). Hovering a slice or reaching
 * it with the keyboard shows its value and share in a tip (screen readers hear it); a legend names the slices (below
 * by default); screen readers get every value and share in a table. Values read as plain numbers, or as a
 * `currency`, a `unit` or a `format` of your own, in the `locale`. Drawn in SVG, or by the graphics card past
 * `CHART_WEB_GL_THRESHOLD` slices or with `renderer="web-gl"`.
 *
 * It builds on Box: every base property goes to its figure (outlined index medium, padded 16) and wins over its
 * defaults. Its parts, each with every base property after the figure's look: `mark` (each slice, in its own color:
 * filled on a filled chart, the others turning transparent while one is hovered or reached (or its legend entry
 * hovered); else transparent in its pressed tint, filling while focused; its swatch follows it; see
 * `markProperties`), `legendBox`, `legendItem` and `bubble` (the tip).
 *
 * @example
 * <PieChart label="Spending" donut currency="EUR" data={[{ label: "Rent", value: 800 }, { label: "Food", value: 300 }]} />
 */
export function PieChart({
  data,
  donut = false,
  innerRadius,
  direction,
  legend = true,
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
    base.mark?.color ?? base.color,
    data.map((slice) => slice.color),
    { filled: base.mark?.color === undefined && isFilled(base.variant) },
  );
  const value = (each: number) => formatValue(each, valueFormat);
  const share = (each: number) => formatShare(total > 0 ? Math.max(0, each) / total : 0, valueFormat);
  const drawn = data.map((slice, index) => ({ ...slice, color: colors[index]! })).filter((slice) => slice.value > 0);
  const hole = innerRadius ?? (donut ? DONUT : 0);
  return (
    <ChartFrame
      {...base}
      direction={direction}
      flow={(now) => chartFlow(now !== undefined && isHorizontalFlow(now) ? now : undefined, "left-to-right")}
      model={({ width, height }, flow) =>
        pieChartModel({ width, height, slices: drawn, hole, direction: flow.direction })
      }
      tip={(item) => `${drawn[item]!.label}: ${value(drawn[item]!.value)} (${share(drawn[item]!.value)})`}
      {...(legend && { entries: drawn.map(({ label, color }) => ({ label, color })) })}
      table={() => ({
        head: ["", "", ""],
        rows: data.map((slice) => [slice.label, value(slice.value), share(slice.value)]),
      })}
    />
  );
}
