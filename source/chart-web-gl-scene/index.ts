import {
  fillTriangles,
  shapeOutline,
  strokeTriangles,
} from "@sharadox/graphical-user-interface-web-library/chart-tessellation";
import type {
  ChartWebGlPaint,
  ChartWebGlScene,
} from "@sharadox/graphical-user-interface-web-library/chart-web-gl/type";
import type {
  ChartMarkPaint,
  ChartWebGlSceneOptions,
} from "@sharadox/graphical-user-interface-web-library/chart-web-gl-scene/type";

/** A batch being gathered: its paint, its key, and its parts (each a mark's triangles at its depth). */
interface OpenBatch {
  key: string;
  paint: ChartWebGlPaint;
  parts: { triangles: readonly number[]; depth: number; member: string }[];
}

/**
 * A chart's marks as the graphics card draws them: each mark's triangles (its inside, a line's stroke, then its
 * outline over it) at its own depth, so each is over the ones before it, batched by paint. Bars and slices never
 * overlap, so each paint is one batch whatever their order; lines, areas and points may, so they keep their order (a
 * new batch whenever the paint changes). The mark the pointer or the keyboard is on (`overlay`) is drawn again over
 * everything in its own paint, so moving between marks leaves every other batch as it was. Each mark's triangles are
 * kept in `cache` (by mark), and each batch's array in `kept` (by its paint and its marks): a batch the same as last
 * time is the same array, which the graphics card already holds.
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
  cache = new WeakMap(),
  kept = new Map(),
}: ChartWebGlSceneOptions): ChartWebGlScene {
  const batches: OpenBatch[] = [];
  let grouped = new Map<string, OpenBatch>();
  const layers = 2 * marks.length + 4;
  const add = (key: string, paint: ChartWebGlPaint, part: OpenBatch["parts"][number], apart: boolean) => {
    let batch = apart ? grouped.get(key) : batches[batches.length - 1];
    if (batch?.key !== key) {
      batch = { key, paint, parts: [] };
      batches.push(batch);
      if (apart) grouped.set(key, batch);
    }
    batch.parts.push(part);
  };
  const draw = (index: number, paint: ChartMarkPaint, apart: boolean, place = index) => {
    const mark = marks[index]!;
    const depth = (layer: number) => 1 - (2 * (2 * place + layer + 1)) / layers;
    let triangles = cache.get(mark);
    if (triangles?.radius !== paint.radius || triangles.lineWidth !== lineWidth) {
      triangles = {
        radius: paint.radius,
        lineWidth,
        inside:
          mark.role === "line"
            ? strokeTriangles(shapeOutline(mark.shape), lineWidth, false)
            : fillTriangles(mark.shape, paint.radius),
        outline: [],
      };
      cache.set(mark, triangles);
    }
    const member = `${index}@${place}:${paint.radius}:${lineWidth}`;
    add(paint.key, paint.fill, { triangles: triangles.inside, depth: depth(0), member }, apart);
    if (paint.stroke && mark.role !== "line") {
      if (triangles.outlineWidth !== paint.stroke.width)
        cache.set(
          mark,
          (triangles = {
            ...triangles,
            outline: strokeTriangles(shapeOutline(mark.shape, paint.radius), paint.stroke.width, true),
            outlineWidth: paint.stroke.width,
          }),
        );
      add(
        `stroke ${paint.stroke.key}`,
        paint.stroke.paint,
        { triangles: triangles.outline, depth: depth(1), member: `${member}:${paint.stroke.width}` },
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
  const arrays = batches.map(({ key, paint, parts }) => {
    const signature = `${layers} ${key} ${parts.map((part) => part.member).join(",")}`;
    used.add(signature);
    let vertices = kept.get(signature);
    if (!vertices) {
      vertices = new Float32Array(parts.reduce((sum, part) => sum + (part.triangles.length / 2) * 3, 0));
      let at = 0;
      for (const { triangles, depth } of parts)
        for (let index = 0; index < triangles.length; index += 2) {
          vertices[at++] = triangles[index]!;
          vertices[at++] = triangles[index + 1]!;
          vertices[at++] = depth;
        }
      kept.set(signature, vertices);
    }
    return { paint, vertices };
  });
  for (const signature of kept.keys()) if (!used.has(signature)) kept.delete(signature);
  return { width, height, mirrored, batches: arrays };
}
