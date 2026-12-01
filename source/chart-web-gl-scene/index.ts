import {
  fillTriangles,
  segmentTriangles,
  shapeOutline,
  strokeTriangles,
} from "@sharadox/graphical-user-interface-web-library/chart-tessellation";
import type {
  ChartWebGlMode,
  ChartWebGlPaint,
  ChartWebGlScene,
  ChartWebGlStroke,
} from "@sharadox/graphical-user-interface-web-library/chart-web-gl/type";
import type {
  ChartMarkPaint,
  ChartWebGlSceneOptions,
} from "@sharadox/graphical-user-interface-web-library/chart-web-gl-scene/type";

/** The largest point most graphics cards draw, in device pixels: a larger circle is made of triangles. */
const LARGEST_POINT = 64;

/** A part of a batch: a mark's triangles (x and y pairs) or points (x, y and diameter), at its depth. */
interface Part {
  data: readonly number[];
  depth: number;
  member: string;
}

/** A batch being gathered: its key, how it draws, its paint (and its points' outline), and its parts. */
interface OpenBatch {
  key: string;
  mode: ChartWebGlMode;
  paint: ChartWebGlPaint;
  stroke?: ChartWebGlStroke;
  parts: Part[];
}

/**
 * A chart's marks as the graphics card draws them: each mark at its own depth, so each is over the ones before it,
 * batched by paint. A point is one vertex the card draws as a round point (its outline in the same batch); a line is
 * its segments' triangles and its round joins and ends as points as thick as it (at one depth, so it never blends
 * with itself); a box, a slice or an area are triangles, their outline a second batch over them. A circle larger than
 * the card draws points (`largestPoint`) is made of triangles. Bars and slices never overlap, so each paint is one
 * batch whatever their order; lines, areas and points may, so they keep their order (a new batch whenever the paint
 * changes). The mark the pointer or the keyboard is on (`overlay`) is drawn again over everything in its own paint,
 * so moving between marks leaves every other batch as it was. Each mark's triangles are kept in `cache` (by mark),
 * and each batch's array in `kept` (by its paint and its marks): a batch the same as last time is the same array,
 * which the graphics card already holds.
 *
 * @example
 * drawWebGl(gl, chartWebGlScene({ marks: model.marks, paintOf, lineWidth: 2, width: 480, height: 256, mirrored: false }));
 */
export function chartWebGlScene({
  marks,
  paintOf,
  overlay,
  lineWidth,
  width,
  height,
  mirrored,
  largestPoint = LARGEST_POINT,
  cache = new WeakMap(),
  kept = new Map(),
}: ChartWebGlSceneOptions): ChartWebGlScene {
  const batches: OpenBatch[] = [];
  let grouped = new Map<string, OpenBatch>();
  const layers = 2 * marks.length + 4;
  const add = (batchKey: Omit<OpenBatch, "parts">, part: Part, apart: boolean) => {
    const key = `${batchKey.mode} ${batchKey.key}`;
    let batch = apart ? grouped.get(key) : batches[batches.length - 1];
    if (batch === undefined || `${batch.mode} ${batch.key}` !== key) {
      batch = { ...batchKey, parts: [] };
      batches.push(batch);
      if (apart) grouped.set(key, batch);
    }
    batch.parts.push(part);
  };
  const draw = (index: number, paint: ChartMarkPaint, apart: boolean, place = index) => {
    const mark = marks[index]!;
    const { shape } = mark;
    const depth = (layer: number) => 1 - (2 * (2 * place + layer + 1)) / layers;
    const member = `${index}@${place}:${paint.radius}:${lineWidth}`;
    const stroke = paint.stroke && { color: paint.stroke.paint.color, width: paint.stroke.width };
    if (shape.kind === "circle" && 2 * shape.radius <= largestPoint) {
      const outline = stroke && `${paint.stroke!.key} ${stroke.width}`;
      add(
        { key: `${paint.key} ${outline}`, mode: "points", paint: paint.fill, ...(stroke && { stroke }) },
        { data: [shape.x, shape.y, 2 * shape.radius], depth: depth(0), member },
        apart,
      );
      return;
    }
    const joins = shape.kind === "line" && lineWidth <= largestPoint;
    let triangles = cache.get(mark);
    if (triangles?.radius !== paint.radius || triangles.lineWidth !== lineWidth) {
      triangles = {
        radius: paint.radius,
        lineWidth,
        inside:
          shape.kind === "line"
            ? joins
              ? segmentTriangles(shape.points, lineWidth)
              : strokeTriangles(shape.points, lineWidth, false)
            : fillTriangles(shape, paint.radius),
        outline: [],
      };
      cache.set(mark, triangles);
    }
    add(
      { key: paint.key, mode: "triangles", paint: paint.fill },
      { data: triangles.inside, depth: depth(0), member },
      apart,
    );
    if (shape.kind === "line") {
      if (joins)
        add(
          { key: paint.key, mode: "points", paint: paint.fill },
          { data: shape.points.flatMap(({ x, y }) => [x, y, lineWidth]), depth: depth(0), member },
          apart,
        );
      return;
    }
    if (paint.stroke) {
      if (triangles.outlineWidth !== paint.stroke.width)
        cache.set(
          mark,
          (triangles = {
            ...triangles,
            outline: strokeTriangles(shapeOutline(shape, paint.radius), paint.stroke.width, true),
            outlineWidth: paint.stroke.width,
          }),
        );
      add(
        { key: `stroke ${paint.stroke.key}`, mode: "triangles", paint: paint.stroke.paint },
        { data: triangles.outline, depth: depth(1), member: `${member}:${paint.stroke.width}` },
        apart,
      );
    }
  };
  marks.forEach((mark, index) => {
    const paint = paintOf(mark, index);
    if (!paint) return;
    const apart = mark.role === "bar" || mark.role === "slice";
    if (!apart) grouped = new Map();
    draw(index, paint, apart);
  });
  grouped = new Map();
  if (overlay) draw(overlay.index, overlay.paint, false, marks.length);
  const used = new Set<string>();
  const arrays = batches.map(({ key, mode, paint, stroke, parts }) => {
    const signature = `${layers} ${mode} ${key} ${parts.map((part) => part.member).join(",")}`;
    used.add(signature);
    let vertices = kept.get(signature);
    if (!vertices) {
      // Four numbers a vertex: x, y, depth, and a point's diameter (0 for a triangle's).
      const each = mode === "points" ? 3 : 2;
      vertices = new Float32Array(parts.reduce((sum, part) => sum + (part.data.length / each) * 4, 0));
      let at = 0;
      for (const { data, depth } of parts)
        for (let index = 0; index < data.length; index += each) {
          vertices[at++] = data[index]!;
          vertices[at++] = data[index + 1]!;
          vertices[at++] = depth;
          vertices[at++] = mode === "points" ? data[index + 2]! : 0;
        }
      kept.set(signature, vertices);
    }
    return { mode, paint, ...(stroke && { stroke }), vertices };
  });
  for (const signature of kept.keys()) if (!used.has(signature)) kept.delete(signature);
  return { width, height, mirrored, batches: arrays };
}
