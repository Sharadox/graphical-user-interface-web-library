/**
 * A date, a time and a time zone, each part on its own, so any of them can be left out (a date alone, a time
 * alone…). Every number is a plain count: `month` from 1 (January) to 12, `hour` always on the 24-hour clock (0 to
 * 23), `minute` and `second` from 0 to 59.
 */
export interface DateTimeParts {
  year?: number;
  /** From 1 (January) to 12. */
  month?: number;
  day?: number;
  /** On the 24-hour clock, 0 to 23, whatever the clock it is shown on. */
  hour?: number;
  minute?: number;
  second?: number;
  /**
   * The IANA time zone the date and time are on the wall clock of (`"Europe/Lisbon"`, `"America/New_York"`, `"UTC"`):
   * a place, not a fixed offset, so its offset follows daylight saving time at that date.
   */
  utcTimeZone?: string;
}

/**
 * A range of dates and times: its `start` and its `end`, each `DateTimeParts` of its own (`{}` while not chosen), so a
 * range of days, of days with their times, or of times alone.
 */
export interface DateTimeRange {
  start: DateTimeParts;
  end: DateTimeParts;
}

/** One of Intl's styles for a date or a time. */
export type DisplayStyle = "full" | "long" | "medium" | "short";

/** How `formatParts` writes parts. */
export interface FormatPartsOptions {
  /** The language (`en`, `pt-PT`…); `en` by default. */
  locale?: string;
  /** Whether to show the date (when the parts have one); `true` by default. */
  date?: boolean;
  /** Whether to show the time (when the parts have one); `true` by default. */
  time?: boolean;
  /** The date's style; `long` by default. */
  dateStyle?: DisplayStyle;
  /**
   * The time's style (Intl's own: `short` without seconds, `medium` with them, `long` and `full` with the zone's
   * name; without a zone, `long` and `full` show as `medium`). Without one, the time is hours and minutes, with
   * `seconds` and `timeZoneName` as asked.
   */
  timeStyle?: DisplayStyle;
  /** The clock: 24-hour (the default, like the value) or 12-hour (with AM and PM in the locale's words). */
  hourCycle?: 12 | 24;
  /** Whether a time without a `timeStyle` shows its seconds; `false` by default. */
  seconds?: boolean;
  /** The zone's name after a time without a `timeStyle` (only when the parts have a zone). */
  timeZoneName?: Intl.DateTimeFormatOptions["timeZoneName"];
  /** The day a time alone is read on, for the zone's name in force then; now by default. */
  reference?: Date;
}
