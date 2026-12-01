"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Box } from "@sharadox/graphical-user-interface-web-library/box";
import { parseColor } from "@sharadox/graphical-user-interface-web-library/chart-color";
import type { ChartColor } from "@sharadox/graphical-user-interface-web-library/chart-color/type";
import type { ChartMark, ChartMarkRole } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import type { ChartMarkStatus } from "@sharadox/graphical-user-interface-web-library/chart-interaction/type";
import { gradientLine, parseGradient } from "@sharadox/graphical-user-interface-web-library/chart-paint";
import { drawWebGl, releaseWebGl } from "@sharadox/graphical-user-interface-web-library/chart-web-gl";
import { sharedWebGl } from "@sharadox/graphical-user-interface-web-library/chart-web-gl-context";
import type { ChartWebGlGradient } from "@sharadox/graphical-user-interface-web-library/chart-web-gl/type";
import { chartWebGlScene } from "@sharadox/graphical-user-interface-web-library/chart-web-gl-scene";
import type {
  ChartMarkPaint,
  ChartMarkTriangles,
} from "@sharadox/graphical-user-interface-web-library/chart-web-gl-scene/type";
import type { ChartWebGlRendererProperties } from "@sharadox/graphical-user-interface-web-library/chart-web-gl-renderer/type";
import styles from "./index.module.scss";

/** Every status a mark can take: a probe is drawn for each. */
const STATUSES: readonly ChartMarkStatus[] = ["rest", "self", "other", "hover"];

/** Nothing at all. */
const CLEAR: ChartColor = [0, 0, 0, 0];

/** The key of a mark's look: its role, its color and its status. */
const keyOf = (role: ChartMarkRole, color: string, status: ChartMarkStatus) => `${role} ${color} ${status}`;

/** Whether an attribute changed on an element can change the page's style (a style chosen, a class, a style). */
const stylesWith = (name: string | null) =>
  name !== null && (name.startsWith("data-style") || name === "class" || name === "style");

/** A gradient color's gradient as the browser computed it on an element, across the drawing; none for a flat one. */
function gradientOf(style: CSSStyleDeclaration, width: number, height: number): ChartWebGlGradient | undefined {
  const color = parseGradient(style.getPropertyValue("--current-color-gradient"));
  if (!color) return undefined;
  const { angle, stops } = parseGradient(style.getPropertyValue("--box-background-image")) ?? color;
  const { x1, y1, x2, y2 } = gradientLine(angle, width, height);
  return {
    start: { x: x1, y: y1 },
    end: { x: x2, y: y2 },
    stops: stops.map(({ color: stop, offset }) => ({ color: parseColor(stop) ?? CLEAR, offset })),
  };
}

/** Each probe's look, as the browser resolved it: its fill (or gradient), its outline and its corner radius. */
function readPaints(probes: HTMLElement, width: number, height: number): Map<string, ChartMarkPaint> {
  const paints = new Map<string, ChartMarkPaint>();
  for (const probe of probes.querySelectorAll<HTMLElement>("[data-chart-probe]")) {
    const key = probe.getAttribute("data-chart-probe")!;
    const style = getComputedStyle(probe);
    const gradient = gradientOf(style, width, height);
    const strokeWidth = Number.parseFloat(style.borderTopWidth) || 0;
    const strokeColor = parseColor(style.borderTopColor) ?? CLEAR;
    paints.set(key, {
      key,
      fill: { color: parseColor(style.backgroundColor) ?? CLEAR, ...(gradient && { gradient }) },
      ...(strokeWidth > 0 && { stroke: { key, paint: { color: strokeColor }, width: strokeWidth } }),
      radius: Number.parseFloat(style.borderTopLeftRadius) || 0,
    });
  }
  return paints;
}

/**
 * Draws a chart's marks with the graphics card (WebGL) on a canvas over the drawing's SVG axes, for thousands of
 * marks: chosen automatically past `CHART_WEB_GL_THRESHOLD` marks, or forced with `renderer="web-gl"`. It draws the
 * same colors as SVG: for each role, color and status its marks take, a hidden Box of the same look (`look`) is
 * resolved by the browser (`getComputedStyle`: its background, a gradient color's gradient, its border, its corner
 * radius; a line's thickness), then every mark is tessellated and drawn in its status's paint. It draws again on every
 * change of the chart, and whenever the style changes (a style chosen on the page, a class or a style on an element
 * around it, the system's color scheme). Where WebGL can't draw, `onUnavailable` (draw in SVG instead).
 *
 * @example
 * <ChartWebGlRenderer model={model} width={480} height={256} mirrored={false} statusOf={statusOf} look={look} onUnavailable={useSvg} />
 */
