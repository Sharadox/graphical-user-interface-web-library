import { afterEach, expect, test, vi } from "vitest";
import {
  addDays,
  addMonths,
  daysInMonth,
  deviceTimeZone,
  FALLBACK_TIME_ZONES,
  formatLocalDate,
  formatLocalDateTime,
  formatLocalTime,
  formatOffset,
  formatParts,
  fromInstant,
  hasDate,
  hasTime,
  monthDays,
  parseIso,
  parseIsoDate,
  parseIsoTime,
  parseLocalDate,
  parseLocalDateTime,
  parseLocalTime,
  timeZoneLabel,
  timeZoneOffset,
  timeZonePlace,
  timeZones,
  toInstant,
  toIsoDate,
  toIsoDateTime,
  toIsoInstant,
  toIsoTime,
  toOffsetDateTime,
  toTimestamp,
  toTimestampWithTimeZone,
  toZonedDateTime,
  utcOffset,
  utcOffsetAt,
} from "@sharadox/graphical-user-interface-web-library/date-time";

afterEach(() => vi.restoreAllMocks());

const WINTER = { year: 2026, month: 1, day: 15, hour: 12, minute: 0, second: 0 };
const SUMMER = { year: 2026, month: 7, day: 15, hour: 12, minute: 0, second: 0 };

test("whether parts hold a whole date or a whole time", () => {
  expect(hasDate({ year: 2026, month: 2, day: 10 })).toBe(true);
  expect(hasDate({ year: 2026, month: 2 })).toBe(false);
  expect(hasDate({ year: 2026, month: 2, day: 30 })).toBe(false); // no 30th of February
  expect(hasDate({ year: 2026, month: 13, day: 1 })).toBe(false);
  expect(hasTime({ hour: 14, minute: 30 })).toBe(true);
  expect(hasTime({ hour: 14 })).toBe(false);
  expect(hasTime({ hour: 24, minute: 0 })).toBe(false);
  expect(hasTime({ hour: 1, minute: 60 })).toBe(false);
  expect(hasTime({ hour: 1, minute: 0, second: 60 })).toBe(false);
  expect(hasTime({ hour: 1.5, minute: 0 })).toBe(false);
  expect(daysInMonth(2024, 2)).toBe(29);
  expect(daysInMonth(2026, 2)).toBe(28);
});

test("a date and a time, as ISO strings", () => {
  expect(toIsoDate({ year: 2026, month: 2, day: 10 })).toBe("2026-02-10");
  expect(toIsoDate({ year: 33, month: 2, day: 10 })).toBe("0033-02-10");
  expect(toIsoDate({ hour: 1, minute: 2 })).toBeUndefined();
  expect(toIsoTime({ hour: 9, minute: 5 })).toBe("09:05:00");
  expect(toIsoTime({ hour: 9, minute: 5, second: 7 })).toBe("09:05:07");
  expect(toIsoTime({ year: 2026 })).toBeUndefined();
});

test("a date and time without a zone: ISO and the timestamp SQL takes", () => {
  expect(toIsoDateTime({ ...WINTER, minute: 30 })).toBe("2026-01-15T12:30:00");
  // A date alone is its midnight.
  expect(toIsoDateTime({ year: 2026, month: 1, day: 15 })).toBe("2026-01-15T00:00:00");
  expect(toIsoDateTime({ hour: 1, minute: 0 })).toBeUndefined();
  expect(toTimestamp(WINTER)).toBe("2026-01-15 12:00:00");
  expect(toTimestamp({})).toBeUndefined();
});

