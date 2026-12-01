import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type {
  ChartMark,
  ChartMarkRole,
  ChartModel,
} from "@sharadox/graphical-user-interface-web-library/chart-geometry/type";
import type { ChartMarkStatus } from "@sharadox/graphical-user-interface-web-library/chart-interaction/type";

/** What the SVG renderer draws: a chart's model, each mark's status, and the look of each status. */
export interface ChartSvgRendererProperties {
  model: ChartModel;
  /** Each mark's status now. */
  statusOf: (mark: ChartMark) => ChartMarkStatus;
  /** The Box properties of marks of a role, a color and a status (with `own`: a paint's properties). */
  look: (role: ChartMarkRole, color: string, status: ChartMarkStatus, own?: Record<string, unknown>) => PartProperties;
  /** The properties that paint a group by name with a gradient color's gradient. */
  paint: (name: string) => Record<string, unknown>;
}
