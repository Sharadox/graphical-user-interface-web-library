"use client";
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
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
import { ChartAxis } from "@sharadox/graphical-user-interface-web-library/chart-axis";
import { fillChartTable } from "@sharadox/graphical-user-interface-web-library/chart-data-table";
import { directionAt } from "@sharadox/graphical-user-interface-web-library/chart-direction";
import type { ChartFocus, ChartFrameProperties } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";
import type {
  ChartMark,
  ChartMarkRole,
  ChartModel,
} from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import { groupStatus, markStatus } from "@sharadox/graphical-user-interface-web-library/chart-interaction";
import type {
  ChartInteraction,
  ChartMarkStatus,
} from "@sharadox/graphical-user-interface-web-library/chart-interaction/type";
import { chartKeySteps } from "@sharadox/graphical-user-interface-web-library/chart-keyboard";
import { gradientLine, parseGradient } from "@sharadox/graphical-user-interface-web-library/chart-paint";
import type { ChartGradient } from "@sharadox/graphical-user-interface-web-library/chart-paint/type";
import { chartRenderer } from "@sharadox/graphical-user-interface-web-library/chart-renderer";
import { chartSpatialIndex } from "@sharadox/graphical-user-interface-web-library/chart-spatial-index";
import type { ChartSpatialIndex } from "@sharadox/graphical-user-interface-web-library/chart-spatial-index/type";
import { ChartSvgRenderer } from "@sharadox/graphical-user-interface-web-library/chart-svg-renderer";
import { ChartWebGlRenderer } from "@sharadox/graphical-user-interface-web-library/chart-web-gl-renderer";
import {
  floatingBackgroundColor,
  floatingVariant,
} from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { focusedByPointer } from "@sharadox/graphical-user-interface-web-library/focus-source";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import styles from "./index.module.scss";

/** The most rows a chart's table is filled with at once; a larger one waits until the page is idle. */
const IMMEDIATE_ROWS = 200;

/** The drawing's size before it is measured (and wherever it can't be): a 32 chart's. */
const FALLBACK = { width: 480, height: 256, fontSize: 14, rightToLeft: false };

/** A chart still waiting for its direction: nothing laid out, nothing to reach. */
const PENDING: ChartModel = { kind: "bar", marks: [], items: [] };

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
 * its own (its status: `state: "hover"` while the pointer or the keyboard is on it, `data-chart-focus` while it or its
 * series is focused or another is; see `markStatus`): its look (`markVariant`: on a filled chart filled,
 * turning transparent while another is focused; on any other transparent, filling while it is focused) pressed
 * (`active`), so a transparent mark shows its color's pressed tint; the one under the pointer or the keyboard (its
 * item's state `hover`) hovered. Then the mark part's (its look, its state), which win, its item's place and hover
 * joining the part's handlers.
 *
 * @example
 * <Box as="rect" {...markProperties({ state: "hover" }, partProperties(base, mark), base.variant)} color="blue" />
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

/** A mark's own properties in a status: hovered (its state), focused (`data-chart-focus`) or at rest. */
const statusProperties = (status: ChartMarkStatus) => ({
  ...(status === "hover" && { state: "hover" }),
  ...(status !== "rest" && { "data-chart-focus": (status === "other" ? "other" : "self") satisfies ChartFocus }),
});