test("a zone's offset at an instant, daylight saving time included", () => {
  expect(timeZoneOffset("Europe/Lisbon", new Date("2026-01-15T12:00:00Z"))).toBe(0);
  expect(timeZoneOffset("Europe/Lisbon", new Date("2026-07-15T12:00:00Z"))).toBe(60);
  expect(timeZoneOffset("Asia/Kolkata", new Date("2026-07-15T12:00:00Z"))).toBe(330);
  expect(timeZoneOffset("America/St_Johns", new Date("2026-01-15T12:00:00Z"))).toBe(-210);
  expect(formatOffset(0)).toBe("+00:00");
  expect(formatOffset(330)).toBe("+05:30");
  expect(formatOffset(-210)).toBe("-03:30");
  expect(utcOffset("Europe/Lisbon", new Date("2026-07-15T12:00:00Z"))).toBe("+01:00");
  vi.useFakeTimers({ now: new Date("2026-01-15T12:00:00Z") });
  expect(utcOffset("Europe/Lisbon")).toBe("+00:00");
  vi.useRealTimers();
});

test("an instant from parts: the wall time in its zone, DST-correct", () => {
  expect(toInstant({ ...WINTER, utcTimeZone: "Europe/Lisbon" })!.toISOString()).toBe("2026-01-15T12:00:00.000Z");
  expect(toInstant({ ...SUMMER, utcTimeZone: "Europe/Lisbon" })!.toISOString()).toBe("2026-07-15T11:00:00.000Z");
  expect(toInstant({ ...SUMMER, utcTimeZone: "America/New_York" })!.toISOString()).toBe("2026-07-15T16:00:00.000Z");
  // A zone-less value is read in UTC, unless another zone is given.
  expect(toIsoInstant(SUMMER)).toBe("2026-07-15T12:00:00.000Z");
  expect(toIsoInstant(SUMMER, "Asia/Tokyo")).toBe("2026-07-15T03:00:00.000Z");
  // In the hour skipped when clocks go forward (Lisbon, 29 March 2026 01:00 → 02:00), the time after the jump.
  expect(
    toIsoInstant({ year: 2026, month: 3, day: 29, hour: 1, minute: 30, second: 0, utcTimeZone: "Europe/Lisbon" }),
  ).toBe("2026-03-29T01:30:00.000Z");
  // In the hour repeated when clocks go back (25 October 2026 02:00 → 01:00), the first one.
  expect(
    toIsoInstant({ year: 2026, month: 10, day: 25, hour: 1, minute: 30, second: 0, utcTimeZone: "Europe/Lisbon" }),
  ).toBe("2026-10-25T00:30:00.000Z");
  // Years before 100 are years, not 19xx.
  expect(toIsoInstant({ year: 50, month: 1, day: 1 })).toBe("0050-01-01T00:00:00.000Z");
  expect(toInstant({ hour: 1, minute: 0 })).toBeUndefined();
  expect(toIsoInstant({})).toBeUndefined();
});

test("a timestamp with its offset, and with its zone", () => {
  const lisbon = { ...SUMMER, utcTimeZone: "Europe/Lisbon" };
  expect(utcOffsetAt(lisbon)).toBe("+01:00");
  expect(utcOffsetAt(SUMMER)).toBe("+00:00");
  expect(utcOffsetAt({ hour: 1 })).toBeUndefined();
  expect(toTimestampWithTimeZone(lisbon)).toBe("2026-07-15 12:00:00+01:00");
  expect(toTimestampWithTimeZone({})).toBeUndefined();
  expect(toOffsetDateTime(lisbon)).toBe("2026-07-15T12:00:00+01:00");
  expect(toOffsetDateTime({})).toBeUndefined();
  expect(toZonedDateTime(lisbon)).toBe("2026-07-15T12:00:00+01:00[Europe/Lisbon]");
  expect(toZonedDateTime(SUMMER, "Asia/Tokyo")).toBe("2026-07-15T12:00:00+09:00[Asia/Tokyo]");
  expect(toZonedDateTime({})).toBeUndefined();
});

