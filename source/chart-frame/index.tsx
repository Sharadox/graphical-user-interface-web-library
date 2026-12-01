"use client";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { classNames } from "@sharadox/web-library/class-name";
import {
  Box,
  defined,
  insidePartProperties,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import type { BoxVariant, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import type { ChartFocus, ChartFrameProperties } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";
import { gradientLine, parseGradient } from "@sharadox/graphical-user-interface-web-library/chart-paint";
import type { ChartGradient } from "@sharadox/graphical-user-interface-web-library/chart-paint/type";
import {
  floatingBackgroundColor,
  floatingVariant,
} from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { focusedByPointer } from "@sharadox/graphical-user-interface-web-library/focus-source";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import styles from "./index.module.scss";

/** The drawing's size before it is measured (and wherever it can't be): a medium chart's. */
const FALLBACK = { width: 480, height: 256, fontSize: 14, rightToLeft: false };

/**
 * A mark's variant on a chart of a variant (each breakpoint's), given its focus (`ChartFocus`: none, `self` while it or
 * its series is hovered or reached, `other` while another is): on a filled chart filled, unless another is focused
 * (then transparent, so the focused one stands out); on any other transparent, unless it is focused (then filled).
 *
 * @example
 * markVariant({ base: "outlined", 960: "filled" }); // { base: "transparent", 960: "filled" }
 * markVariant("filled", "other"); // "transparent"
 * markVariant("outlined", "self"); // "filled"
 */
export function markVariant(variant: unknown, focus?: ChartFocus): Responsive<BoxVariant> {
  const of = (each: unknown): BoxVariant =>
    (each === "filled" ? focus !== "other" : focus === "self") ? "filled" : "transparent";
  if (typeof variant !== "object" || variant === null) return of(variant);
  return Object.fromEntries(
    Object.entries(variant).map(([width, each]) => [width, of(each)]),
  ) as Responsive<BoxVariant>;
}

/**
 * A mark's properties (a slice, a bar, a point, a line, an area, a legend's swatch) on a chart of `variant`, from
 * its item (`canvas.item`) or its series' focus (`canvas.focus`): its look (`markVariant`: on a filled chart filled,
 * turning transparent while another is focused; on any other transparent, filling while it is focused) pressed
 * (`active`), so a transparent mark shows its color's pressed tint; the one under the pointer or the keyboard (its
 * item's state `hover`) hovered. Then the mark part's (its look, its state), which win, its item's place and hover
 * joining the part's handlers.
 *
 * @example
 * <Box as="rect" {...markProperties(canvas.item(index), partProperties(base, mark), base.variant)} color={colors[index]} />
 */
export function markProperties(item: Record<string, unknown>, part: PartProperties, variant: unknown): PartProperties {
  const { state, ...own } = item;
  const interacted = state === "hover";
  const focus = interacted ? "self" : (own["data-chart-focus"] as ChartFocus | undefined);
  const style = own.style !== undefined && {
    style: { ...(part.style as CSSProperties), ...(own.style as CSSProperties) },
  };
  return {
    variant: markVariant(variant, focus),
    state: interacted ? "hover" : "active",
    ...ownProperties(part, own),
    ...style,
  } as PartProperties;
}

/**
 * The gradient each element drawn in a gradient color paints with (`data-chart-paint` names it), read from the
 * browser: the box's own paint in its variant (`--box-background-image`), else its color's (`--current-color-gradient`).
 */
function readPaints(drawing: SVGSVGElement): Record<string, ChartGradient> {
  const paints: Record<string, ChartGradient> = {};
  for (const element of drawing.querySelectorAll("[data-chart-paint]")) {
    const style = getComputedStyle(element);
    const color = parseGradient(style.getPropertyValue("--current-color-gradient"));
    if (!color) continue;
    paints[element.getAttribute("data-chart-paint")!] =
      parseGradient(style.getPropertyValue("--box-background-image")) ?? color;
  }
  return paints;
}

/**
 * The frame every chart draws in: a figure (an outlined index medium box, padded 16) holding the drawing (an SVG of
 * role `img`, named by the chart's label and described by its description, as wide as the frame and as tall as its
 * height, eight times the size's by default, measured so the chart draws in real pixels), its legend, a tip showing
 * the value of the mark the pointer is on or the keyboard reached (the arrows go from one mark to the next, Home and
 * End to the first and the last, Escape hides it), and the numbers as a table only screen readers read. The mark
 * hovered or reached is focused (`canvas.item`), and so is its series (`canvas.focus`, by `groups`); hovering a legend
 * entry focuses its series too. Each legend swatch is a mark of its series (`markProperties`).
 *
 * It builds on Box: every base property goes to the figure and wins over its defaults. Its parts, each with every base
 * property after the figure's color, color style, corner, line, size and glass: `legendBox`, `legendItem` and
 * `bubble` (the tip, floating with opaque transparency: its see-through alphas mirrored, unless it says
 * `opaqueTransparency: false`).
 *
 * @example
 * <ChartFrame label="Sales" tips={tips} table={table} draw={({ width, height, item }) => ({ content, anchors })} />
 */
export function ChartFrame(properties: ChartFrameProperties) {
  const {
    label,
    description,
    height,
    legendPosition = "below",
    legendBox,
    legendItem,
    bubble,
    tips,
    entries,
    groups,
    table,
    draw,
    ...base
  } = properties;
  const plot = useRef<HTMLDivElement>(null);
  const bubbleElement = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(FALLBACK);
  const [active, setActive] = useState<number | undefined>(undefined);
  const [hoveredEntry, setHoveredEntry] = useState<number | undefined>(undefined);
  const id = useId();
  useLayoutEffect(() => {
    const element = plot.current!;
    const measure = () => {
      const style = getComputedStyle(element);
      const next = {
        width: element.clientWidth || FALLBACK.width,
        height: element.clientHeight || FALLBACK.height,
        fontSize: parseFloat(style.fontSize) || FALLBACK.fontSize,
        rightToLeft: style.direction === "rtl",
      };
      setSize((previous) =>
        Object.entries(next).every(([key, value]) => previous[key as keyof typeof previous] === value)
          ? previous
          : next,
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  // Gradient colors: SVG can't paint with a CSS gradient, so each one drawn is read back from the browser after every
  // drawing (its variant, color or state may have changed it) and drawn again as an SVG gradient.
  const drawingElement = useRef<SVGSVGElement>(null);
  const [paints, setPaints] = useState<Record<string, ChartGradient>>({});
  useLayoutEffect(() => {
    const next = readPaints(drawingElement.current!);
    setPaints((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
  }, [properties, size, active, hoveredEntry]);
  const open = active !== undefined;
  const paintId = (name: string) => `${id.replace(/[^\w-]/g, "")}-paint-${name}`;
  const paint = (name: string, property: `--${string}`) => ({
    "data-chart-paint": name,
    ...(paints[name] && { style: { [property]: `url(#${paintId(name)})` } as CSSProperties }),
  });
  useTopLayer(bubbleElement, open, { placement: { horizontal: "center", vertical: "start" } });
  // What is focused: the item under the pointer or the keyboard, and the series of the legend entry hovered.
  const groupOf = (index: number) => groups?.[index] ?? index;
  const focusedGroup = hoveredEntry ?? (open ? groupOf(active) : undefined);
  const focusing = open || hoveredEntry !== undefined;
  const focusOf = (self: boolean) =>
    focusing ? { "data-chart-focus": (self ? "self" : "other") satisfies ChartFocus } : {};
  const focus = (group: number) => focusOf(group === focusedGroup);
  const drawing = draw({
    ...size,
    focus,
    item: (index) => ({
      "data-chart-item": index,
      ...paint(`item-${index}`, "--chart-mark-paint"),
      ...focusOf(index === active || groupOf(index) === hoveredEntry),
      state: active === index ? "hover" : "index",
      onPointerEnter: () => setActive(index),
      onPointerLeave: () => setActive(undefined),
    }),
    paint,
  });
  const keys = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    const last = tips.length - 1;
    const turned = size.rightToLeft;
    const from = active ?? -1;
    const moves: Record<string, number> = {
      ArrowRight: turned ? from - 1 : from + 1,
      ArrowLeft: turned ? from + 1 : from - 1,
      ArrowDown: from + 1,
      ArrowUp: from - 1,
      Home: 0,
      End: last,
    };
    if (event.key === "Escape") return setActive(undefined);
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(Math.min(last, Math.max(0, next)));
  };
  const anchor = open ? drawing.anchors[active] : undefined;
  const bubbleLook = { variant: floatingVariant(base) ?? "outlined", ...partProperties(base, bubble) };
  // Beside the drawing, the legend is a column in the middle, and goes under it (or over it) once there's no room.
  const beside = legendPosition === "start" || legendPosition === "end";
  const legend = entries && (
    <Box
      as="ul"
      wrap="wrap"
      gap={8}
      direction={beside ? "top-to-bottom" : "left-to-right"}
      {...(beside && { justify: "center" as const, align: "start" as const })}
      {...insidePartProperties(base, legendBox)}
      data-legend=""
      className={classNames(styles.legend, legendBox?.className)}
    >
      {entries.map((entry, index) => (
        <Box
          as="li"
          key={index}
          gap={4}
          {...ownProperties(insidePartProperties(base, legendItem), {
            onPointerEnter: () => setHoveredEntry(index),
            onPointerLeave: () => setHoveredEntry(undefined),
          })}
          className={classNames(styles.entry, legendItem?.className)}
        >
          <Box
            as="span"
            {...markProperties(focus(index), {}, base.variant)}
            color={entry.color}
            aria-hidden="true"
            className={styles.swatch}
          />
          {entry.label}
        </Box>
      ))}
    </Box>
  );
  const first = legendPosition === "above" || legendPosition === "start";
  return (
    <Box
      as="figure"
      variant="outlined"
      color="index"
      size="medium"
      padding={16}
      gap={16}
      direction={beside ? "left-to-right" : "top-to-bottom"}
      {...(beside && { wrap: "wrap" as const })}
      align="stretch"
      {...defined(base)}
      data-chart=""
      className={classNames(styles.frame, beside && styles.beside, base.className)}
    >
      {first && legend}
      <div
        ref={plot}
        className={styles.plot}
        data-plot=""
        style={height === undefined ? undefined : ({ "--chart-height": `${height}px` } as CSSProperties)}
      >
        <svg
          role="img"
          aria-labelledby={`${id}-title`}
          {...(description !== undefined && { "aria-describedby": `${id}-description` })}
          tabIndex={0}
          viewBox={`0 0 ${size.width} ${size.height}`}
          className={styles.drawing}
          onKeyDown={keys}
          onFocus={() => !focusedByPointer() && setActive((current) => current ?? 0)}
          onBlur={() => setActive(undefined)}
          ref={drawingElement}
        >
          <title id={`${id}-title`}>{label}</title>
          {description !== undefined && <desc id={`${id}-description`}>{description}</desc>}
          {Object.keys(paints).length > 0 && (
            <defs>
              {Object.entries(paints).map(([name, { angle, stops }]) => (
                <linearGradient
                  key={name}
                  id={paintId(name)}
                  gradientUnits="userSpaceOnUse"
                  {...gradientLine(angle, size.width, size.height)}
                >
                  {stops.map(({ color, offset }, index) => (
                    <stop key={index} offset={String(offset)} stopColor={color} />
                  ))}
                </linearGradient>
              ))}
            </defs>
          )}
          {drawing.content}
        </svg>
        {anchor && (
          <span className={styles.anchor} style={{ left: anchor.x, top: anchor.y }}>
            <Box
              as="span"
              color="index"
              size="small"
              padding={8}
              textAlign="start"
              state="active"
              opaqueTransparency
              {...bubbleLook}
              backgroundColor={floatingBackgroundColor(bubbleLook)}
              ref={bubbleElement}
              role="tooltip"
              popover="manual"
              data-open=""
              className={classNames(styles.bubble, bubble?.className)}
            >
              {tips[active!]}
            </Box>
          </span>
        )}
      </div>
      {!first && legend}
      <table className={styles.table}>
        <caption>{label}</caption>
        <thead>
          <tr>
            {table.head.map((heading, index) => (
              <th key={index} scope="col">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map(([heading, ...cells], row) => (
            <tr key={row}>
              <th scope="row">{heading}</th>
              {cells.map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Box>
  );
}
