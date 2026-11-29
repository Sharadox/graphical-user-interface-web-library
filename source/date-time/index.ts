import type {
  DateTimeParts,
  DisplayStyle,
  FormatPartsOptions,
} from "@sharadox/graphical-user-interface-web-library/date-time/type";

const pad = (number: number, length = 2) => String(number).padStart(length, "0");
const whole = (number: number | undefined, from: number, to: number): number is number =>
  Number.isInteger(number) && number! >= from && number! <= to;

/** Milliseconds since 1970 of a wall time read in UTC (years before 100 too, which `Date.UTC` would make 19xx). */
const utc = (year: number, month: number, day: number, hour = 0, minute = 0, second = 0) => {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  return date.getTime();
};

/**
 * The number of days in a month (`month` from 1 to 12).
 *
 * @example
 * daysInMonth(2024, 2); // 29
 */
export function daysInMonth(year: number, month: number): number {
  return new Date(utc(year, month + 1, 0)).getUTCDate();
}

/**
 * Whether parts hold a whole, real date (a year, a month from 1 to 12 and a day that month has).
 *
 * @example
 * hasDate({ year: 2026, month: 2, day: 30 }); // false
 */
export function hasDate(parts: DateTimeParts): parts is DateTimeParts & { year: number; month: number; day: number } {
  return (
    Number.isInteger(parts.year) &&
    whole(parts.month, 1, 12) &&
    whole(parts.day, 1, daysInMonth(parts.year!, parts.month))
  );
}

/**
 * Whether parts hold a whole time: an hour from 0 to 23 and a minute (a second, when there is one, from 0 to 59).
 *
 * @example
 * hasTime({ hour: 14, minute: 30 }); // true
 */
export function hasTime(parts: DateTimeParts): parts is DateTimeParts & { hour: number; minute: number } {
  return (
    whole(parts.hour, 0, 23) && whole(parts.minute, 0, 59) && (parts.second === undefined || whole(parts.second, 0, 59))
  );
}

/**
 * The date as ISO `yyyy-mm-dd` (SQL's `date`), or `undefined` without a whole date.
 *
 * @example
 * toIsoDate({ year: 2026, month: 2, day: 10 }); // "2026-02-10"
 */
export function toIsoDate(parts: DateTimeParts): string | undefined {
  return hasDate(parts) ? `${pad(parts.year, 4)}-${pad(parts.month)}-${pad(parts.day)}` : undefined;
}

/**
 * The time as ISO `hh:mm:ss` on the 24-hour clock (SQL's `time`), or `undefined` without a whole time.
 *
 * @example
 * toIsoTime({ hour: 9, minute: 5 }); // "09:05:00"
 */
export function toIsoTime(parts: DateTimeParts): string | undefined {
  return hasTime(parts) ? `${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second ?? 0)}` : undefined;
}

/**
 * The date and time as ISO `yyyy-mm-ddThh:mm:ss`, without a zone (a date alone is its midnight), or `undefined`
 * without a whole date.
 *
 * @example
 * toIsoDateTime({ year: 2026, month: 2, day: 10, hour: 14, minute: 30 }); // "2026-02-10T14:30:00"
 */
export function toIsoDateTime(parts: DateTimeParts): string | undefined {
  const date = toIsoDate(parts);
  return date && `${date}T${toIsoTime(parts) ?? "00:00:00"}`;
}

/**
 * The date and time as SQL's `timestamp` (without time zone): `yyyy-mm-dd hh:mm:ss`.
 *
 * @example
 * toTimestamp({ year: 2026, month: 2, day: 10, hour: 14, minute: 30 }); // "2026-02-10 14:30:00"
 */
export function toTimestamp(parts: DateTimeParts): string | undefined {
  return toIsoDateTime(parts)?.replace("T", " ");
}

const formatters = new Map<string, Intl.DateTimeFormat>();
/** A formatter giving every number of an instant's wall time in a zone (one per zone, kept). */
const wallFormatter = (timeZone: string) => {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
};

