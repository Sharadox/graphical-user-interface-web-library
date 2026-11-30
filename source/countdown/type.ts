import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * A countdown builds on Box: every base property but content (it shows the time left), and its own.
 */
export interface CountdownProperties extends Omit<BaseProperties, "children"> {
  /** When it ends: a date, or milliseconds since the epoch (`Date.now() + 10 * 60_000`). */
  to: Date | number;
  /** The locale its digits and words are in (`en` by default). */
  locale?: string;
  /** Runs once, when it reaches zero (also while the page is hidden). */
  onEnd?: () => void;
  /** What screen readers hear at each checkpoint, from the seconds left: the time left in words by default. */
  announce?: (seconds: number) => string;
  /** What screen readers hear at the end ("The code expired."); left out, nothing more is said. */
  endLabel?: string;
}
