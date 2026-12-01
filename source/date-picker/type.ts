import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import type { ComboboxProperties } from "@sharadox/graphical-user-interface-web-library/combobox/type";
import type { FieldParts } from "@sharadox/graphical-user-interface-web-library/field/type";
import type { DateTimeParts, DateTimeRange } from "@sharadox/graphical-user-interface-web-library/date-time/type";
import type { SwitchProperties } from "@sharadox/graphical-user-interface-web-library/switch/type";

/** A button of the picker (a month arrow, a day, a month, a year, a time option): a `Button`'s properties. */
export type DatePickerButtonProperties = Partial<ButtonProperties>;

/** The calendar's words, needed while the date is shown (the default). */
export type DatePickerDateLabels =
  | {
      /** Whether the date is chosen, in a calendar; on by default. */
      date?: true;
      /** The month arrows' names ("Previous Month", "Next Month"). */
      previousLabel: string;
      nextLabel: string;
      /** The months selector's name, and the month button's after the month ("Choose a Month"). */
      chooseMonthLabel: string;
      /** The years selector's name, and the year button's after the year ("Choose a Year"). */
      chooseYearLabel: string;
    }
  | {
      date: false;
      previousLabel?: string;
      nextLabel?: string;
      chooseMonthLabel?: string;
      chooseYearLabel?: string;
    };

/** The time's words, needed while the time is shown. */
export type DatePickerTimeLabels =
  | {
      /** Whether the time is chosen, in columns of hours, minutes (and seconds); off by default. */
      time: true;
      /** The time's group ("Time"). */
      timeLabel: string;
      /** Each column's name ("Hour", "Minute", "Second"; the second's only with `seconds`). */
      hourLabel: string;
      minuteLabel: string;
      secondLabel?: string;
      /** The 12-hour clock's morning and afternoon column ("AM or PM"). */
      periodLabel: string;
      /** The switch between the clocks, on for the 12-hour one ("12-Hour Clock"). */
      twelveHourLabel: string;
    }
  | {
      time?: false;
      timeLabel?: string;
      hourLabel?: string;
      minuteLabel?: string;
      secondLabel?: string;
      periodLabel?: string;
      twelveHourLabel?: string;
    };

/** The time zone's words, needed while the zone is shown. */
export type DatePickerTimeZoneLabels =
  | {
      /** Whether the time zone is chosen, in a searchable list of every zone; off by default. */
      timeZone: true;
      /** The zone's field ("Time Zone"). */
      timeZoneLabel: string;
      /** Shown when no zone matches what was typed ("No Time Zone Found."). */
      timeZoneEmpty?: ReactNode;
    }
  | { timeZone?: false; timeZoneLabel?: string; timeZoneEmpty?: ReactNode };