/**
 * The parts of an instant on the wall clock of a zone (`UTC` by default), with that zone.
 *
 * @example
 * fromInstant(new Date("2026-07-15T11:00:00Z"), "Europe/Lisbon"); // { year: 2026, month: 7, day: 15, hour: 12, minute: 0, second: 0, utcTimeZone: "Europe/Lisbon" }
 */
export function fromInstant(instant: Date, timeZone = "UTC"): Required<DateTimeParts> {
  const values = Object.fromEntries(
    wallFormatter(timeZone)
      .formatToParts(instant)
      .map(({ type, value }) => [type, Number(value)]),
  );
  return {
    year: values.year!,
    month: values.month!,
    day: values.day!,
    hour: values.hour! % 24,
    minute: values.minute!,
    second: values.second!,
    utcTimeZone: timeZone,
  };
}

/**
 * A zone's offset from UTC at an instant, in minutes (east positive), daylight saving time included.
 *
 * @example
 * timeZoneOffset("Europe/Lisbon", new Date("2026-07-15T12:00:00Z")); // 60
 */
export function timeZoneOffset(timeZone: string, instant: Date): number {
  const wall = fromInstant(instant, timeZone);
  const at = Math.floor(instant.getTime() / 1000) * 1000;
  return Math.round((utc(wall.year, wall.month, wall.day, wall.hour, wall.minute, wall.second) - at) / 60_000);
}

/**
 * An offset in minutes written as `±hh:mm`.
 *
 * @example
 * formatOffset(-210); // "-03:30"
 */
export function formatOffset(minutes: number): string {
  const size = Math.abs(minutes);
  return `${minutes < 0 ? "-" : "+"}${pad(Math.floor(size / 60))}:${pad(size % 60)}`;
}

/**
 * A zone's offset from UTC at an instant (now by default), as `±hh:mm`.
 *
 * @example
 * utcOffset("Europe/Lisbon", new Date("2026-07-15T12:00:00Z")); // "+01:00"
 */
export function utcOffset(timeZone: string, instant: Date = new Date()): string {
  return formatOffset(timeZoneOffset(timeZone, instant));
}

/**
 * The instant parts name: their wall time in their zone (`fallbackTimeZone`, UTC by default, when they have none),
 * resolving the zone's offset at that date, so daylight saving time is right. A time skipped when clocks go forward
 * is read as the same time after the jump; one repeated when they go back, as the first. `undefined` without a whole
 * date; a date alone is its midnight.
 *
 * @example
 * toInstant({ year: 2026, month: 7, day: 15, hour: 12, minute: 0, utcTimeZone: "Europe/Lisbon" }); // 2026-07-15T11:00:00.000Z
 */
export function toInstant(parts: DateTimeParts, fallbackTimeZone = "UTC"): Date | undefined {
  if (!hasDate(parts)) return undefined;
  const zone = parts.utcTimeZone ?? fallbackTimeZone;
  const time = hasTime(parts) ? parts : { hour: 0, minute: 0, second: 0 };
  const wall = utc(parts.year, parts.month, parts.day, time.hour, time.minute, time.second ?? 0);
  const day = 86_400_000;
  // The offsets in force a day before and a day after: the same, or the two on each side of a change.
  const before = timeZoneOffset(zone, new Date(wall - day));
  const after = timeZoneOffset(zone, new Date(wall + day));
  const fitting = [before, after]
    .map((offset) => wall - offset * 60_000)
    .filter((instant) => wall - timeZoneOffset(zone, new Date(instant)) * 60_000 === instant);
  // Repeated: the first; skipped: read with the offset before the jump, so it lands after it.
  return new Date(fitting.length > 0 ? Math.min(...fitting) : wall - before * 60_000);
}

/**
 * The instant as ISO in UTC (`yyyy-mm-ddThh:mm:ss.sssZ`), the zone resolved as `toInstant` does.
 *
 * @example
 * toIsoInstant({ year: 2026, month: 7, day: 15, hour: 12, minute: 0, utcTimeZone: "Europe/Lisbon" }); // "2026-07-15T11:00:00.000Z"
 */
