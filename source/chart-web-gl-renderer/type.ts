import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type {
  ChartMark,
  ChartMarkRole,
  ChartModel,
} from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import type { ChartMarkStatus } from "@sharadox/graphical-user-interface-web-library/chart-interaction/type";

/** What the WebGL renderer draws: a chart's model in its drawing's size, and how to find each mark's look. */
export interface ChartWebGlRendererProperties {
  model: ChartModel;
  width: number;
  height: number;
  /** Mirrored left to right (a chart following right-to-left text). */
  mirrored: boolean;
  /** Each mark's status now. */
  statusOf: (mark: ChartMark) => ChartMarkStatus;
  /** The Box properties a mark of a role, a color and a status takes: the same look the SVG renderer draws. */
  look: (role: ChartMarkRole, color: string, status: ChartMarkStatus) => PartProperties;
  /** Called where WebGL can't draw (no context, or shaders it can't compile): then draw in SVG. */
  onUnavailable: () => void;
}
