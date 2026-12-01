import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ChartMark, ChartModel } from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";

/** What the SVG renderer draws: a chart's model, and each mark's Box properties. */
export interface ChartSvgRendererProperties {
  model: ChartModel;
  /** Each mark's Box properties (its look in its status, its color, its paint), by its place in the model. */
  look: (mark: ChartMark, index: number) => PartProperties;
}