export function toIsoInstant(parts: DateTimeParts, fallbackTimeZone = "UTC"): string | undefined {
  return toInstant(parts, fallbackTimeZone)?.toISOString();
}

/**
 * The zone's offset at the parts' own date and time, as `±hh:mm`.
 *
 * @example
 * utcOffsetAt({ year: 2026, month: 7, day: 15, hour: 12, minute: 0, utcTimeZone: "Europe/Lisbon" }); // "+01:00"
 */
export function utcOffsetAt(parts: DateTimeParts, fallbackTimeZone = "UTC"): string | undefined {
  const instant = toInstant(parts, fallbackTimeZone);
  return instant && utcOffset(parts.utcTimeZone ?? fallbackTimeZone, instant);
}

/**
 * The date and time with their offset, as ISO (`yyyy-mm-ddThh:mm:ss±hh:mm`).
 *
 * @example
 * toOffsetDateTime({ year: 2026, month: 7, day: 15, hour: 12, minute: 0, utcTimeZone: "Europe/Lisbon" }); // "2026-07-15T12:00:00+01:00"
 */
export function toOffsetDateTime(parts: DateTimeParts, fallbackTimeZone = "UTC"): string | undefined {
  const offset = utcOffsetAt(parts, fallbackTimeZone);
  return offset && `${toIsoDateTime(parts)}${offset}`;
}

/**
 * The date and time as SQL's `timestamp with time zone`: `yyyy-mm-dd hh:mm:ss±hh:mm`.
 *
 * @example
 * toTimestampWithTimeZone({ year: 2026, month: 7, day: 15, hour: 12, minute: 0, utcTimeZone: "Europe/Lisbon" }); // "2026-07-15 12:00:00+01:00"
 */
export function toTimestampWithTimeZone(parts: DateTimeParts, fallbackTimeZone = "UTC"): string | undefined {
  return toOffsetDateTime(parts, fallbackTimeZone)?.replace("T", " ");
}

/**
 * The date and time with their offset and their zone (RFC 9557, as Temporal writes it):
 * `yyyy-mm-ddThh:mm:ss±hh:mm[Zone/Name]`.
 *
 * @example
 * toZonedDateTime({ year: 2026, month: 7, day: 15, hour: 12, minute: 0, utcTimeZone: "Europe/Lisbon" }); // "2026-07-15T12:00:00+01:00[Europe/Lisbon]"
 */
export function toZonedDateTime(parts: DateTimeParts, fallbackTimeZone = "UTC"): string | undefined {
  const offset = toOffsetDateTime(parts, fallbackTimeZone);
  return offset && `${offset}[${parts.utcTimeZone ?? fallbackTimeZone}]`;
}

/**
 * A `yyyy-mm-dd` date's parts, or `undefined` when it isn't one (a 13th month, a 30th of February).
 *
 * @example
 * parseIsoDate("2026-02-10"); // { year: 2026, month: 2, day: 10 }
 */
export function parseIsoDate(text: string | undefined): DateTimeParts | undefined {
  const match = /^(\d{4,})-(\d{2})-(\d{2})$/.exec(text ?? "");
  const parts = match && { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return parts && hasDate(parts) ? parts : undefined;
}

/**
 * A `hh:mm` or `hh:mm:ss` time's parts (a fraction of a second is dropped), or `undefined` when it isn't one.
 *
 * @example
 * parseIsoTime("09:05"); // { hour: 9, minute: 5 }
 */
export function parseIsoTime(text: string | undefined): DateTimeParts | undefined {
  const match = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(text ?? "");
  const parts = match && {
    hour: Number(match[1]),
    minute: Number(match[2]),
    ...(match[3] !== undefined && { second: Number(match[3]) }),
  };
  return parts && hasTime(parts) ? parts : undefined;
}

const knownZone = (timeZone: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return true;
  } catch {
    return false;
  }
};