/**
 * The frame every chart draws in, the engine joining its layers: the chart's model (`model`: its layout and every
 * mark's geometry, independent of any drawing) drawn by a renderer (SVG by default, WebGL past
 * `CHART_WEB_GL_THRESHOLD` marks or with `renderer="web-gl"`), one interaction for both (the pointer finds its item
 * through a spatial index: the box or slice holding it, else the nearest point; the keyboard goes through the items in
 * their reading order; the tip; the hover and focus rules of `markProperties`), and one accessibility for both (the
 * drawing an image named by the label and described by the description, each item's words heard as the keyboard
 * reaches it, the numbers as a table only screen readers read). The legend and the tip are HTML.
 *
 * A figure (an outlined index 32 box, padded 16) holds the drawing (an SVG as wide as the frame and as tall as its
 * height, eight times the size's by default, measured so the chart draws in real pixels), its legend, a tip showing the
 * value of the item the pointer is on or the keyboard reached (the arrows go from one to the next in the way the chart
 * runs, Home and End to the first and the last, Escape hides it), and its table. The item hovered or reached is
 * focused, and so is its series where its marks focus together (a line chart's); hovering a legend entry focuses its
 * series too. Each legend swatch is a mark of its series (`markProperties`). Its `direction` (one, or one per
 * breakpoint) is resolved by `flow`; following the text's direction, the drawing is mirrored by its style sheet where
 * the text runs right to left, never its words. A direction per breakpoint waits for the viewport's width: until the
 * client has measured it (on the server too), the figure is busy (`aria-busy`) and its drawing shows the skeleton's
 * shimmer, nothing laid out, then draws once in the direction that applies; one direction (or none) draws on the
 * server as it is.
 *
 * It builds on Box: every base property goes to the figure and wins over its defaults. Its parts, each with every base
 * property after the figure's color, color style, corner, line, size and glass: `mark`, `legendBox`, `legendItem` and
 * `bubble` (the tip, floating with opaque transparency: its see-through alphas mirrored, unless it says
 * `opaqueTransparency: false`).
 *
 * @example
 * <ChartFrame label="Sales" tip={(item) => tips[item]} table={() => table} flow={(direction) => chartFlow(direction, "left-to-right")} model={(size, flow) => barChartModel({ ...size, ...options, direction: flow.direction })} />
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
    mark,
    renderer,
    tip,
    entries,
    table,
    model,
    flow: flowOf,
    direction,
    ...base
  } = properties;
  const plot = useRef<HTMLDivElement>(null);
  const bubbleElement = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(FALLBACK);
  const [active, setActive] = useState<number | undefined>(undefined);
  const [hoveredEntry, setHoveredEntry] = useState<number | undefined>(undefined);
  const [announcement, setAnnouncement] = useState("");
  const [unavailable, setUnavailable] = useState(false);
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
  // A direction per breakpoint follows the viewport's width, once measured.
  const [viewport, setViewport] = useState<number | undefined>(undefined);
  const responsive = typeof direction === "object";
  useLayoutEffect(() => {
    if (!responsive) return;
    const measure = () => setViewport(window.innerWidth);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [responsive]);
  // Until then (on the server, and until the client has measured it) no direction applies yet: the chart shows its
  // loading state rather than one it may throw away (no flash), and draws once.
  const pending = responsive && viewport === undefined;
  const flow = flowOf(directionAt(direction, viewport));
  // Laid out once per size and direction (and chart): never again as the pointer or the keyboard moves.
  const chart = useMemo(
    () => (pending ? PENDING : model(size, flow)),
    [model, size, flow.direction, flow.follows, pending], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const drawWith = unavailable ? "svg" : chartRenderer(renderer, chart.marks.length);
  // Following right-to-left text, the drawing is mirrored by its style sheet: the pointer, the tip and the keyboard
  // turn with it.
  const mirrored = flow.follows && size.rightToLeft;
  const turn = (x: number) => (mirrored ? size.width - x : x);
  // Gradient colors: SVG can't paint with a CSS gradient, so each one drawn is read back from the browser after every
  // drawing (its variant, color or state may have changed it) and drawn again as an SVG gradient.
  const drawingElement = useRef<SVGSVGElement>(null);
  const [paints, setPaints] = useState<Record<string, ChartGradient>>({});
  useLayoutEffect(() => {
    const next = readPaints(drawingElement.current!);
    setPaints((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
  }, [properties, size, active, hoveredEntry, drawWith]);
  const open = active !== undefined;
  const paintId = (name: string) => `${id.replace(/[^\w-]/g, "")}-paint-${name}`;
  const paint = (name: string) => ({
    "data-chart-paint": name,
    ...(paints[name] && { style: { "--chart-mark-paint": `url(#${paintId(name)})` } as CSSProperties }),
  });
  useTopLayer(bubbleElement, open, { placement: { horizontal: "center", vertical: "start" } });
  // What is focused: the item under the pointer or the keyboard (and its series), and the legend entry hovered.
  const interaction: ChartInteraction = {
    active,
    activeGroup: open ? chart.items[active]?.group : undefined,
    entry: hoveredEntry,
  };
  const markPart = partProperties(base, mark);
  // A mark's look in a status: the same in every renderer (an area rests transparent on every variant).
  const statusOf = (each: ChartMark) => markStatus(each, interaction);
  const look = (role: ChartMarkRole, color: string, status: ChartMarkStatus, own: Record<string, unknown> = {}) => ({
    ...markProperties({ ...own, ...statusProperties(status) }, markPart, role === "area" ? undefined : base.variant),
    color,
  });
  // The pointer finds its item through a spatial index of the model's items, built once per model.
  const index = useRef<{ model: ChartModel; index: ChartSpatialIndex }>(undefined);
  const point = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (index.current?.model !== chart)
      index.current = { model: chart, index: chartSpatialIndex(chart.items, size.width, size.height) };
    const box = event.currentTarget.getBoundingClientRect();
    const scale = box.width > 0 ? size.width / box.width : 1;
    const found = index.current.index.find({
      x: turn((event.clientX - box.left) * scale),
      y: (event.clientY - box.top) * scale,
    });
    setActive(found);
  };
  const reach = (next: number | undefined) => {
    setActive(next);
    setAnnouncement(next === undefined ? "" : tip(next));
  };
  const keys = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    const last = chart.items.length - 1;
    const from = active ?? -1;
    if (event.key === "Escape") return reach(undefined);
    const step = chartKeySteps(flow.direction, mirrored)[event.key];
    const moves: Record<string, number> = { Home: 0, End: last };
    const next = step === undefined ? moves[event.key] : from + step;
    if (next === undefined) return;
    event.preventDefault();
    reach(Math.min(last, Math.max(0, next)));
  };
  const item = open ? chart.items[active] : undefined;
  const anchor = item && { x: turn(item.anchor.x), y: item.anchor.y };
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
      {entries.map((entry, group) => (
        <Box
          as="li"
          key={group}
          gap={4}
          {...ownProperties(insidePartProperties(base, legendItem), {
            onPointerEnter: () => setHoveredEntry(group),
            onPointerLeave: () => setHoveredEntry(undefined),
          })}
          className={classNames(styles.entry, legendItem?.className)}
        >
          <Box
            as="span"
            {...markProperties(statusProperties(groupStatus(group, interaction)), {}, base.variant)}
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
  // The numbers for screen readers, filled straight in the page: at once for a small table, once the page is idle for
  // a large one, so thousands of rows never hold up the drawing (and never redrawn as the pointer moves).
  const tableElement = useRef<HTMLTableElement>(null);
  useLayoutEffect(() => {
    const fill = () => fillChartTable(tableElement.current!, label, table());
    if (chart.items.length <= IMMEDIATE_ROWS) return fill();
    const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 1));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const handle = idle(fill);
    return () => cancel(handle);
  }, [table, label]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Box
      as="figure"
      variant="outlined"
      color="index"
      size={32}
      padding={16}
      gap={16}
      direction={beside ? "left-to-right" : "top-to-bottom"}
      {...(beside && { wrap: "wrap" as const })}
      align="stretch"
      {...defined(base)}
      {...(pending && { "aria-busy": "true" })}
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
          onFocus={() => !focusedByPointer() && reach(active ?? 0)}
          onBlur={() => reach(undefined)}
          onPointerMove={point}
          onPointerLeave={() => setActive(undefined)}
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
                  {...gradientLine(mirrored ? (360 - angle) % 360 : angle, size.width, size.height)}
                >
                  {stops.map(({ color, offset }, stop) => (
                    <stop key={stop} offset={String(offset)} stopColor={color} />
                  ))}
                </linearGradient>
              ))}
            </defs>
          )}
          <g
            data-flow=""
            {...(flow.follows && { "data-follows": "" })}
            className={classNames(flow.follows && styles.follows)}
          >
            {chart.layout && <ChartAxis layout={chart.layout} />}
            {drawWith === "svg" && <ChartSvgRenderer model={chart} statusOf={statusOf} look={look} paint={paint} />}
          </g>
        </svg>
        {drawWith === "web-gl" && (
          <ChartWebGlRenderer
            model={chart}
            width={size.width}
            height={size.height}
            mirrored={mirrored}
            statusOf={statusOf}
            look={(role, color, status) => look(role, color, status)}
            onUnavailable={() => setUnavailable(true)}
          />
        )}
        {pending && <span data-part="shimmer" data-color="inherit" aria-hidden="true" className={styles.shimmer} />}
        {anchor && (
          <span className={styles.anchor} style={{ left: anchor.x, top: anchor.y }}>
            <Box
              as="span"
              color="index"
              size={16}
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
              {tip(active!)}
            </Box>
          </span>
        )}
      </div>
      {!first && legend}
      <span aria-live="polite" className={styles.announcement}>
        {announcement}
      </span>
      <table ref={tableElement} className={styles.table} />
    </Box>
  );
}
