import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";

/** A calendar day, without time or time zone; `month` counts from 0. */
export interface Day {
  year: number;
  month: number;
  day: number;
}

/** A button of the calendar (a month button, a day): a `Button`'s properties, never a link's. */
export type DatePickerButtonProperties = Partial<Extract<ButtonProperties, { href?: undefined }>>;

/**
 * A date picker. It builds on Box: every base property reaches its field box and wins over its defaults; its parts
 * (the calendar, its month navigation and buttons, each day) take properties of their own.
 */
export interface DatePickerProperties extends Omit<BaseProperties, "id" | "defaultValue" | "onChange"> {
  label: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /** Controlled: the day as `yyyy-mm-dd` (empty for none). */
  value?: string;
  /** Uncontrolled: the day at first. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** With a name, the day goes in a hidden field for forms (`yyyy-mm-dd`). */
  name?: string;
  /** The first and last days that can be chosen (`yyyy-mm-dd`). */
  min?: string;
  max?: string;
  /** The language days, months and weekdays are written in (`en`, `pt-PT`…); `en` by default. */
  locale?: string;
  /** The weekday weeks start on: 1 (Monday, the default) or 0 (Sunday). */
  weekStart?: 0 | 1;
  /** Today (`yyyy-mm-dd`), where the calendar opens when no day is chosen; the device's today by default. */
  today?: string;
  /** Shown while no day is chosen. */
  placeholder?: ReactNode;
  /** The month buttons' names ("Previous month", "Next month"). */
  previousLabel: string;
  nextLabel: string;
  disabled?: boolean;
  /** The field's id (the label names it); one is made otherwise. */
  id?: string;
  /** The calendar panel's own properties: the field box's look first, then these. */
  calendar?: PartProperties;
  /** The row with the month and its buttons: the calendar's look first, then these. */
  navigation?: PartProperties;
  /** The previous month's button (a `Button`): the calendar's look first, then these. */
  previousMonthButton?: DatePickerButtonProperties;
  /** The next month's button (a `Button`): the calendar's look first, then these. */
  nextMonthButton?: DatePickerButtonProperties;
  /** Every day's button (a `Button`): the calendar's look first, then these. */
  day?: DatePickerButtonProperties;
}