test("parts from an instant, in a zone", () => {
  expect(fromInstant(new Date("2026-07-15T11:00:00Z"), "Europe/Lisbon")).toEqual({
    ...SUMMER,
    utcTimeZone: "Europe/Lisbon",
  });
  expect(fromInstant(new Date("0050-01-01T00:00:00Z"))).toEqual({
    year: 50,
    month: 1,
    day: 1,
    hour: 0,
    minute: 0,
    second: 0,
    utcTimeZone: "UTC",
  });
});

test("parts read back from ISO strings", () => {
  expect(parseIsoDate("2026-02-10")).toEqual({ year: 2026, month: 2, day: 10 });
  expect(parseIsoDate("2026-02-30")).toBeUndefined();
  expect(parseIsoDate(undefined)).toBeUndefined();
  expect(parseIsoTime("09:05")).toEqual({ hour: 9, minute: 5 });
  expect(parseIsoTime("09:05:07.250")).toEqual({ hour: 9, minute: 5, second: 7 });
  expect(parseIsoTime("25:00")).toBeUndefined();
  expect(parseIsoTime(undefined)).toBeUndefined();
  expect(parseIso("2026-02-10")).toEqual({ year: 2026, month: 2, day: 10 });
  expect(parseIso("14:30")).toEqual({ hour: 14, minute: 30 });
  expect(parseIso("2026-02-10T14:30")).toEqual({ year: 2026, month: 2, day: 10, hour: 14, minute: 30 });
  expect(parseIso("2026-02-10 14:30:15")).toEqual({
    year: 2026,
    month: 2,
    day: 10,
    hour: 14,
    minute: 30,
    second: 15,
  });
  expect(parseIso("2026-07-15T12:00:00+01:00[Europe/Lisbon]")).toEqual({ ...SUMMER, utcTimeZone: "Europe/Lisbon" });
  // A bare offset is an instant: read in UTC.
  expect(parseIso("2026-07-15T13:00:00+01:00")).toEqual({ ...SUMMER, utcTimeZone: "UTC" });
  expect(parseIso("2026-07-15T12:00:00.000Z")).toEqual({ ...SUMMER, utcTimeZone: "UTC" });
  expect(parseIso("2026-07-15T09:00:00-03:00")).toEqual({ ...SUMMER, utcTimeZone: "UTC" });
  // A zone alone keeps the wall time.
  expect(parseIso("2026-07-15T12:00:00[Asia/Tokyo]")).toEqual({ ...SUMMER, utcTimeZone: "Asia/Tokyo" });
  expect(parseIso("2026-02-30T10:00")).toBeUndefined();
  expect(parseIso("2026-02-10T25:00")).toBeUndefined();
  expect(parseIso("2026-02-10T10:00[Nowhere/Land]")).toBeUndefined();
  // An offset needs a date to be an instant.
  expect(parseIso("14:30Z")).toBeUndefined();
  expect(parseIso("nonsense")).toBeUndefined();
  expect(parseIso("")).toBeUndefined();
  expect(parseIso(undefined)).toBeUndefined();
});

test("days moved by days and months, and a month's weeks", () => {
  expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
  expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
  expect(addMonths("2026-03-15", -12)).toBe("2025-03-15");
  const weeks = monthDays(2026, 2, 1); // February 2026, weeks from Monday
  expect(weeks[0]![0]).toBe("2026-01-26");
  expect(weeks[0]![6]).toBe("2026-02-01");
  expect(weeks.at(-1)![6]).toBe("2026-03-01");
  expect(monthDays(2026, 2, 0)[0]![0]).toBe("2026-02-01"); // from Sunday
});