/**
 * Parts read back from ISO: a date, a time, or both (`T` or a space between), with an offset (`Z`, `±hh:mm`) and a
 * zone in brackets (RFC 9557). With a zone, the wall time is kept in it; with an offset alone, it is an instant, read
 * in UTC. `undefined` when it isn't one of these.
 *
 * @example
 * parseIso("2026-07-15T12:00:00+01:00[Europe/Lisbon]"); // { year: 2026, month: 7, day: 15, hour: 12, minute: 0, second: 0, utcTimeZone: "Europe/Lisbon" }
 */
export function parseIso(text: string | undefined): DateTimeParts | undefined {
  const match =
    /^(\d{4,}-\d{2}-\d{2})?(?:(?:^|[T ])(\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?))?(Z|[+-]\d{2}:\d{2})?(?:\[([^\]]+)\])?$/.exec(
      text ?? "",
    );
  if (!match || (!match[1] && !match[2])) return undefined;
  const [, dateText, timeText, offset, zone] = match;
  const date = dateText ? parseIsoDate(dateText) : {};
  const time = timeText ? parseIsoTime(timeText) : {};
  if (!date || !time || (zone && !knownZone(zone)) || (offset && !dateText)) return undefined;
  const wall = { ...date, ...time };
  if (zone) return { ...wall, utcTimeZone: zone };
  if (!offset) return wall;
  const [sign, hours, minutes] = offset === "Z" ? ["+", "0", "0"] : [offset[0], offset.slice(1, 3), offset.slice(4)];
  const minutesEast = (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(minutes));
  return fromInstant(new Date(toInstant(wall)!.getTime() - minutesEast * 60_000));
}

const localFormatters = new Map<string, Intl.DateTimeFormat>();
/**
 * A formatter writing parts the way they are typed in a locale: its order and separators, the day and month in two
 * digits, the time on a clock; Latin digits and the Gregorian calendar whatever the locale's own (one per kind, kept).
 */
const localFormatter = (locale: string, date: boolean, time: boolean, hourCycle: 12 | 24, seconds: boolean) => {
  const key = [locale, date, time, hourCycle, seconds].join(" ");
  let formatter = localFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      timeZone: "UTC",
      numberingSystem: "latn",
      calendar: "gregory",
      ...(date && { year: "numeric", month: "2-digit", day: "2-digit" }),
      ...(time && {
        hour: hourCycle === 12 ? "numeric" : "2-digit",
        minute: "2-digit",
        ...(seconds && { second: "2-digit" }),
        hourCycle: hourCycle === 12 ? "h12" : "h23",
      }),
    });
    localFormatters.set(key, formatter);
  }
  return formatter;
};

/** Parts written as typed: only what they hold whole, the year in four digits; an empty string when nothing is. */
const formatLocal = (
  parts: DateTimeParts,
  locale: string,
  date: boolean,
  time: boolean,
  hourCycle: 12 | 24,
  seconds: boolean,
) => {
  const showDate = date && hasDate(parts);
  const showTime = time && hasTime(parts);
  if (!showDate && !showTime) return "";
  const day = showDate ? parts : { year: 2000, month: 1, day: 1 };
  const clock = showTime ? parts : { hour: 0, minute: 0, second: 0 };
  return localFormatter(locale, showDate, showTime, hourCycle, seconds)
    .formatToParts(utc(day.year, day.month, day.day, clock.hour, clock.minute, clock.second ?? 0))
    .map(({ type, value }) => (type === "year" ? pad(Number(value), 4) : value))
    .join("");
};

/**
 * A date written the way it is typed in a locale: its order and separators, the day and month in two digits and the
 * year in four (`27/11/2026` in `pt-PT`, `11/27/2026` in `en-US`), or an empty string without a whole date.
 *
 * @example
 * formatLocalDate({ year: 2026, month: 11, day: 27 }, "pt-PT"); // "27/11/2026"
 */
export function formatLocalDate(parts: DateTimeParts, locale = "en"): string {
  return formatLocal(parts, locale, true, false, 24, false);
}

/**
 * A time written the way it is typed in a locale, on the 24-hour clock (`14:30`) or the 12-hour one (`2:30 PM`, in
 * the locale's words), with `seconds` or without; an empty string without a whole time.
 *
 * @example
 * formatLocalTime({ hour: 14, minute: 30 }, "en-US", 12); // "2:30 PM"
 */