export function ChartWebGlRenderer({
  model,
  width,
  height,
  mirrored,
  statusOf,
  look,
  onUnavailable,
}: ChartWebGlRendererProperties) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const probes = useRef<HTMLDivElement>(null);
  const surface = useRef<CanvasRenderingContext2D | null | undefined>(undefined);
  // Each mark's triangles, made once per model.
  const triangles = useRef(new WeakMap<ChartMark, ChartMarkTriangles>());
  // Each batch's array, handed again while the same (the card keeps it).
  const batches = useRef(new Map<string, Float32Array>());
  const drawnModel = useRef(model);
  const [, setVersion] = useState(0);
  const kinds = [...new Map(model.marks.map((mark) => [`${mark.role} ${mark.color}`, mark])).values()];
  useLayoutEffect(() => {
    const element = canvas.current!;
    const ratio = window.devicePixelRatio || 1;
    const [pixelWidth, pixelHeight] = [Math.round(width * ratio), Math.round(height * ratio)];
    // Every chart draws with the page's one shared context, then copies its drawing to its own canvas.
    surface.current ??= element.getContext("2d");
    const shared = surface.current ? sharedWebGl(pixelWidth, pixelHeight) : undefined;
    if (!shared) return onUnavailable();
    // Sized only when it changes: setting a canvas's size, even the same, reallocates it.
    if (element.width !== pixelWidth) element.width = pixelWidth;
    if (element.height !== pixelHeight) element.height = pixelHeight;
    const paints = readPaints(probes.current!, width, height);
    const line = probes.current!.querySelector("[data-chart-line-probe]")!;
    // A chart laid out again has other geometry: none of the last one's arrays.
    if (drawnModel.current !== model) {
      batches.current.clear();
      drawnModel.current = model;
    }
    const hovered = model.marks.findIndex((mark) => statusOf(mark) === "hover");
    const scene = chartWebGlScene({
      marks: model.marks,
      // The mark hovered or reached rests in its focus, and is drawn again over everything in its hover look (a quiet
      // point only then).
      paintOf: (mark) => {
        const status = statusOf(mark);
        return mark.quiet ? undefined : paints.get(keyOf(mark.role, mark.color, status === "hover" ? "self" : status));
      },
      ...(hovered >= 0 && {
        overlay: {
          index: hovered,
          paint: paints.get(keyOf(model.marks[hovered]!.role, model.marks[hovered]!.color, "hover"))!,
        },
      }),
      kept: batches.current,
      lineWidth: Number.parseFloat(getComputedStyle(line).borderTopWidth) || 2,
      width,
      height,
      mirrored,
      cache: triangles.current,
    });
    if (!drawWebGl(shared.gl, scene, { owner: element, pixelWidth, pixelHeight })) return onUnavailable();
    const target = surface.current!;
    target.clearRect(0, 0, pixelWidth, pixelHeight);
    target.drawImage(
      shared.canvas,
      0,
      shared.canvas.height - pixelHeight,
      pixelWidth,
      pixelHeight,
      0,
      0,
      pixelWidth,
      pixelHeight,
    );
  });
  // Gone, it lets its buffers on the shared context go.
  useEffect(() => {
    const element = canvas.current!;
    return () => {
      const shared = sharedWebGl(0, 0);
      if (shared) releaseWebGl(shared.gl, element);
    };
  }, []);
  useEffect(() => {
    const redraw = () => setVersion((version) => version + 1);
    const observer = new MutationObserver((records) => {
      if (records.some((record) => stylesWith(record.attributeName) && record.target.contains(canvas.current)))
        redraw();
    });
    observer.observe(document.documentElement, { attributes: true, subtree: true });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", redraw);
    return () => {
      observer.disconnect();
      scheme.removeEventListener("change", redraw);
    };
  }, []);
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className={styles.canvas} data-chart-canvas="" />
      <div ref={probes} hidden>
        {kinds.flatMap(({ role, color }) =>
          STATUSES.map((status) => (
            <Box
              key={keyOf(role, color, status)}
              as="span"
              {...look(role, color, status)}
              data-chart-probe={keyOf(role, color, status)}
              className={styles.probe}
            />
          )),
        )}
        <span data-chart-line-probe="" className={styles.line} />
      </div>
    </>
  );
}