test("display strings in every style, any locale", () => {
  const parts = { year: 2026, month: 2, day: 10, hour: 14, minute: 5, second: 9 };
  expect(formatParts(parts, { locale: "en", time: false })).toBe("February 10, 2026");
  expect(formatParts(parts, { locale: "en", dateStyle: "full", time: false })).toBe("Tuesday, February 10, 2026");
  expect(formatParts(parts, { locale: "en", dateStyle: "medium", time: false })).toBe("Feb 10, 2026");
  expect(formatParts(parts, { locale: "en", dateStyle: "short", time: false })).toBe("2/10/26");
  expect(formatParts(parts, { locale: "pt-PT", time: false })).toBe("10 de fevereiro de 2026");
  expect(formatParts(parts, { locale: "en", date: false })).toBe("14:05");
  expect(formatParts(parts, { locale: "en", date: false, hourCycle: 12 })).toMatch(/^2:05\sPM$/);
  expect(formatParts(parts, { locale: "en", date: false, hourCycle: 24, seconds: true })).toBe("14:05:09");
  expect(formatParts(parts, { locale: "en", dateStyle: "short" })).toBe("2/10/26, 14:05");
  // Intl's own time styles.
  expect(formatParts(parts, { locale: "en", date: false, timeStyle: "medium", hourCycle: 24 })).toBe("14:05:09");
  expect(formatParts(parts, { locale: "en", dateStyle: "long", timeStyle: "short", hourCycle: 12 })).toMatch(
    /^February 10, 2026 at 2:05\sPM$/,
  );
  // 24-hour unless told otherwise, like the value.
  expect(formatParts(parts, { locale: "en", timeStyle: "short" })).toBe("February 10, 2026 at 14:05");
  // With a zone: its name or offset; without one there is none to name.
  const lisbon = { ...parts, month: 7, utcTimeZone: "Europe/Lisbon" };
  expect(formatParts(lisbon, { locale: "en", date: false, timeZoneName: "shortOffset" })).toBe("14:05 GMT+1");
  expect(formatParts(lisbon, { locale: "en", date: false, timeStyle: "full", hourCycle: 24 })).toBe(
    "14:05:09 Western European Summer Time",
  );
  expect(formatParts(parts, { locale: "en", date: false, timeZoneName: "short" })).toBe("14:05");
  expect(formatParts(parts, { locale: "en", date: false, timeStyle: "full", hourCycle: 24 })).toBe("14:05:09");
  // A time alone is read on the reference day (today by default), so its zone's name is the one in force then.
  const reference = new Date("2026-01-15T12:00:00Z");
  expect(
    formatParts(
      { hour: 9, minute: 0, utcTimeZone: "Europe/Lisbon" },
      { locale: "en", timeZoneName: "shortOffset", reference },
    ),
  ).toMatch(/^09:00 GMT(\+0)?$/);
  vi.useFakeTimers({ now: new Date("2026-07-15T12:00:00Z") });
  expect(
    formatParts({ hour: 9, minute: 0, utcTimeZone: "Europe/Lisbon" }, { locale: "en", timeZoneName: "shortOffset" }),
  ).toBe("09:00 GMT+1");
  vi.useRealTimers();
  // Nothing whole to show: nothing.
  expect(formatParts({ year: 2026 })).toBe("");
  expect(formatParts(parts, { date: false, time: false })).toBe("");
});

test("the time zones the browser knows, or a list of the common ones", () => {
  const known = timeZones();
  expect(known).toContain("Europe/Lisbon");
  expect(known).toContain("UTC");
  vi.spyOn(Intl, "supportedValuesOf").mockReturnValue(["Europe/Lisbon"]);
  expect(timeZones()).toEqual(["Europe/Lisbon", "UTC"]);
  vi.spyOn(Intl, "supportedValuesOf").mockReturnValue(["UTC", "Europe/Lisbon"]);
  expect(timeZones()).toEqual(["UTC", "Europe/Lisbon"]);
  vi.restoreAllMocks();
  const original = Intl.supportedValuesOf;
  // An older browser without the list.
  (Intl as { supportedValuesOf?: unknown }).supportedValuesOf = undefined;
  expect(timeZones()).toEqual(FALLBACK_TIME_ZONES);
  Intl.supportedValuesOf = original;
  expect(FALLBACK_TIME_ZONES).toContain("UTC");
  expect(FALLBACK_TIME_ZONES).toContain("Europe/Lisbon");
});

