import type { ChartBatch } from "@sharadox/graphical-user-interface-web-library/chart-batch/type";
import type { ChartMark } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

/**
 * A chart's marks gathered into batches drawn alike, the same for every renderer (an SVG group, a WebGL draw): bars
 * and slices never overlap, so each look is one batch whatever their order; lines, areas and points may, so they keep
 * their order, a new batch whenever the look changes. A mark without a look (`keyOf` gives none) is left out.
 *
 * @example
 * chartBatches(model.marks, (mark) => `${mark.role} ${mark.color}`); // [{ key: "bar red", marks: [0, 2] }, …]
 */
export function chartBatches(
  marks: readonly ChartMark[],
  keyOf: (mark: ChartMark, index: number) => string | undefined,
): ChartBatch[] {
  const batches: { key: string; marks: number[] }[] = [];
  let grouped = new Map<string, { key: string; marks: number[] }>();
  marks.forEach((mark, index) => {
    const key = keyOf(mark, index);
    if (key === undefined) return;
    const apart = mark.role === "bar" || mark.role === "slice";
    if (!apart) grouped = new Map();
    let batch = apart ? grouped.get(key) : batches[batches.length - 1];
    if (batch?.key !== key) {
      batch = { key, marks: [] };
      batches.push(batch);
      if (apart) grouped.set(key, batch);
    }
    batch.marks.push(index);
  });
  return batches;
}
