"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import {
  Box,
  defined,
  isFilled,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import {
  floatingBackgroundColor,
  floatingVariant,
} from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { Combobox } from "@sharadox/graphical-user-interface-web-library/combobox";
import type { ComboboxProperties } from "@sharadox/graphical-user-interface-web-library/combobox/type";
import { controlAria, splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { Field, useFieldCheck } from "@sharadox/graphical-user-interface-web-library/field";
import { Switch } from "@sharadox/graphical-user-interface-web-library/switch";
import {
  addDays,
  addMonths,
  daysInMonth,
  deviceTimeZone,
  formatLocalDate,
  formatLocalDateTime,
  formatLocalTime,
  hasTime,
  monthDays,
  parseIsoDate,
  parseLocalDate,
  parseLocalDateTime,
  parseLocalTime,
  timeZoneLabel as timeZoneWords,
  timeZonePlace,
  timeZones,
  toInstant,
  toIsoDate,
  toIsoInstant,
  toIsoTime,
  toZonedDateTime,
  utcOffset,
  utcOffsetAt,
} from "@sharadox/graphical-user-interface-web-library/date-time";
import type { DateTimeParts } from "@sharadox/graphical-user-interface-web-library/date-time/type";
import type {
  DatePickerButtonProperties,
  DatePickerProperties,
} from "@sharadox/graphical-user-interface-web-library/date-picker/type";
import styles from "./index.module.scss";

const pad = (number: number) => String(number).padStart(2, "0");

/** Today on this device, as `yyyy-mm-dd`. */
const deviceToday = () => {
  const now = new Date();
  return toIsoDate({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() })!;
};

/** A part's properties as a button's. */
const buttonPart = (piece: PartProperties, part: DatePickerButtonProperties | undefined) =>
  partProperties(piece, part as PartProperties) as DatePickerButtonProperties;

/** The morning's and the afternoon's words in a language ("AM", "PM"). */
const periodWords = (locale: string) =>
  [0, 12].map(
    (hour) =>
      new Intl.DateTimeFormat(locale, { hour: "numeric", hourCycle: "h12", timeZone: "UTC" })
        .formatToParts(new Date(Date.UTC(2000, 0, 1, hour)))
        .find((part) => part.type === "dayPeriod")!.value,
  );

/**
 * Scrolls a box that scrolls on its own (and is positioned, so it is its items' offset parent) to have an item in its
 * middle, without scrolling the page as `scrollIntoView` would.
 */
const centerIn = (box: HTMLElement, item: HTMLElement | null) => {
  if (item) box.scrollTop = item.offsetTop - (box.clientHeight - item.offsetHeight) / 2;
};

/** What was typed in each column lately. */
const TYPED = new WeakMap<Element, { text: string; at: number }>();

/**
 * Finds an option of a column by what was typed: the keys pressed within a second of each other, else the last one
 * alone. A number is found with or without its leading zeros ("8" finds "08").
 */
const typeAhead = (column: Element, key: string, labels: readonly string[]): number => {
  const typed = TYPED.get(column) ?? { text: "", at: 0 };
  const now = Date.now();
  const letter = key.toLowerCase();
  const text = (now - typed.at < 1000 ? typed.text : "") + letter;
  Object.assign(typed, { text, at: now });
  TYPED.set(column, typed);
  const find = (start: string) =>
    labels.findIndex((label) =>
      [label, label.replace(/^0+(?=\d)/, "")].some((each) => each.toLowerCase().startsWith(start)),
    );
  const found = find(text);
  if (found !== -1 || text === letter) return found;
  typed.text = letter;
  return find(letter);
};

interface TimeColumnProperties {
  label: string | undefined;
  options: ReadonlyArray<{ value: number; label: string }>;
  chosen: number | undefined;
  onChoose: (value: number) => void;
  column: PartProperties;
  option: DatePickerButtonProperties;
}

/**
 * One column of the time (hours, minutes, seconds, morning or afternoon): a list of options, one tab stop, the
 * chosen one active. The arrows, Home, End, Page Up and Page Down choose as they move, and typed digits or letters
 * jump to the option starting with them.
 */
function TimeColumn({ label, options, chosen, onChoose, column, option }: TimeColumnProperties) {
  const list = useRef<HTMLDivElement>(null);
  const index = Math.max(
    0,
    options.findIndex((each) => each.value === chosen),
  );
  // It opens scrolled to the chosen option, in the middle; then the focus keeps the options moved to in view.
  useEffect(() => {
    centerIn(list.current!, list.current!.querySelector('[aria-selected="true"]'));
  }, []);
  const keyDown = (event: KeyboardEvent<HTMLElement>, at: number) => {
    const columnElement = event.currentTarget.closest('[role="listbox"]')!;
    const go = (to: number) => {
      const next = options[Math.max(0, Math.min(options.length - 1, to))]!;
      onChoose(next.value);
      columnElement.querySelector<HTMLElement>(`[data-value="${next.value}"]`)!.focus();
    };
    const moves: Record<string, number> = {
      ArrowDown: at + 1,
      ArrowUp: at - 1,
      Home: 0,
      End: options.length - 1,
      PageDown: at + 5,
      PageUp: at - 5,
    };
    if (event.key in moves) {
      event.preventDefault();
      go(moves[event.key]!);
    } else if (event.key.length === 1) {
      const found = typeAhead(
        columnElement,
        event.key,
        options.map((each) => each.label),
      );
      if (found !== -1) go(found);
    }
  };
  return (
    <Box
      direction="top-to-bottom"
      align="stretch"
      justify="start"
      {...ownProperties(column, {
        role: "listbox",
        "aria-label": label,
        className: classNames(styles.column, column.className),
      })}
      ref={list}
    >
      {options.map((each, at) => (
        <Button
          key={each.value}
          variant="transparent"
          color="index"
          size="medium"
          {...(ownProperties(option, {
            role: "option",
            "aria-selected": each.value === chosen,
            chosen: each.value === chosen,
            "data-value": each.value,
            tabIndex: at === index ? 0 : -1,
            onClick: () => onChoose(each.value),
            onKeyDown: (event: KeyboardEvent<HTMLElement>) => keyDown(event, at),
            className: classNames(styles.choice, option.className),
          }) as DatePickerButtonProperties)}
        >
          {each.label}
        </Button>
      ))}
    </Box>
  );
}

/**
 * A date, time and time zone picker: a field to type the date (and the time) in, the way the page's language writes
 * it (`27/11/2026, 14:30` in `pt-PT`, `11/27/2026, 2:30 PM` in `en-US` on the 12-hour clock; ISO `2026-11-27` in
 * any), read as it is typed: a valid entry is the value at once (and moves the panel); an invalid one (or a day
 * outside `min` and `max`) keeps its text, changes nothing, and once left is marked invalid (`aria-invalid`, the
 * error's color, and `invalidError` as the field's error); emptied, the value is empty; left, a valid text is
 * written the locale's way again. Its `rules` check the value's parts, after that error (see `Field`). Being on the field (a press or Tab) opens a panel under it, the focus staying in
 * the field; Alt+ArrowDown moves the focus into it. The field is a combobox opening a dialog (the date picker combobox
 * of the ARIA practices); the calendar or the clock at the end of its content only shows what it opens
 * (above it without room below), in the browser's top layer so no ancestor that scrolls or clips can cut it, with
 * the parts it is given, each on or off: the date (on by default) in a calendar, the time (`time`) in columns of
 * hours, minutes and (with `seconds`) seconds with a switch between the 24-hour clock (the default) and the 12-hour
 * one, and the time zone (`timeZone`) in a searchable list of every zone the browser knows, by place (the device's
 * first, and chosen until another is; it shows beside the typed text, and is chosen only in the panel). The value is its parts (`{ year, month, day, hour, minute, second,
 * utcTimeZone }`, the hour always 24-hour), and with a `name` it goes in hidden fields as ISO strings.
 *
 * The calendar follows the ARIA date picker pattern: the arrows move by day and week, Home and End to the week's
 * start and end, Page Up and Page Down by month (with Shift, by year), Enter chooses; the month and the year in its
 * header open a grid of the months and a scrolling grid of the years to jump to one; days outside `min` and `max`
 * can't be chosen. Escape goes back to the days, then closes; a press outside or the focus leaving (Tab) closes; focus goes
 * back to the field, which opens it again only on its next press or typing.
 *
 * It builds on Box: every base property reaches its field box (but every `aria-*`, which goes to its input, an
 * `aria-describedby` joining the hint's, the error's and the zone's) and wins over its defaults (outlined, index or
 * the error color, its content spaced between: the input, then the calendar or the clock); a press anywhere on it
 * focuses the field; the field box is active while the panel is open. The panel follows the field box's look (its variant,
 * outlined for an inline field or a transparent one with no background; color (the error's with an error), color style, corner, line, size and
 * glass) and is active on the `background` color's see-through tint with opaque transparency (its alphas mirrored: 15% becomes 85%; `opaqueTransparency={false}` turns it off), like every floating panel (a `panel` state, background or
 * background color wins); inside a filled
 * one everything takes
 * the fill's text color. A large picker's calendar (its days, arrows, months and years) is medium below 640 pixels
 * wide, where the panel is a sheet across the screen, so a whole week fits; large from 640 (a size its parts give
 * wins). Its parts, each taking the look of the box it sits in first: `panel`; `calendar`; `navigation`; `previousMonthButton` and `nextMonthButton` (transparent); `monthButton` and
 * `yearButton` (inline); `monthSelector` and `month`; `yearSelector` and `year`; `day` (transparent, the chosen one
 * active); `timeBox` (its columns and switch centered); `timeColumn`; `timeOption` (transparent); `hourCycleSwitch` (a small
 * `Switch`, whatever the picker's size, unless its part says); and
 * `timeZoneCombobox` (a `Combobox`).
 *
 * Standalone (`standalone`), it shows the panel's content by itself in the page, with no field and nothing to press:
 * any composition of the date, the time and the zone, never in the top layer and never closing (a day, an hour or a
 * zone chosen stays shown; Escape only leaves the months or the years). Its box is the main box: a `group` named by
 * the label (shown above it, like a field's) and described by the hint and the error, taking every base property
 * (outlined, index or the error color, enabled and medium by default, at rest in the page, as wide as its content and
 * never wider than its container), then `panel`'s; disabled, nothing in it can be reached (`inert`). The keyboard
 * and ARIA are the calendar's (a grid with one day in the tab order); the focus follows the calendar only once it is
 * inside. `value`, `defaultValue`, `onChange` and `name` work the same.
 *
 * @example
 * <DatePicker standalone label="Delivery Day" name="delivery" min={today} previousLabel="Previous Month" nextLabel="Next Month" chooseMonthLabel="Choose a Month" chooseYearLabel="Choose a Year" />
 *
 * @example
 * <DatePicker label="Visit" name="visit" time timeZone locale="pt-PT" min={today} invalidError="Escreva uma data, como 27/11/2026." previousLabel="Mês Anterior" nextLabel="Mês Seguinte" chooseMonthLabel="Escolher o Mês" chooseYearLabel="Escolher o Ano" timeLabel="Hora" hourLabel="Hora" minuteLabel="Minuto" periodLabel="Manhã ou Tarde" twelveHourLabel="Relógio de 12 Horas" timeZoneLabel="Fuso Horário" />
 */
export function DatePicker(properties: DatePickerProperties) {
  const {
    label,
    hideLabel,
    hint,
    error,
    rules,
    value,
    defaultValue,
    onChange,
    name,
    date: dateShown = true,
    time: timeShown = false,
    timeZone: timeZoneShown = false,
    seconds = false,
    minuteStep = 1,
    secondStep = 1,
    hourCycle,
    defaultHourCycle = 24,
    onHourCycleChange,
    min,
    max,
    locale = "en",
    weekStart = 1,
    today = deviceToday(),
    placeholder,
    invalidError,
    previousLabel,
    nextLabel,
    chooseMonthLabel,
    chooseYearLabel,
    timeLabel,
    hourLabel,
    minuteLabel,
    secondLabel,
    periodLabel,
    twelveHourLabel,
    timeZoneLabel,
    timeZoneEmpty,
    disabled,
    id,
    className,
    panel: panelPart,
    calendar: calendarPart,
    navigation: navigationPart,
    previousMonthButton,
    nextMonthButton,
    monthButton,
    yearButton,
    monthSelector,
    month: monthPart,
    yearSelector,
    year: yearPart,
    day: dayPart,
    timeBox,
    timeColumn,
    timeOption,
    hourCycleSwitch,
    timeZoneCombobox,
    standalone = false,
    children,
    ...given
  } = properties;
  // Aria attributes go to the button, which a screen reader reads; everything else to the field box.
  const { aria, rest: base } = splitAria(given);
  const [own, setOwn] = useState<DateTimeParts>(defaultValue ?? {});
  const chosen = value ?? own;
  const [device] = useState(deviceTimeZone);
  const zone = timeZoneShown ? (chosen.utcTimeZone ?? device) : undefined;
  const current: DateTimeParts = zone ? { ...chosen, utcTimeZone: zone } : chosen;
  const [ownCycle, setOwnCycle] = useState(defaultHourCycle);
  const cycle = hourCycle ?? ownCycle;
  const [open, setOpen] = useState(false);
  const presence = usePresence(open);
  const [view, setView] = useState<"days" | "months" | "years">("days");
  const chosenDay = toIsoDate(chosen);
  const [focused, setFocused] = useState(chosenDay ?? today);
  // The year the years selector was opened on: its range, a hundred years each way, stays put while it is open.
  const [yearsAround, setYearsAround] = useState(0);
  // The day the months or years were opened on, gone back to when they are left without a choice.
  const [openedOn, setOpenedOn] = useState(focused);
  // The text being typed, until the field is left (then the value is written the locale's way again).
  const [typed, setTyped] = useState<string>();
  // Whether what was typed, once left, isn't a date (or a time) the picker takes.
  const [invalid, setInvalid] = useState(false);
  // Its error list: the error passed, else what was typed once invalid; then its rules, once checking.
  const check = useFieldCheck({ error: error ?? (invalid ? invalidError : undefined), rules, value: chosen });
  // The panel follows the field box's look, its variant too (outlined for a field without a box), and its color: the
  // error's while it has one, over any color given (which comes back once fixed); inside a fill, everything takes the
  // fill's text color.
  // Standalone, the panel is the main box: every base property reaches it, then its own part's.
  const panel = standalone
    ? { ...defined(base), ...defined(panelPart ?? {}), ...((check.invalid || invalid) && { color: "error" }) }
    : partProperties(
        { ...defined(base), ...((check.invalid || invalid) && { color: "error" }) },
        { variant: floatingVariant(base), ...defined(panelPart ?? {}) },
      );
  const filled = isFilled(panel.variant);
  const inside: PartProperties = filled ? { ...panel, color: "inherit" } : panel;
  // Large, a week of days doesn't fit across a phone's sheet (below 640 pixels wide): the calendar (its days, arrows,
  // months and years) is medium there, large from 640. A size given to the calendar, or to any of its parts, wins.
  const calendar = partProperties(
    inside.size === "large" ? { ...inside, size: { base: "medium", 640: "large" } } : inside,
    calendarPart,
  );
  const navigation = partProperties(calendar, navigationPart);
  const time = partProperties(inside, timeBox);
  const column = partProperties(time, timeColumn);
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const panelElement = useRef<HTMLDivElement>(null);
  // Set when the panel opens, so the focus moves into it even from the field.
  const focusPanel = useRef(false);
  // Asked each time the focus should move into the panel, even when it is already open.
  const [focusAsked, setFocusAsked] = useState(0);
  // Set while the panel gives the focus back to the field, which then doesn't open it again.
  const givingBack = useRef(false);
  // Standalone: whether the focus is in it (or was, on something since gone: a month left for the days), so the
  // focus follows the calendar only then, never taken from the page.
  const engaged = useRef(false);
  // In the top layer while it is on the page (leaving too), by its field; shown before the focus moves in.
  useTopLayer(panelElement, presence.present);
  const shown = parseIsoDate(focused) as Required<Pick<DateTimeParts, "year" | "month" | "day">>;

  const write = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(toInstant(parseIsoDate(day)!));
  const allowed = (day: string) => (min === undefined || day >= min) && (max === undefined || day <= max);
  const monthStart = toIsoDate({ ...shown, day: 1 })!;
  const weeks = monthDays(shown.year, shown.month, weekStart);
  const todayYear = parseIsoDate(today)!.year!;
  const firstYear = min ? parseIsoDate(min)!.year! : Math.min(todayYear, yearsAround) - 100;
  const lastYear = max ? parseIsoDate(max)!.year! : Math.max(todayYear, yearsAround) + 100;

  // The focus follows the calendar: the day, month or year it is on (standalone, only while it is inside).
  useEffect(() => {
    if (standalone ? !engaged.current : !open) return;
    // Typed into while the panel is open, the calendar follows, but the focus stays in the field.
    if (!focusPanel.current && document.activeElement === field.current) return;
    focusPanel.current = false;
    const panelElement = root.current!.querySelector<HTMLElement>("[data-panel]")!;
    if (!dateShown) {
      panelElement.querySelector<HTMLElement>('[role="listbox"] [tabindex="0"], [role="combobox"]')!.focus();
      return;
    }
    const at = parseIsoDate(focused)!;
    const target = {
      days: `[data-day="${focused}"]`,
      months: `[data-month="${at.month}"]`,
      years: `[data-year="${at.year}"]`,
    };
    panelElement.querySelector<HTMLElement>(target[view])!.focus();
  }, [open, view, focused, dateShown, focusAsked, standalone]);
  // The years open scrolled to the year shown, in the middle.
  useEffect(() => {
    if (view !== "years") return;
    const years = root.current!.querySelector<HTMLElement>("[data-selector]")!;
    centerIn(years, years.querySelector('[data-year][tabindex="0"]'));
  }, [view]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const replace = (next: DateTimeParts) => {
    if (value === undefined) setOwn(next);
    onChange?.(next);
  };
  // A change in the panel: the field writes the new value, and whatever was typed goes.
  const update = (changes: DateTimeParts) => {
    setTyped(undefined);
    setInvalid(false);
    replace({ ...current, ...changes });
  };
  // A part of the time chosen fills the others with zero.
  const setTime = (changes: DateTimeParts) =>
    update({
      hour: current.hour ?? 0,
      minute: current.minute ?? 0,
      ...(seconds && { second: current.second ?? 0 }),
      ...changes,
    });
  const show = () => {
    focusPanel.current = true;
    setFocusAsked((asked) => asked + 1);
    setFocused(chosenDay ?? today);
    setView("days");
    setOpen(true);
  };
  /** Opens the panel with the focus left in the field, on the chosen day or today. */
  const showFromField = () => {
    if (open) return;
    setFocused(chosenDay ?? today);
    setView("days");
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    givingBack.current = true;
    field.current!.focus();
    givingBack.current = false;
  };

  // What the field takes: the date, then any time; or the time alone; or nothing (the zone alone, chosen in the panel).
  const typable = dateShown || timeShown;
  /** What was typed as parts, when it is a date (within `min` and `max`) or a time the picker shows. */
  const read = (text: string) => {
    const parts = dateShown
      ? (timeShown ? parseLocalDateTime : parseLocalDate)(text, locale)
      : parseLocalTime(text, locale);
    const day = parts && toIsoDate(parts);
    return parts && (!day || allowed(day)) ? parts : undefined;
  };
  const typeInto = (text: string) => {
    setTyped(text);
    // Typing opens the panel (the focus stays in the field), on the chosen day or today until a day is typed.
    showFromField();
    const parts = text.trim() === "" ? {} : read(text);
    if (!parts) return;
    setInvalid(false);
    const { year, month, day } = parts;
    replace({
      ...(zone && { utcTimeZone: zone }),
      ...(dateShown && defined({ year, month, day })),
      // A time typed (the seconds filled with 0 when shown, dropped when not); a date alone has none.
      ...(hasTime(parts) && {
        hour: parts.hour,
        minute: parts.minute,
        ...(seconds && { second: parts.second ?? 0 }),
      }),
    });
    if (day !== undefined) setFocused(toIsoDate(parts)!);
  };
  /** Left (or Enter pressed): an invalid text is marked, a valid one written the locale's way. */
  const leave = () => {
    if (typed === undefined) return;
    if (typed.trim() !== "" && !read(typed)) setInvalid(true);
    else setTyped(undefined);
  };
  const chooseDay = (day: string) => {
    if (!allowed(day)) return;
    setFocused(day);
    update(parseIsoDate(day)!);
    // A date alone is done once chosen; with a time or a zone, the panel stays for them. Standalone, it always stays.
    if (!timeShown && !timeZoneShown && !standalone) close();
  };
  const dayKey = (event: KeyboardEvent<HTMLElement>) => {
    const weekday = (new Date(toInstant(shown)!).getUTCDay() - weekStart + 7) % 7;
    const months = event.shiftKey ? 12 : 1;
    const moves: Record<string, () => string> = {
      ArrowRight: () => addDays(focused, 1),
      ArrowLeft: () => addDays(focused, -1),
      ArrowDown: () => addDays(focused, 7),
      ArrowUp: () => addDays(focused, -7),
      Home: () => addDays(focused, -weekday),
      End: () => addDays(focused, 6 - weekday),
      PageDown: () => addMonths(focused, months),
      PageUp: () => addMonths(focused, -months),
    };
    if (event.key in moves) {
      event.preventDefault();
      setFocused(moves[event.key]!());
    } else if (event.key === "Enter") {
      event.preventDefault();
      chooseDay(focused);
    }
  };
  /** Moves within a grid of `count` items from `first`, `columns` a row: the arrows stay at its edges. */
  const gridMove = (event: KeyboardEvent<HTMLElement>, at: number, first: number, count: number, columns: number) => {
    const last = first + count - 1;
    const page = columns * 5;
    const moves: Record<string, number> = {
      ArrowRight: at + 1,
      ArrowLeft: at - 1,
      ArrowDown: at + columns,
      ArrowUp: at - columns,
      Home: first,
      End: last,
      PageDown: Math.min(last, at + page),
      PageUp: Math.max(first, at - page),
    };
    if (!(event.key in moves)) return undefined;
    event.preventDefault();
    const to = moves[event.key]!;
    return to < first || to > last ? undefined : to;
  };
  const toMonth = (month: number) => addMonths(focused, month - shown.month);
  const toYear = (year: number) => addMonths(focused, 12 * (year - shown.year));
  const panelKey = (event: KeyboardEvent<HTMLElement>) => {
    // A control inside that used Escape (an open list) keeps it.
    if (event.key !== "Escape" || event.defaultPrevented) return;
    // Standalone, on the days, there is nothing to close.
    if (standalone && view === "days") return;
    event.preventDefault();
    if (view === "days") close();
    else back();
  };
  /** Opens the months or the years, or (pressed again) goes back to the days. */
  const toggle = (selector: "months" | "years") => {
    if (view === selector) return back();
    if (view === "days") setOpenedOn(focused);
    setView(selector);
  };
  /** Back to the days without a choice: on the day the selector was opened on. */
  const back = () => {
    setFocused(openedOn);
    setView("days");
  };

  const previousMonth = addMonths(monthStart, -1);
  const nextMonth = addMonths(monthStart, 1);
  const lastOfMonth = (start: string) => addDays(addMonths(start, 1), -1);
  const weekdays = weeks[0]!.map((day) => ({
    short: write(day, { weekday: "short" }).replace(/\.$/, "").slice(0, 2),
    long: write(day, { weekday: "long" }),
  }));
  const monthName = write(monthStart, { month: "long" });
  const yearName = write(monthStart, { year: "numeric" });

  // Every zone's offset is shown at the value's wall time (read in UTC, so it doesn't move with the zone chosen).
  const zoneMoment = toIsoInstant({ ...current, utcTimeZone: "UTC" });
  const zoneOptions = useMemo(() => {
    if (!zone) return [];
    const at = zoneMoment ? new Date(zoneMoment) : new Date();
    const known = timeZones();
    // The device's zone first, and the chosen one when the browser lists it under another name.
    const first = [...new Set([zone, device])].filter((each) => each === device || !known.includes(each));
    return [...first, ...known.filter((each) => !first.includes(each))].map((each) => ({
      value: each,
      label: timeZoneWords(each, at),
    }));
  }, [zone, device, zoneMoment]);

  // The field's text: what is being typed, else the value written as it is typed in the locale.
  // The zone's words, beside the typed text (or the field's text, when nothing is typed).
  const zoneWords = zone ? `${timeZonePlace(zone)} (UTC${utcOffsetAt(current) ?? utcOffset(zone)})` : "";
  const written = !typable
    ? zoneWords
    : dateShown
      ? timeShown
        ? formatLocalDateTime(current, locale, cycle, seconds)
        : formatLocalDate(current, locale)
      : formatLocalTime(current, locale, cycle, seconds);
  const marked = check.invalid;
  // The form's fields: the whole as ISO once every part shown is whole, and each part shown on its own.
  const isoDate = dateShown ? toIsoDate(current) : undefined;
  const isoTime = timeShown ? toIsoTime(current) : undefined;
  const whole =
    (dateShown && !isoDate) || (timeShown && !isoTime) || (!dateShown && !timeShown)
      ? ""
      : !zone
        ? [isoDate, isoTime].filter(Boolean).join("T")
        : isoDate
          ? toZonedDateTime(timeShown ? current : { ...parseIsoDate(isoDate), utcTimeZone: zone })!
          : `${isoTime}[${zone}]`;

  const hours =
    cycle === 24
      ? Array.from({ length: 24 }, (_, hour) => ({ value: hour, label: pad(hour) }))
      : [12, ...Array.from({ length: 11 }, (_, hour) => hour + 1)].map((hour) => ({ value: hour, label: pad(hour) }));
  const afternoon = (current.hour ?? 0) >= 12;
  const steps = (step: number) =>
    Array.from({ length: Math.ceil(60 / step) }, (_, index) => ({ value: index * step, label: pad(index * step) }));
  const timeOptionPart = buttonPart(column, timeOption);

  const months = Array.from({ length: 12 }, (_, index) => index + 1);
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index);
  const rows = <Item,>(items: Item[], columns: number) =>
    Array.from({ length: Math.ceil(items.length / columns) }, (_, row) =>
      items.slice(row * columns, (row + 1) * columns),
    );
  const monthOptions = buttonPart(partProperties(calendar, monthSelector), monthPart);
  const yearOptions = buttonPart(partProperties(calendar, yearSelector), yearPart);
  const dayButton = buttonPart(calendar, dayPart);

  // What the panel holds (the calendar, the time, the zone), in the panel or, standalone, in the page.
  const content = () => (
    <>
      {(dateShown || timeShown) && (
        <Box justify="start" align="start" gap={12} wrap="wrap" className={styles.sections}>
          {dateShown && (
            <Box
              direction="top-to-bottom"
              align="stretch"
              justify="start"
              gap={8}
              {...ownProperties(calendar, {
                "data-calendar": "",
                className: classNames(styles.calendar, calendar.className),
              })}
            >
              <Box
                justify={view === "days" ? "space-between" : "center"}
                gap={8}
                {...ownProperties(navigation, { "data-navigation": "" })}
              >
                {view === "days" && (
                  <Button
                    square
                    variant="transparent"
                    color="index"
                    size="medium"
                    icon="chevron-left"
                    {...(ownProperties(buttonPart(calendar, previousMonthButton), {
                      "aria-label": previousLabel,
                      disabled: min !== undefined && lastOfMonth(previousMonth) < min,
                      onClick: () => setFocused(addMonths(focused, -1)),
                    }) as DatePickerButtonProperties)}
                  />
                )}
                {/* A plain span groups the month and the year, so a change of either is read out. */}
                <span aria-live="polite" className={styles.title}>
                  <Button
                    variant="inline"
                    color="index"
                    size="medium"
                    {...(ownProperties(buttonPart(calendar, monthButton), {
                      "data-view-button": "months",
                      "aria-expanded": view === "months",
                      "aria-label": `${monthName}, ${chooseMonthLabel}`,
                      onClick: () => toggle("months"),
                      className: classNames(styles.heading, monthButton?.className),
                    }) as DatePickerButtonProperties)}
                  >
                    {monthName}
                  </Button>
                  <Button
                    variant="inline"
                    color="index"
                    size="medium"
                    {...(ownProperties(buttonPart(calendar, yearButton), {
                      "data-view-button": "years",
                      "aria-expanded": view === "years",
                      "aria-label": `${yearName}, ${chooseYearLabel}`,
                      onClick: () => {
                        setYearsAround(shown.year);
                        toggle("years");
                      },
                      className: classNames(styles.heading, yearButton?.className),
                    }) as DatePickerButtonProperties)}
                  >
                    {yearName}
                  </Button>
                </span>
                {view === "days" && (
                  <Button
                    square
                    variant="transparent"
                    color="index"
                    size="medium"
                    icon="chevron-right"
                    {...(ownProperties(buttonPart(calendar, nextMonthButton), {
                      "aria-label": nextLabel,
                      disabled: max !== undefined && nextMonth > max,
                      onClick: () => setFocused(addMonths(focused, 1)),
                    }) as DatePickerButtonProperties)}
                  />
                )}
              </Box>
              {view === "days" && (
                <table role="grid" aria-label={`${monthName} ${yearName}`} className={styles.grid}>
                  <thead>
                    <tr>
                      {weekdays.map((weekday) => (
                        <th key={weekday.long} role="columnheader" abbr={weekday.long} className={styles.weekday}>
                          {weekday.short}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {weeks.map((week) => (
                      <tr key={week[0]}>
                        {week.map((day) => (
                          <td
                            key={day}
                            role="gridcell"
                            aria-selected={day === chosenDay}
                            {...(parseIsoDate(day)!.month !== shown.month && { "data-outside": "" })}
                            className={styles.cell}
                          >
                            <Button
                              square
                              variant="transparent"
                              color="index"
                              size="medium"
                              // Disabled but still focusable, so the arrow keys can pass over it.
                              state={allowed(day) ? undefined : "disabled"}
                              {...(ownProperties(dayButton, {
                                // The chosen day keeps the others' variant and shows the active state,
                                // still taking clicks (pressed again, it is chosen again).
                                chosen: day === chosenDay && allowed(day),
                                "data-day": day,
                                tabIndex: day === focused ? 0 : -1,
                                "aria-label": write(day, { dateStyle: "full" }),
                                "aria-current": day === today ? ("date" as const) : undefined,
                                onClick: () => chooseDay(day),
                                onKeyDown: dayKey,
                                className: classNames(styles.day, styles.choice, dayButton.className),
                              }) as DatePickerButtonProperties)}
                            >
                              {parseIsoDate(day)!.day}
                            </Button>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {view === "months" && (
                <Box
                  direction="top-to-bottom"
                  align="stretch"
                  {...ownProperties(partProperties(calendar, monthSelector), {
                    role: "grid",
                    "aria-label": chooseMonthLabel,
                    "data-selector": "",
                    className: classNames(styles.selector, monthSelector?.className),
                  })}
                >
                  {rows(months, 3).map((row) => (
                    <div key={row[0]} role="row" className={styles.row}>
                      {row.map((month) => {
                        const first = toIsoDate({ year: shown.year, month, day: 1 })!;
                        const last = toIsoDate({
                          year: shown.year,
                          month,
                          day: daysInMonth(shown.year, month),
                        })!;
                        const possible = (min === undefined || last >= min) && (max === undefined || first <= max);
                        return (
                          <div
                            key={month}
                            role="gridcell"
                            aria-selected={month === shown.month}
                            className={styles.item}
                          >
                            <Button
                              variant="transparent"
                              color="index"
                              size="medium"
                              state={possible ? undefined : "disabled"}
                              {...(ownProperties(monthOptions, {
                                chosen: month === shown.month && possible,
                                "data-month": month,
                                tabIndex: month === shown.month ? 0 : -1,
                                "aria-label": write(first, { month: "long" }),
                                onClick: () => {
                                  setFocused(toMonth(month));
                                  setView("days");
                                },
                                onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
                                  const to = gridMove(event, month, 1, 12, 3);
                                  if (to !== undefined) setFocused(toMonth(to));
                                },
                                className: classNames(styles.choice, monthOptions.className),
                              }) as DatePickerButtonProperties)}
                            >
                              {write(first, { month: "short" })}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </Box>
              )}
              {view === "years" && (
                <Box
                  direction="top-to-bottom"
                  align="stretch"
                  justify="start"
                  {...ownProperties(partProperties(calendar, yearSelector), {
                    role: "grid",
                    "aria-label": chooseYearLabel,
                    "data-selector": "",
                    className: classNames(styles.selector, styles.years, yearSelector?.className),
                  })}
                >
                  {rows(years, 4).map((row) => (
                    <div key={row[0]} role="row" className={styles.row}>
                      {row.map((year) => (
                        <div key={year} role="gridcell" aria-selected={year === shown.year} className={styles.item}>
                          <Button
                            variant="transparent"
                            color="index"
                            size="medium"
                            {...(ownProperties(yearOptions, {
                              chosen: year === shown.year,
                              "data-year": year,
                              tabIndex: year === shown.year ? 0 : -1,
                              onClick: () => {
                                setFocused(toYear(year));
                                setView("days");
                              },
                              onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
                                const to = gridMove(event, year, firstYear, years.length, 4);
                                if (to !== undefined) setFocused(toYear(to));
                              },
                              className: classNames(styles.choice, yearOptions.className),
                            }) as DatePickerButtonProperties)}
                          >
                            {year}
                          </Button>
                        </div>
                      ))}
                    </div>
                  ))}
                </Box>
              )}
            </Box>
          )}
          {timeShown && (
            <Box
              direction="top-to-bottom"
              align="center"
              justify="start"
              gap={8}
              {...ownProperties(time, {
                role: "group",
                "aria-label": timeLabel,
                className: classNames(styles.time, time.className),
              })}
            >
              {/* Centered where the time box has room to spare, like the switch under them. */}
              <Box justify="center" align="stretch" gap={4} className={styles.columns}>
                <TimeColumn
                  label={hourLabel}
                  options={hours}
                  chosen={
                    current.hour === undefined ? undefined : cycle === 24 ? current.hour : current.hour % 12 || 12
                  }
                  onChoose={(hour) => setTime({ hour: cycle === 24 ? hour : (hour % 12) + (afternoon ? 12 : 0) })}
                  column={column}
                  option={timeOptionPart}
                />
                <TimeColumn
                  label={minuteLabel}
                  options={steps(minuteStep)}
                  chosen={current.minute}
                  onChoose={(minute) => setTime({ minute })}
                  column={column}
                  option={timeOptionPart}
                />
                {seconds && (
                  <TimeColumn
                    label={secondLabel}
                    options={steps(secondStep)}
                    chosen={current.second}
                    onChoose={(second) => setTime({ second })}
                    column={column}
                    option={timeOptionPart}
                  />
                )}
                {cycle === 12 && (
                  <TimeColumn
                    label={periodLabel}
                    options={periodWords(locale).map((words, period) => ({ value: period, label: words }))}
                    chosen={current.hour === undefined ? undefined : Number(afternoon)}
                    onChoose={(period) => setTime({ hour: ((current.hour ?? 0) % 12) + period * 12 })}
                    column={column}
                    option={timeOptionPart}
                  />
                )}
              </Box>
              <Switch
                label={twelveHourLabel}
                {...ownProperties(partProperties({ ...time, size: "small" }, hourCycleSwitch as PartProperties), {
                  checked: cycle === 12,
                  onChange: (twelve: boolean) => {
                    const next = twelve ? 12 : 24;
                    if (hourCycle === undefined) setOwnCycle(next);
                    onHourCycleChange?.(next);
                  },
                })}
              />
            </Box>
          )}
        </Box>
      )}
      {zone && (
        <Combobox
          key={zoneMoment}
          label={timeZoneLabel}
          options={zoneOptions}
          empty={timeZoneEmpty}
          {...(ownProperties(partProperties(inside, timeZoneCombobox as PartProperties), {
            value: zone,
            onChange: (utcTimeZone: string) => update({ utcTimeZone }),
            // In a filled panel, the list is filled like it.
            listbox: {
              ...(filled && defined({ variant: panel.variant, color: panel.color })),
              ...timeZoneCombobox?.listbox,
            },
          }) as Partial<ComboboxProperties>)}
        />
      )}
    </>
  );
  const hiddenFields = name && (
    <>
      <input type="hidden" name={name} value={whole} />
      {dateShown && <input type="hidden" name={`${name}-date`} value={isoDate ?? ""} />}
      {timeShown && <input type="hidden" name={`${name}-time`} value={isoTime ?? ""} />}
      {zone && <input type="hidden" name={`${name}-time-zone`} value={zone} />}
    </>
  );

  if (standalone)
    return (
      <Field label={label} hideLabel={hideLabel} hint={hint} check={check} id={id}>
        {(control) => {
          const lifeless = (base.state ?? (disabled ? "disabled" : undefined)) === "disabled";
          return (
            <div
              ref={root}
              className={styles.anchor}
              onFocus={() => (engaged.current = true)}
              // Gone elsewhere on the page; nowhere (what had it left the page) keeps it.
              onBlur={(event) => {
                const to = event.relatedTarget as Node | null;
                if (to && !root.current!.contains(to)) engaged.current = false;
              }}
            >
              {hiddenFields}
              <Box
                variant="outlined"
                color={marked ? "error" : "index"}
                size="medium"
                direction="top-to-bottom"
                align="stretch"
                gap={12}
                padding={12}
                {...ownProperties(panel, {
                  // At rest in the page, unless a state is passed: disabled when it is.
                  state: base.state ?? panelPart?.state ?? (disabled ? "disabled" : "enabled"),
                  ...controlAria(aria, {
                    // Named by its label, described by its hint and error, like a field's control.
                    id: control.id,
                    role: "group",
                    "aria-labelledby": `${control.id}-label`,
                    ...(control["aria-describedby"] && { "aria-describedby": control["aria-describedby"] }),
                    ...(marked && { "aria-invalid": true }),
                    ...(lifeless && { "aria-disabled": true }),
                  }),
                  // Disabled, nothing in it can be pressed or reached.
                  inert: lifeless,
                  "data-panel": "",
                  onKeyDown: panelKey,
                  className: classNames(styles.standalone, className, panel.className),
                })}
              >
                {content()}
              </Box>
            </div>
          );
        }}
      </Field>
    );

  return (
    <Field label={label} hideLabel={hideLabel} hint={hint} check={check} id={id}>
      {(control) => (
        <div
          ref={root}
          className={styles.anchor}
          // The focus leaving the picker (Tab) closes the panel; moving within it, or nowhere (a press on the panel's
          // own surface), doesn't.
          onBlur={(event) => {
            const to = event.relatedTarget as Node | null;
            if (open && to && !root.current!.contains(to)) setOpen(false);
          }}
        >
          {hiddenFields}
          <Box
            field
            variant="outlined"
            color={marked ? "error" : "index"}
            size="medium"
            // Its calendar or clock only shows what it opens, so it sits in the content, at the end.
            justify="space-between"
            {...defined(base)}
            // The error's color while it has errors, whatever color it has otherwise.
            {...((marked || invalid) && { color: "error" })}
            // Active while its panel is open; a state passed otherwise, else disabled when it is.
            state={open ? "active" : (base.state ?? (disabled ? "disabled" : undefined))}
            className={classNames(styles.field, className)}
          >
            <input
              {...controlAria(aria, {
                ...control,
                // The zone's words describe it too.
                ...(zoneWords &&
                  typable && {
                    "aria-describedby": [control["aria-describedby"], `${control.id}-time-zone`]
                      .filter(Boolean)
                      .join(" "),
                  }),
                ...(invalid && { "aria-invalid": true }),
              })}
              ref={field}
              type="text"
              // It opens a dialog (the date picker combobox of the ARIA practices).
              role="combobox"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={`${control.id}-panel`}
              autoComplete="off"
              placeholder={placeholder}
              value={typed ?? written}
              readOnly={!typable}
              disabled={disabled}
              onChange={(event) => typeInto(event.target.value)}
              onBlur={leave}
              // Being on the field is enough to open the panel, the focus staying there; not when the panel gives the
              // focus back (Escape, a day chosen): then its next press or typing does.
              onFocus={() => {
                if (!givingBack.current) showFromField();
              }}
              onClick={showFromField}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" && event.altKey) {
                  event.preventDefault();
                  show();
                } else if (event.key === "Enter") leave();
                // Open from typing, the panel closes with Escape from the field too.
                else if (event.key === "Escape" && open) {
                  event.preventDefault();
                  setOpen(false);
                }
              }}
              className={styles.input}
            />
            {zoneWords && typable && (
              <span id={`${control.id}-time-zone`} data-time-zone="" className={styles.zone}>
                {zoneWords}
              </span>
            )}
            {children}
            <Icon name={dateShown ? "calendar" : "clock"} className={styles.sign} />
          </Box>
          {presence.present && (
            <Box
              variant="outlined"
              color="index"
              size="medium"
              state="active"
              direction="top-to-bottom"
              align="stretch"
              gap={12}
              padding={12}
              opaqueTransparency
              ref={panelElement}
              {...ownProperties(panel, {
                // A background color passed tints it, unless it is filled: then its fill is its own color's.
                backgroundColor: floatingBackgroundColor({
                  variant: panel.variant ?? "outlined",
                  color: panel.color,
                  backgroundColor: panel.backgroundColor,
                }),
                role: "dialog",
                "data-panel": "",
                id: `${control.id}-panel`,
                popover: "manual",
                "aria-labelledby": `${control.id}-label`,
                ...(presence.leaving && { "data-leaving": "" }),
                onAnimationEnd: presence.onAnimationEnd,
                onKeyDown: panelKey,
                className: classNames(styles.panel, panel.className),
              })}
            >
              {content()}
            </Box>
          )}
        </div>
      )}
    </Field>
  );
}