test("the device's zone, UTC when it can't tell", () => {
  expect(typeof deviceTimeZone()).toBe("string");
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    timeZone: "Etc/Unknown",
  } as Intl.ResolvedDateTimeFormatOptions);
  expect(deviceTimeZone()).toBe("UTC");
  vi.restoreAllMocks();
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    timeZone: "Europe/Lisbon",
  } as Intl.ResolvedDateTimeFormatOptions);
  expect(deviceTimeZone()).toBe("Europe/Lisbon");
});

test("a zone's place names, for finding it", () => {
  expect(timeZonePlace("Europe/Lisbon")).toBe("Lisbon");
  expect(timeZonePlace("America/Argentina/Buenos_Aires")).toBe("Buenos Aires, Argentina");
  expect(timeZonePlace("UTC")).toBe("UTC");
  const winter = new Date("2026-01-15T12:00:00Z");
  expect(timeZoneLabel("Europe/Lisbon", winter)).toBe("Lisbon — Europe/Lisbon (UTC+00:00)");
  expect(timeZoneLabel("America/Argentina/Buenos_Aires", winter)).toBe(
    "Buenos Aires, Argentina — America/Argentina/Buenos_Aires (UTC-03:00)",
  );
  expect(timeZoneLabel("UTC", winter)).toBe("UTC (UTC+00:00)");
  vi.useFakeTimers({ now: new Date("2026-07-15T12:00:00Z") });
  expect(timeZoneLabel("Europe/Lisbon")).toBe("Lisbon — Europe/Lisbon (UTC+01:00)");
  vi.useRealTimers();
});

const NOVEMBER_27 = { year: 2026, month: 11, day: 27 };
const HALF_PAST_TWO = { hour: 14, minute: 30 };

test("a date written as typed, in the locale's order and separators, the year in four digits", () => {
  expect(formatLocalDate(NOVEMBER_27, "pt-PT")).toBe("27/11/2026");
  expect(formatLocalDate(NOVEMBER_27, "en-US")).toBe("11/27/2026");
  expect(formatLocalDate(NOVEMBER_27, "de")).toBe("27.11.2026");
  expect(formatLocalDate(NOVEMBER_27)).toBe("11/27/2026");
  // Latin digits and the Gregorian calendar whatever the locale's own.
  expect(formatLocalDate(NOVEMBER_27, "ar-EG")).toMatch(/^27\D+11\D+2026$/);
  expect(formatLocalDate(NOVEMBER_27, "th")).toBe("27/11/2026");
  expect(formatLocalDate({ year: 33, month: 1, day: 5 }, "pt-PT")).toBe("05/01/0033");
  expect(formatLocalDate({ year: 2026, month: 2, day: 30 }, "pt-PT")).toBe("");
});

test("a time written as typed, on the 24-hour clock or the 12-hour one, with or without seconds", () => {
  expect(formatLocalTime(HALF_PAST_TWO, "pt-PT")).toBe("14:30");
  expect(formatLocalTime({ hour: 9, minute: 5 }, "en-US")).toBe("09:05");
  expect(formatLocalTime({ hour: 9, minute: 5 })).toBe("09:05");
  expect(formatLocalTime(HALF_PAST_TWO, "en-US", 12)).toBe("2:30 PM");
  expect(formatLocalTime({ hour: 0, minute: 5 }, "en-US", 12)).toBe("12:05 AM");
  expect(formatLocalTime({ ...HALF_PAST_TWO, second: 7 }, "en-US", 24, true)).toBe("14:30:07");
  expect(formatLocalTime(HALF_PAST_TWO, "en-US", 24, true)).toBe("14:30:00");
  expect(formatLocalTime({ hour: 25, minute: 0 }, "en-US")).toBe("");
});