/** A date picker's own properties, whichever parts it shows. */
export interface DatePickerBaseProperties extends Omit<BaseProperties, "id" | "defaultValue" | "onChange" | "suffix"> {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /**
   * With a name, the value goes in hidden fields for forms: `<name>` the whole as ISO (`2026-02-10`, `14:30:00`,
   * `2026-02-10T14:30:00`, or with a zone `2026-02-10T14:30:00+00:00[Europe/Lisbon]`; empty while incomplete), and
   * each part shown on its own: `<name>-date` (`yyyy-mm-dd`), `<name>-time` (`hh:mm:ss`) and `<name>-time-zone` (the
   * IANA zone). A range (`selection="range"`) goes in `<name>` as an ISO interval (`2026-02-10/2026-02-13`; empty
   * until both ends are whole), each end whole in `<name>-start` and `<name>-end`, and each end's parts in
   * `<name>-start-date`, `<name>-start-time`, `<name>-end-date` and `<name>-end-time` (the zone, one for both, still
   * in `<name>-time-zone`).
   */
  name?: string;
  /** Seconds in the time; off by default. */
  seconds?: boolean;
  /** The minutes offered, every `minuteStep` (1 by default; 5, 15…). */
  minuteStep?: number;
  /** The seconds offered, every `secondStep` (1 by default). */
  secondStep?: number;
  /** Controlled: the clock the time is shown on, 24-hour or 12-hour (the value stays 24-hour). */
  hourCycle?: 12 | 24;
  /** Uncontrolled: the clock at first; 24-hour by default. */
  defaultHourCycle?: 12 | 24;
  onHourCycleChange?: (hourCycle: 12 | 24) => void;
  /** The first and last days that can be chosen (`yyyy-mm-dd`). */
  min?: string;
  max?: string;
  /**
   * Days that can't be chosen, besides those outside `min` and `max`: a list of days (`yyyy-mm-dd`) or a test of a
   * day. They show disabled, still reached by the arrow keys.
   */
  disabledDays?: readonly string[] | ((day: string) => boolean);
  /** The language dates, months, weekdays and times are written in (`en`, `pt-PT`…); `en` by default. */
  locale?: string;
  /** The weekday weeks start on: 1 (Monday, the default) or 0 (Sunday). */
  weekStart?: 0 | 1;
  /** Today (`yyyy-mm-dd`), where the calendar opens when no day is chosen; the device's today by default. */
  today?: string;
  /** Shown in the field while it is empty (`dd/mm/aaaa`, an example). */
  placeholder?: string;
  /**
   * Shown as the field's error while what was typed isn't a date (or a time) or is outside `min` and `max`; the
   * field is marked invalid then, with or without it.
   */
  invalidError?: ReactNode;
  disabled?: boolean;
  /** The field's id (the label names it); one is made otherwise. */
  id?: string;
  /**
   * Shown by itself in the page: the panel's content (the calendar, the time, the zone, whichever are on) without the
   * field or anything to press to open it, never in the top layer and never closing; what is chosen stays shown.
   * Its box (a `group` named by the label, described by the hint and error) is the main box: every base property
   * reaches it (outlined, index, enabled and medium by default, at rest in the page), then `panel`'s. The value,
   * `defaultValue`, `onChange` and `name` work as with the field; the field's own properties (`placeholder`,
   * `invalidError`, `children`) have nothing to act on. Off by default.
   */
  standalone?: boolean;
  /**
   * The panel it opens (a dialog): the field box's look first (its variant too), then these. Standalone, the box
   * itself, after the base properties.
   */
  panel?: PartProperties;
  /** The calendar (its header and its days, months or years): the panel's look first, then these. */
  calendar?: PartProperties;
  /** The calendar's header row (the month arrows, the month and the year): the calendar's look first. */
  navigation?: PartProperties;
  /** The previous month's arrow (a transparent `Button`): the calendar's look first, then these. */
  previousMonthButton?: DatePickerButtonProperties;
  /** The next month's arrow (a transparent `Button`): the calendar's look first, then these. */
  nextMonthButton?: DatePickerButtonProperties;
  /** The month in the header (an inline `Button` opening the months): the calendar's look first. */
  monthButton?: DatePickerButtonProperties;
  /** The year in the header (an inline `Button` opening the years): the calendar's look first. */
  yearButton?: DatePickerButtonProperties;
  /** The months selector (a grid of the 12 months): the calendar's look first, then these. */
  monthSelector?: PartProperties;
  /** Each month of the selector (a transparent `Button`): the selector's look first, then these. */
  month?: DatePickerButtonProperties;
  /** The years selector (a scrolling grid of years): the calendar's look first, then these. */
  yearSelector?: PartProperties;
  /** Each year of the selector (a transparent `Button`): the selector's look first, then these. */
  year?: DatePickerButtonProperties;
  /** Every day's button (a transparent `Button`): the calendar's look first, then these. */
  day?: DatePickerButtonProperties;
  /** A range's start and end days (filled): the day's look first, then these. */
  rangeBoundaryDay?: DatePickerButtonProperties;
  /** The days inside a range, or its preview (tinted, on their color's see-through background): the day's look first. */
  rangeInsideDay?: DatePickerButtonProperties;
  /** The time (its columns and its clock switch): the panel's look first, then these. */
  timeBox?: PartProperties;
  /** Each column of the time (hours, minutes, seconds, morning or afternoon): the time's look first. */
  timeColumn?: PartProperties;
  /** Each option of a time column (a transparent `Button`): the column's look first, then these. */
  timeOption?: DatePickerButtonProperties;
  /** The switch between the 24-hour and 12-hour clocks (a `Switch`): the time's look first, then these. */
  hourCycleSwitch?: Partial<SwitchProperties>;
  /** The time zone's field (a `Combobox`): the panel's look first, then these. */
  timeZoneCombobox?: Partial<ComboboxProperties>;
}

/** One date (and time): the default. */
export interface DatePickerSingleProperties {
  /** One date, time and zone (the default), or a range of them (`range`). */
  selection?: "single";
  /** Controlled: the date, time and zone, each part on its own (`{}` for none). */
  value?: DateTimeParts;
  /** Uncontrolled: the parts at first. */
  defaultValue?: DateTimeParts;
  /** Called with every part after each change (the time's missing parts filled with 0, the zone with the shown one). */
  onChange?: (value: DateTimeParts) => void;
  /** What the value must be (its parts), each broken rule an item of the error list (see `Field`). */
  rules?: FieldParts<DateTimeParts>["rules"];
  startLabel?: string;
  endLabel?: string;
  spanDisabled?: boolean;
}

/**
 * A range: its start and its end, each a date, a date and time, or a time alone. The first pick sets the start, the
 * second the end; a second pick before the start (or past a disabled day it can't span) starts the range there
 * instead, and a pick once both ends are there starts a new one.
 */
export interface DatePickerRangeProperties {
  selection: "range";
  /** Controlled: the range, each end's parts on their own (`{ start: {}, end: {} }` for none). */
  value?: DateTimeRange;
  /** Uncontrolled: the range at first. */
  defaultValue?: DateTimeRange;
  /** Called with the range after each change (`end` is `{}`, or its time alone, while only the start is picked). */
  onChange?: (value: DateTimeRange) => void;
  /** What the range must be, each broken rule an item of the error list (see `Field`). */
  rules?: FieldParts<DateTimeRange>["rules"];
  /** The start's name ("Start"): its time's caption, and the range read out. */
  startLabel: string;
  /** The end's name ("End"). */
  endLabel: string;
  /** Whether a range may span a disabled day (one of `disabledDays`); off by default. */
  spanDisabled?: boolean;
}

/**
 * A date, time and time zone picker. It builds on Box: every base property reaches its field box and wins over its
 * defaults; its parts take properties of their own. The date, the time and the zone are each on or off (`date`,
 * `time`, `timeZone`), with the words each needs.
 */
export type DatePickerProperties = DatePickerBaseProperties &
  (DatePickerSingleProperties | DatePickerRangeProperties) &
  DatePickerDateLabels &
  DatePickerTimeLabels &
  DatePickerTimeZoneLabels;