export function formatLocalTime(parts: DateTimeParts, locale = "en", hourCycle: 12 | 24 = 24, seconds = false): string {
  return formatLocal(parts, locale, false, true, hourCycle, seconds);
}

/**
 * A date and a time written the way they are typed in a locale (`27/11/2026, 14:30` in `pt-PT`), or the one of them
 * the parts hold whole, or an empty string.
 *
 * @example
 * formatLocalDateTime({ year: 2026, month: 11, day: 27, hour: 14, minute: 30 }, "en-US", 12); // "11/27/2026, 2:30 PM"
 */
export function formatLocalDateTime(
  parts: DateTimeParts,
  locale = "en",
  hourCycle: 12 | 24 = 24,
  seconds = false,
): string {
  return formatLocal(parts, locale, true, true, hourCycle, seconds);
}

/** Every decimal digit (Arabic-Indic, Devanagari…) as its Latin one: Unicode keeps each script's ten in a row. */
const latinDigits = (text: string) =>
  text.replace(/\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0)!;
    let zero = code;
    while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero -= 1;
    return String((code - zero) % 10);
  });

/** A word's letters alone, in lower case and without accents ("p. m." is "pm"). */
const letters = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\P{L}/gu, "");

/** English's words for the morning and the afternoon, understood in every locale (its own win). */
const ENGLISH_PERIODS: ReadonlyArray<[string, number]> = [
  ["am", 0],
  ["a", 0],
  ["pm", 1],
  ["p", 1],
];

interface LocaleWords {
  /** The order of the date's numbers. */
  order: string[];
  /** The words the locale writes between its numbers ("г." in Bulgarian, "klo" in Finnish, "h" in Canadian French). */
  literals: string[];
  /** Each word for a part of the day, by its letters: 0 for the morning, 1 for the afternoon. */
  periods: Map<string, number>;
}
const learned = new Map<string, LocaleWords>();
/** What a locale's typed dates and times are made of, learned from how it writes one (kept). */
const localeWords = (locale: string): LocaleWords => {
  let words = learned.get(locale);
  if (!words) {
    const sample = utc(2026, 11, 27, 18, 30, 5);
    const full = localFormatter(locale, true, true, 24, true).formatToParts(sample);
    const twelve = localFormatter(locale, true, true, 12, true).formatToParts(sample);
    const clock = localFormatter(locale, false, true, 12, false);
    words = {
      order: full.filter(({ type }) => ["year", "month", "day"].includes(type)).map(({ type }) => type),
      literals: [...full, ...twelve]
        .filter(({ type }) => type === "literal")
        .flatMap(({ value }) => value.match(/\p{L}+/gu) ?? []),
      // Every hour's word, for a locale with more than two (zh-TW's noon, evening…).
      periods: new Map([
        ...ENGLISH_PERIODS,
        ...Array.from({ length: 24 }, (_, hour) =>
          clock
            .formatToParts(utc(2000, 1, 1, hour))
            .filter(({ type }) => type === "dayPeriod")
            .map(({ value }): [string, number] => [letters(value), Math.floor(hour / 12)]),
        ).flat(),
      ]),
    };
    learned.set(locale, words);
  }
  return words;
};

/** The text with Latin digits and without the locale's own words between numbers. */
const plainText = (text: string, locale: string) =>
  localeWords(locale).literals.reduce(
    (plain, word) => plain.replace(new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, "giu"), " "),
    latinDigits(text),
  );

const SEPARATED_DATE = /^[^\p{L}\d]*(\d+)[^\p{L}\d]+(\d+)[^\p{L}\d]+(\d+)[^\p{L}\d]*$/u;