test("a date and time written as typed: both, either, or nothing", () => {
  expect(formatLocalDateTime({ ...NOVEMBER_27, ...HALF_PAST_TWO }, "pt-PT")).toBe("27/11/2026, 14:30");
  expect(formatLocalDateTime({ ...NOVEMBER_27, ...HALF_PAST_TWO }, "en-US", 12, true)).toBe("11/27/2026, 2:30:00 PM");
  expect(formatLocalDateTime({ ...NOVEMBER_27, ...HALF_PAST_TWO })).toBe("11/27/2026, 14:30");
  expect(formatLocalDateTime(NOVEMBER_27, "pt-PT")).toBe("27/11/2026");
  expect(formatLocalDateTime(HALF_PAST_TWO, "pt-PT")).toBe("14:30");
  expect(formatLocalDateTime({}, "pt-PT")).toBe("");
});

test("a typed date read in the locale's order, ISO too; anything else, or a day that doesn't exist, isn't one", () => {
  expect(parseLocalDate("27/11/2026", "pt-PT")).toEqual(NOVEMBER_27);
  expect(parseLocalDate(" 27-11-2026 ", "pt-PT")).toEqual(NOVEMBER_27);
  expect(parseLocalDate("1/5/2026", "pt-PT")).toEqual({ year: 2026, month: 5, day: 1 });
  expect(parseLocalDate("11/27/2026", "en-US")).toEqual(NOVEMBER_27);
  expect(parseLocalDate("11/27/2026")).toEqual(NOVEMBER_27);
  expect(parseLocalDate("2026-11-27", "pt-PT")).toEqual(NOVEMBER_27);
  expect(parseLocalDate("2026-11-27", "en-US")).toEqual(NOVEMBER_27);
  expect(parseLocalDate("2026. 11. 27.", "ko")).toEqual(NOVEMBER_27);
  expect(parseLocalDate("27.11.2026 г.", "bg")).toEqual(NOVEMBER_27);
  // The locale's own digits are read too.
  expect(parseLocalDate("٢٧/١١/٢٠٢٦", "ar-EG")).toEqual(NOVEMBER_27);
  expect(parseLocalDate(formatLocalDate(NOVEMBER_27, "ar-EG"), "ar-EG")).toEqual(NOVEMBER_27);
  expect(parseLocalDate("11/27/2026", "pt-PT")).toBeUndefined();
  expect(parseLocalDate("30/02/2026", "pt-PT")).toBeUndefined();
  // The year has its four digits, so a year being typed isn't taken for an early one.
  expect(parseLocalDate("27/11/202", "pt-PT")).toBeUndefined();
  expect(parseLocalDate("27/11", "pt-PT")).toBeUndefined();
  expect(parseLocalDate("27 nov 2026", "pt-PT")).toBeUndefined();
  expect(parseLocalDate("", "pt-PT")).toBeUndefined();
  expect(parseLocalDate("2026-13-01", "pt-PT")).toBeUndefined();
});

