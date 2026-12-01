import type {
  BaseProperties,
  HorizontalPositionName,
  VerticalPositionName,
} from "@sharadox/graphical-user-interface-web-library/box/type";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";

/**
 * An indicator builds on Box: every base property (but an indicator of its own) and its own: where it sits, a count
 * or any short content, and what screen readers hear.
 */
export interface IndicatorProperties extends Omit<BaseProperties, "indicator"> {
  /** A number to show (an unread count): shown up to `maximum`, then the maximum and a plus ("99+"). */
  count?: number;
  /** Shows a count of 0 as "0"; by default an indicator with a count of 0 hides itself. */
  showZero?: boolean;
  /** The most a count shows before it says "99+" (99 by default). */
  maximum?: number;
  /**
   * What screen readers hear with its host ("3 unread"), visually hidden inside it: a host named by its content (a
   * button with words) announces it. Without it, the indicator is heard as nothing (its drawn content never is), so a
   * host named by `aria-label` says it there instead.
   */
  label?: string;
  /** Where it sits across its host: any horizontal position (`end` by default, following the reading direction). */
  horizontal?: Responsive<HorizontalPositionName>;
  /** Where it sits down its host: any vertical position (`end`, the bottom, by default). */
  vertical?: Responsive<VerticalPositionName>;
}
