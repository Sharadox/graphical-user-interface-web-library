import {
  fillTriangles,
  shapeOutline,
  strokeTriangles,
} from "@sharadox/graphical-user-interface-web-library/chart-tessellation";
import type {
  ChartWebGlPaint,
  ChartWebGlScene,
} from "@sharadox/graphical-user-interface-web-library/chart-web-gl/type";
import type { ChartWebGlSceneOptions } from "@sharadox/graphical-user-interface-web-library/chart-web-gl-scene/type";

/** A batch being filled: its paint, its key, and its vertices so far. */
interface OpenBatch {
  key: string;
  paint: ChartWebGlPaint;
  vertices: number[];
}

/**
 * A chart's marks as the graphics card draws them: each mark's triangles (its inside, a line's stroke, then its
 * outline over it) at its own depth, so each is over the ones before it, batched by paint. Bars and slices never
 * overlap, so each paint is one batch whatever their order; lines, areas and points may, so they keep their order (a
 * new batch whenever the paint changes).
 *
 * @example
 * drawWebGl(gl, chartWebGlScene({ marks: model.marks, paintOf, lineWidth: 2, width: 480, height: 256, mirrored: false }));
 */
export function chartWebGlScene({
  marks,
  paintOf,
  lineWidth,
  width,
  height,
  mirrored,
}: ChartWebGlSceneOptions): ChartWebGlScene {
  const batches: OpenBatch[] = [];
  let grouped = new Map<string, OpenBatch>();
  const layers = 2 * marks.length + 2;
  const add = (key: string, paint: ChartWebGlPaint, triangles: readonly number[], depth: number, apart: boolean) => {
    let batch = apart ? grouped.get(key) : batches[batches.length - 1];
    if (batch?.key !== key) {
      batch = { key, paint, vertices: [] };
      batches.push(batch);
      if (apart) grouped.set(key, batch);
    }
    for (let index = 0; index < triangles.length; index += 2)
      batch.vertices.push(triangles[index]!, triangles[index + 1]!, depth);
  };
  marks.forEach((mark, index) => {
    const paint = paintOf(mark, index);
    if (!paint) return;
    const apart = mark.role === "bar" || mark.role === "slice";
    if (!apart) grouped = new Map();
    const depth = (layer: number) => 1 - (2 * (2 * index + layer + 1)) / layers;
    const inside =
      mark.role === "line"
        ? strokeTriangles(shapeOutline(mark.shape), lineWidth, false)
        : fillTriangles(mark.shape, paint.radius);
    add(paint.key, paint.fill, inside, depth(0), apart);
    if (paint.stroke && mark.role !== "line")
      add(
        `stroke ${paint.stroke.key}`,
        paint.stroke.paint,
        strokeTriangles(shapeOutline(mark.shape, paint.radius), paint.stroke.width, true),
        depth(1),
        apart,
      );
  });
  return {
    width,
    height,
    mirrored,
    batches: batches.map(({ paint, vertices }) => ({ paint, vertices: new Float32Array(vertices) })),
  };
}
