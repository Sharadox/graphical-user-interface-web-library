/**
 * How a value reads: a percent by default where it is a share of a range (a progress bar), a plain number elsewhere
 * (a chart); a currency, any unit, or a function of your own instead.
 */
export interface ValueFormat {
  /** The locale numbers are written in (`en` by default). */
  locale?: string;
  /** An ISO 4217 currency (`EUR`, `USD`): the value as an amount of it. */
  currency?: string;
  /** Any unit `Intl.NumberFormat` knows (`kilogram`, `kilometer-per-hour`, `percent`): the value in it. */
  unit?: string;
  /** How a currency's or a unit's name shows: `short` (the default), `long` or `narrow`. */
  unitDisplay?: "short" | "long" | "narrow";
  /** At most this many digits after the point (the format's own by default). */
  fractionDigits?: number;
  /** A format of your own, which wins over every other: the value in, its text out. */
  format?: (value: number) => string;
}
