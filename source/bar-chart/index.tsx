"use client";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, isFilled, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { BarChartProperties } from "@sharadox/graphical-user-interface-web-library/bar-chart/type";
import { chartAxes } from "@sharadox/graphical-user-interface-web-library/chart-axis";
import { ChartFrame, markProperties } from "@sharadox/graphical-user-interface-web-library/chart-frame";
import type { ChartCanvas, ChartPoint } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";
import { chartColors } from "@sharadox/graphical-user-interface-web-library/chart-palette";
import { seriesTable, seriesTip, seriesValue } from "@sharadox/graphical-user-interface-web-library/chart-series";
import { formatValue } from "@sharadox/graphical-user-interface-web-library/value-format";
import styles from "./index.module.scss";

/**
 * A bar chart: a bar per category and series, standing up from the bottom (`vertical`, the default) or lying from the
 * side the text starts at (`horizontal`), the series side by side or `stacked` (negative values below the baseline).
 * Each series in its own color or the palette's next (`CHART_PALETTE`, from the chart's color on). Axes with the
 * categories and round values and a grid by default; hovering a bar or reaching it with the keyboard shows its
 * category, series and value in a tip; a legend names the series where there is more than one; screen readers get
 * every value in a table. Values read as plain numbers, or as a `currency`, a `unit` or a `format` of your own, in the
 * `locale`. The bars grow in from the baseline where motion is welcome.
 *
 * It builds on Box: every base property goes to its figure (outlined index medium, padded 16) and wins over its
 * defaults. Its parts, each with every base property after the figure's look: `mark` (each bar in
 * its series' color, its corners the corner style's: filled on a filled chart, the others turning transparent while
 * one is hovered or reached; else transparent in its pressed tint, filling while hovered or reached; hovering a legend
 * entry focuses every bar of its series, and its swatch follows; see `markProperties`), `legendBox`, `legendItem` and
 * `bubble` (the tip).
 *
 * @example
 * <BarChart label="Sales" labels={["Jan", "Feb"]} series={[{ label: "Shop", values: [10, 40] }]} currency="EUR" />
 */
export function BarChart({
  labels,
  series,
  orientation = "vertical",
  stacked = false,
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
}: BarChartProperties) {
  const valueFormat = { locale, currency, unit, unitDisplay, fractionDigits, format };
  const text = (value: number) => formatValue(value, valueFormat);
  const colors = chartColors(
    mark?.color ?? base.color,
    series.map((each) => each.color),
    { filled: mark?.color === undefined && isFilled(base.variant) },
  );
  const at = (category: number, index: number) => seriesValue(series[index]!, category);
  // Category by category, series by series: the keyboard's order.
  const items = labels.flatMap((category, index) =>
    series.map((each, order) => ({ category: index, series: order, value: at(index, order) })),
  );
  // Stacked, each category's positive values add up above the baseline and its negative ones below.
  const totals = labels.map((_, category) =>
    series.reduce<[number, number]>(
      ([low, high], __, index) => {
        const value = at(category, index);
        return value < 0 ? [low + value, high] : [low, high + value];
      },
      [0, 0],
    ),
  );
  const values = stacked ? totals.flat() : items.map((item) => item.value);
  const upright = orientation === "vertical";

  const draw = (canvas: ChartCanvas) => {
    const { value, slot, content } = chartAxes({
      canvas,
      categories: labels,
      lowest: Math.min(0, ...values),
      highest: Math.max(0, ...values),
      valueText: text,
      orientation,
      axes,
      grid,
    });
    const stacks = labels.map(() => [0, 0]);
    const anchors: ChartPoint[] = [];
    const bars = items.map((item, index) => {
      const stack = stacks[item.category]!;
      const side = item.value < 0 ? 0 : 1;
      const from = stacked ? stack[side]! : 0;
      const to = from + item.value;
      if (stacked) stack[side] = to;
      const across = stacked ? slot(item.category, 0, 1) : slot(item.category, item.series, series.length);
      const [one, other] = [value(from), value(to)];
      const low = Math.min(one, other);
      const size = Math.abs(one - other);
      const physicalEnd = Math.sign(other - one);
      const grow = upright ? (item.value < 0 ? "down" : "up") : physicalEnd < 0 ? "left" : "right";
      anchors.push(upright ? { x: across.start + across.size / 2, y: low } : { x: low + size / 2, y: across.start });
      const box = upright
        ? { x: across.start, y: low, width: across.size, height: size }
        : { x: low, y: across.start, width: size, height: across.size };
      return (
        <Box
          key={index}
          as="rect"
          {...markProperties(canvas.item(index), partProperties(base, mark), base.variant)}
          color={colors[item.series]}
          {...box}
          data-grow={grow}
          className={classNames(styles.bar, mark?.className)}
        />
      );
    });
    return {
      content: (
        <>
          {content}
          <g>{bars}</g>
        </>
      ),
      anchors,
    };
  };

  return (
    <ChartFrame
      {...base}
      tips={items.map((item) => seriesTip(labels, series, item.category, item.series, text))}
      groups={items.map((item) => item.series)}
      {...(legend && { entries: series.map((each, index) => ({ label: each.label, color: colors[index]! })) })}
      table={seriesTable(labels, series, text)}
      draw={draw}
    />
  );
}
