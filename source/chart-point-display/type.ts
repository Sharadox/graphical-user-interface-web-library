/**
 * Whether a chart draws a dot on each value: `automatic` (each dot shown unless neighboring points would sit closer
 * than a dot's own size, then none), `always` or `never`. Whichever, the point hovered or reached by the keyboard
 * always shows its dot.
 */
export type ChartPointDisplay = "automatic" | "always" | "never";
