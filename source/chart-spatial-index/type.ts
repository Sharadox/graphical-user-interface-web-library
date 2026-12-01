import type { ChartPoint } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

/** A chart's items indexed by where they are, to find the one under the pointer quickly among thousands. */
export interface ChartSpatialIndex {
  /** The item a point finds: the last drawn box or slice holding it, else the nearest point (within the reach). */
  find: (point: ChartPoint) => number | undefined;
}