/**
 * A date typed in a locale: its three numbers in the locale's order, between any separators (`27/11/2026`,
 * `27-11-2026` or `27.11.2026` in `pt-PT`; `11/27/2026` in `en-US`), or ISO `yyyy-mm-dd` in any locale; the
 * locale's own digits too. The year has its four digits (so a year still being typed isn't read as an early one),
 * the day and month one or two. `undefined` when it isn't one, or the day doesn't exist.
 *
 * @example
 * parseLocalDate("27/11/2026", "pt-PT"); // { year: 2026, month: 11, day: 27 }
 */
export function parseLocalDate(text: string, locale = "en"): DateTimeParts | undefined {
  const plain = plainText(text, locale).trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(plain);
  const match = iso ?? SEPARATED_DATE.exec(plain);
  if (!match) return undefined;
  const fields = iso ? ["year", "month", "day"] : localeWords(locale).order;
  const typed = Object.fromEntries(fields.map((field, index) => [field, match[index + 1]!]));
  if (typed.year!.length !== 4 || typed.month!.length > 2 || typed.day!.length > 2) return undefined;
  const parts = { year: Number(typed.year), month: Number(typed.month), day: Number(typed.day) };
  return hasDate(parts) ? parts : undefined;
}

/**
 * A time typed in a locale: hours, minutes in two digits (so a minute still being typed isn't read as an early one)
 * and any seconds, between any separators or the locale's own words (`14:30`, `14.30`, `14 h 30`); on the 12-hour
 * clock with a word for the morning or the afternoon, the locale's (any it writes for a part of the day) or
 * English's (`AM`, `p.m.`, `p`), on the 24-hour clock without one. `undefined` when it isn't one.
 *
 * @example
 * parseLocalTime("2:30 PM", "en-US"); // { hour: 14, minute: 30 }
 */
export function parseLocalTime(text: string, locale = "en"): DateTimeParts | undefined {
  const plain = plainText(text, locale);
  const words = letters(plain);
  const period = words ? localeWords(locale).periods.get(words) : undefined;
  const match = /^\D*?(\d{1,2})\D+(\d{2})(?:\D+(\d{2}))?\D*$/.exec(plain);
  if (!match || (words && period === undefined)) return undefined;
  const hour = Number(match[1]);
  if (period !== undefined && (hour < 1 || hour > 12)) return undefined;
  const parts = {
    hour: period === undefined ? hour : (hour % 12) + 12 * period,
    minute: Number(match[2]),
    ...(match[3] !== undefined && { second: Number(match[3]) }),
  };
  return hasTime(parts) ? parts : undefined;
}

/**
 * A date typed in a locale (as `parseLocalDate` reads it), then any time (as `parseLocalTime` reads it), between any
 * separators or ISO's `T`: `27/11/2026, 14:30`, `11/27/2026 2:30 PM`, `2026-11-27T14:30`, or the date alone.
 * `undefined` when it isn't one.
 *
 * @example
 * parseLocalDateTime("27/11/2026, 14:30", "pt-PT"); // { year: 2026, month: 11, day: 27, hour: 14, minute: 30 }
 */
export function parseLocalDateTime(text: string, locale = "en"): DateTimeParts | undefined {
  const match = /^([^\p{L}\d]*\d+[^\p{L}\d]+\d+[^\p{L}\d]+\d+)(?:T(?=\d))?(.*)$/u.exec(plainText(text, locale));
  const date = match && parseLocalDate(match[1]!, locale);
  if (!date) return undefined;
  const rest = match[2]!;
  if (/^[^\p{L}\d]*$/u.test(rest)) return date;
  const time = parseLocalTime(rest, locale);
  return time && { ...date, ...time };
}

/**
 * The day `days` after a `yyyy-mm-dd` day (before, when negative).
 *
 * @example
 * addDays("2026-02-28", 1); // "2026-03-01"
 */
export function addDays(text: string, days: number): string {
  const { year, month, day } = parseIsoDate(text)!;
  const date = new Date(utc(year!, month!, day! + days));
  return toIsoDate({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() })!;
}

/**
 * The same day `months` after a `yyyy-mm-dd` day (the month's last day when it has fewer).
 *
 * @example
 * addMonths("2026-01-31", 1); // "2026-02-28"
 */