test("a typed time read on either clock, the locale's words for the morning and afternoon or English's", () => {
  expect(parseLocalTime("14:30", "pt-PT")).toEqual(HALF_PAST_TWO);
  expect(parseLocalTime("9:05")).toEqual({ hour: 9, minute: 5 });
  expect(parseLocalTime("14:30:07", "pt-PT")).toEqual({ ...HALF_PAST_TWO, second: 7 });
  expect(parseLocalTime("2:30 PM", "en-US")).toEqual(HALF_PAST_TWO);
  expect(parseLocalTime("2:30 p.m.", "en-US")).toEqual(HALF_PAST_TWO);
  expect(parseLocalTime("2:30pm", "pt-PT")).toEqual(HALF_PAST_TWO);
  expect(parseLocalTime("12:05 am", "en-US")).toEqual({ hour: 0, minute: 5 });
  expect(parseLocalTime("12:05 PM", "en-US")).toEqual({ hour: 12, minute: 5 });
  expect(parseLocalTime("2:30 P", "en-US")).toEqual(HALF_PAST_TWO);
  expect(parseLocalTime(formatLocalTime(HALF_PAST_TWO, "pt-PT", 12), "pt-PT")).toEqual(HALF_PAST_TWO);
  expect(parseLocalTime(formatLocalTime(HALF_PAST_TWO, "ko", 12), "ko")).toEqual(HALF_PAST_TWO);
  // Every word a locale has for a part of the day (zh-TW's evening, noon…), and its own words between the numbers.
  for (const hour of [0, 6, 12, 18, 23])
    expect(parseLocalTime(formatLocalTime({ hour, minute: 0 }, "zh-TW", 12), "zh-TW")).toEqual({ hour, minute: 0 });
  expect(parseLocalTime("14 h 30", "fr-CA")).toEqual(HALF_PAST_TWO);
  expect(parseLocalTime("14.30", "fi")).toEqual(HALF_PAST_TWO);
  expect(parseLocalTime("13:30 PM", "en-US")).toBeUndefined();
  expect(parseLocalTime("0:30 AM", "en-US")).toBeUndefined();
  expect(parseLocalTime("24:00", "en-US")).toBeUndefined();
  expect(parseLocalTime("14:60", "en-US")).toBeUndefined();
  // The minutes have their two digits, so a minute being typed isn't taken for an early one.
  expect(parseLocalTime("14:3", "en-US")).toBeUndefined();
  expect(parseLocalTime("14", "en-US")).toBeUndefined();
  expect(parseLocalTime("2:30 tomorrow", "en-US")).toBeUndefined();
  expect(parseLocalTime("", "en-US")).toBeUndefined();
});

test("a typed date and time: the date, then any time; ISO's T too", () => {
  expect(parseLocalDateTime("27/11/2026, 14:30", "pt-PT")).toEqual({ ...NOVEMBER_27, ...HALF_PAST_TWO });
  expect(parseLocalDateTime("27/11/2026 14:30:07", "pt-PT")).toEqual({ ...NOVEMBER_27, ...HALF_PAST_TWO, second: 7 });
  expect(parseLocalDateTime("11/27/2026, 2:30 PM", "en-US")).toEqual({ ...NOVEMBER_27, ...HALF_PAST_TWO });
  expect(parseLocalDateTime("2026-11-27T14:30", "pt-PT")).toEqual({ ...NOVEMBER_27, ...HALF_PAST_TWO });
  expect(parseLocalDateTime("2026-11-27 14:30", "en-US")).toEqual({ ...NOVEMBER_27, ...HALF_PAST_TWO });
  expect(parseLocalDateTime("27.11.2026 г., 14:30 ч.", "bg")).toEqual({ ...NOVEMBER_27, ...HALF_PAST_TWO });
  expect(parseLocalDateTime("27.11.2026 klo 14.30", "fi")).toEqual({ ...NOVEMBER_27, ...HALF_PAST_TWO });
  expect(parseLocalDateTime("2026. 11. 27. 오후 2:30", "ko")).toEqual({ ...NOVEMBER_27, ...HALF_PAST_TWO });
  // A date alone is one too.
  expect(parseLocalDateTime("27/11/2026", "pt-PT")).toEqual(NOVEMBER_27);
  expect(parseLocalDateTime("27/11/2026, ", "pt-PT")).toEqual(NOVEMBER_27);
  expect(parseLocalDateTime("11/27/2026")).toEqual(NOVEMBER_27);
  expect(parseLocalDateTime("27/11/2026, 14:3", "pt-PT")).toBeUndefined();
  expect(parseLocalDateTime("30/02/2026, 14:30", "pt-PT")).toBeUndefined();
  expect(parseLocalDateTime("14:30", "pt-PT")).toBeUndefined();
});