export function addMonths(text: string, months: number): string {
  const { year, month, day } = parseIsoDate(text)!;
  const first = new Date(utc(year!, month! + months, 1));
  const [nextYear, nextMonth] = [first.getUTCFullYear(), first.getUTCMonth() + 1];
  return toIsoDate({ year: nextYear, month: nextMonth, day: Math.min(day!, daysInMonth(nextYear, nextMonth)) })!;
}

/**
 * A month's calendar (`month` from 1 to 12): whole weeks (starting on `weekStart`, 1 for Monday or 0 for Sunday) as
 * `yyyy-mm-dd` days, with the days of the months before and after that fill them.
 *
 * @example
 * monthDays(2026, 2, 1)[0]; // ["2026-01-26", …, "2026-02-01"]
 */
export function monthDays(year: number, month: number, weekStart: 0 | 1): string[][] {
  const first = toIsoDate({ year, month, day: 1 })!;
  const lead = (new Date(utc(year, month, 1)).getUTCDay() - weekStart + 7) % 7;
  const weeks = Math.ceil((lead + daysInMonth(year, month)) / 7);
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => addDays(first, week * 7 + weekday - lead)),
  );
}

const DATE_FIELDS: Record<DisplayStyle, Intl.DateTimeFormatOptions> = {
  full: { weekday: "long", year: "numeric", month: "long", day: "numeric" },
  long: { year: "numeric", month: "long", day: "numeric" },
  medium: { year: "numeric", month: "short", day: "numeric" },
  short: { year: "2-digit", month: "numeric", day: "numeric" },
};

/**
 * Parts written for people, in any locale and every style: the date in Intl's `dateStyle`s (`full`, `long` the
 * default, `medium`, `short`), the time in its `timeStyle`s or as hours and minutes with or without seconds and the
 * zone's name or offset (`timeZoneName`: `short`, `long`, `shortOffset`, `longOffset`, `shortGeneric`,
 * `longGeneric`), on the 24-hour clock (the default) or the 12-hour one. Only what the parts hold whole is written,
 * on the wall clock of their zone (a time alone on the `reference` day, for the zone's name then); an empty string
 * when there is nothing.
 *
 * @example
 * formatParts({ year: 2026, month: 2, day: 10, hour: 14, minute: 5 }, { locale: "en" }); // "February 10, 2026 at 14:05"
 * formatParts({ hour: 14, minute: 5 }, { hourCycle: 12 }); // "2:05 PM"
 */
export function formatParts(parts: DateTimeParts, options: FormatPartsOptions = {}): string {
  const {
    locale = "en",
    dateStyle = "long",
    timeStyle,
    hourCycle = 24,
    seconds = false,
    timeZoneName,
    reference = new Date(),
  } = options;
  const showDate = options.date !== false && hasDate(parts);
  const showTime = options.time !== false && hasTime(parts);
  if (!showDate && !showTime) return "";
  const timeZone = parts.utcTimeZone ?? "UTC";
  // A time without a date (or with its date hidden, its own date still counts) is read on the reference day.
  const day = hasDate(parts) ? parts : fromInstant(reference, timeZone);
  // A date alone is read at noon, which every zone has.
  const time = showTime ? parts : { hour: 12, minute: 0, second: 0 };
  const instant = toInstant({ ...time, year: day.year, month: day.month, day: day.day, utcTimeZone: timeZone })!;
  const cycle = hourCycle === 12 ? "h12" : "h23";
  const named = parts.utcTimeZone !== undefined;
  const format: Intl.DateTimeFormatOptions =
    showTime && timeStyle
      ? {
          ...(showDate && { dateStyle }),
          // Without a zone there is none to name.
          timeStyle: !named && (timeStyle === "full" || timeStyle === "long") ? "medium" : timeStyle,
          hourCycle: cycle,
        }
      : {
          ...(showDate && DATE_FIELDS[dateStyle]),
          ...(showTime && {
            hour: hourCycle === 12 ? "numeric" : "2-digit",
            minute: "2-digit",
            ...(seconds && { second: "2-digit" }),
            hourCycle: cycle,
            ...(named && timeZoneName && { timeZoneName }),
          }),
        };
  return new Intl.DateTimeFormat(locale, { ...format, timeZone }).format(instant);
}

/** Common zones, for a browser that can't list the ones it knows. */
export const FALLBACK_TIME_ZONES: readonly string[] = [
  "Pacific/Honolulu",
  "America/Anchorage",
  "America/Los_Angeles",
  "America/Denver",
  "America/Phoenix",
  "America/Chicago",
  "America/Mexico_City",
  "America/New_York",
  "America/Toronto",
  "America/Bogota",
  "America/Caracas",
  "America/Halifax",
  "America/Santiago",
  "America/St_Johns",
  "America/Sao_Paulo",
  "America/Argentina/Buenos_Aires",
  "Atlantic/Azores",
  "Atlantic/Cape_Verde",
  "Atlantic/Madeira",
  "Europe/Lisbon",
  "Europe/London",
  "Europe/Dublin",
  "Europe/Madrid",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Rome",
  "Europe/Amsterdam",
  "Europe/Brussels",
  "Europe/Zurich",
  "Europe/Warsaw",
  "Europe/Athens",
  "Europe/Helsinki",
  "Europe/Istanbul",
  "Europe/Kyiv",
  "Europe/Moscow",
  "Africa/Casablanca",
  "Africa/Lagos",
  "Africa/Luanda",
  "Africa/Maputo",
  "Africa/Cairo",
  "Africa/Johannesburg",
  "Africa/Nairobi",
  "Asia/Dubai",
  "Asia/Karachi",
  "Asia/Kolkata",
  "Asia/Kathmandu",
  "Asia/Dhaka",
  "Asia/Bangkok",
  "Asia/Jakarta",
  "Asia/Singapore",
  "Asia/Shanghai",
  "Asia/Hong_Kong",
  "Asia/Macau",
  "Asia/Dili",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Australia/Perth",
  "Australia/Adelaide",
  "Australia/Sydney",
  "Pacific/Auckland",
  "UTC",
];

/**
 * Every IANA zone the browser knows (`Intl.supportedValuesOf("timeZone")`, with `UTC`), or `FALLBACK_TIME_ZONES` in
 * one that can't list them.
 *
 * @example
 * timeZones().includes("Europe/Lisbon"); // true
 */
export function timeZones(): string[] {
  const supported = (Intl as { supportedValuesOf?: (key: "timeZone") => string[] }).supportedValuesOf;
  if (typeof supported !== "function") return [...FALLBACK_TIME_ZONES];
  const zones = supported.call(Intl, "timeZone");
  return zones.includes("UTC") ? zones : [...zones, "UTC"];
}

/**
 * The device's IANA zone, or `UTC` when it can't tell.
 *
 * @example
 * deviceTimeZone(); // "Europe/Lisbon"
 */
export function deviceTimeZone(): string {
  const { timeZone } = new Intl.DateTimeFormat().resolvedOptions();
  return timeZone && timeZone !== "Etc/Unknown" ? timeZone : "UTC";
}

/**
 * A zone's place, from its IANA id: its city, then any region between (spaces for underscores).
 *
 * @example
 * timeZonePlace("America/Argentina/Buenos_Aires"); // "Buenos Aires, Argentina"
 */
export function timeZonePlace(timeZone: string): string {
  const [, ...places] = timeZone.split("/");
  if (places.length === 0) return timeZone;
  return places
    .reverse()
    .map((place) => place.replaceAll("_", " "))
    .join(", ");
}

/**
 * A zone's words for finding it: its place, its id and its offset at an instant (now by default).
 *
 * @example
 * timeZoneLabel("Europe/Lisbon"); // "Lisbon — Europe/Lisbon (UTC+00:00)"
 */
export function timeZoneLabel(timeZone: string, instant: Date = new Date()): string {
  const place = timeZonePlace(timeZone);
  const offset = `(UTC${utcOffset(timeZone, instant)})`;
  return place === timeZone ? `${timeZone} ${offset}` : `${place} — ${timeZone} ${offset}`;
}
