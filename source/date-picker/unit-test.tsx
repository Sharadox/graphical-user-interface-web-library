import { join } from "node:path";
import { compile } from "sass";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Icon } from "@sharadox/icon-web-library/icon";
import { DatePicker } from "@sharadox/graphical-user-interface-web-library/date-picker";
import type { DateTimeParts } from "@sharadox/graphical-user-interface-web-library/date-time/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";
import { checksRules } from "@sharadox/graphical-user-interface-web-library/test-fixture/checks-rules";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
// Closed: gone, or leaving the way it came (it goes when its animation ends).
const gone = (element: Element | null) => element === null || element.hasAttribute("data-leaving");
const sheet = () =>
  compile(join(process.cwd(), "source/date-picker/index.module.scss"), { loadPaths: [join(process.cwd(), "source")] })
    .css;
const WORDS = {
  previousLabel: "Previous month",
  nextLabel: "Next month",
  chooseMonthLabel: "Choose a Month",
  chooseYearLabel: "Choose a Year",
};
const TIME = {
  time: true,
  timeLabel: "Time",
  hourLabel: "Hour",
  minuteLabel: "Minute",
  secondLabel: "Second",
  periodLabel: "Morning or Afternoon",
  twelveHourLabel: "12-Hour Clock",
} as const;
const ZONE = {
  timeZone: true,
  timeZoneLabel: "Time Zone",
  timeZoneEmpty: "No time zone found.",
} as const;
const FEBRUARY_10 = { year: 2026, month: 2, day: 10 };
/** The field typed into. */
const field = () => screen.getByRole("combobox", { name: "Visit" }) as HTMLInputElement;
/** Opens the panel from the keyboard, the focus moving into it. */
const open = () => fireEvent.keyDown(field(), { key: "ArrowDown", altKey: true });
/** The icon at the end of the field's content, showing what it opens. */
const sign = () => fieldBox().querySelector(':scope > [data-section="content"] > svg:last-child')!;
/** An icon's drawing, to tell a calendar from a clock. */
const drawing = (name: "calendar" | "clock") =>
  render(<Icon name={name} />)
    .container.querySelector("path")!
    .getAttribute("d");
const type = (text: string) => fireEvent.change(field(), { target: { value: text } });
const hidden = (name: string) => (document.querySelector(`input[name="${name}"]`) as HTMLInputElement).value;
const fieldBox = () => field().closest("[data-field]")!;
const key = (name: string, options: object = {}) =>
  fireEvent.keyDown(document.activeElement!, { key: name, ...options });
const focusedDay = () => (document.activeElement as HTMLElement).getAttribute("data-day");
/** The device's zone, for the tests that need one. */
const deviceZone = (timeZone: string) =>
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    timeZone,
  } as Intl.ResolvedDateTimeFormatOptions);

test("a field showing the day as typed in the page's language; the calendar opens on it", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" name="visit" defaultValue={FEBRUARY_10} locale="en" onChange={change} {...WORDS} />);
  expect(field().value).toBe("02/10/2026");
  // The field itself has no name: the value goes in the hidden fields.
  expect(field().name).toBe("");
  expect((document.querySelector('input[name="visit"]') as HTMLInputElement).value).toBe("2026-02-10");
  expect((document.querySelector('input[name="visit-date"]') as HTMLInputElement).value).toBe("2026-02-10");
  // Only the parts it shows go in the form.
  expect(document.querySelector('input[name="visit-time"]')).toBeNull();
  open();
  const calendar = screen.getByRole("dialog", { name: "Visit" });
  expect(calendar.querySelector('[aria-live="polite"]')!.textContent).toBe("February2026");
  const grid = screen.getByRole("grid");
  expect(screen.getAllByRole("columnheader").map((day) => day.textContent)).toEqual([
    "Mo",
    "Tu",
    "We",
    "Th",
    "Fr",
    "Sa",
    "Su",
  ]);
  const chosen = screen.getByRole("gridcell", { selected: true });
  expect(chosen.textContent).toBe("10");
  expect(document.activeElement).toBe(chosen.querySelector("button"));
  expect(grid.querySelector("[data-outside] button")!.textContent).toBe("26");
  fireEvent.click(screen.getByRole("button", { name: /February 12, 2026/ }));
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 2, day: 12 });
  expect(field().value).toBe("02/12/2026");
  // A date alone: choosing it closes.
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(document.activeElement).toBe(field());
});

test("the keyboard moves by day, week, month and year; Enter chooses, Escape closes", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" defaultValue={FEBRUARY_10} locale="en" onChange={change} {...WORDS} />);
  open();
  key("ArrowRight");
  expect(focusedDay()).toBe("2026-02-11");
  key("ArrowDown");
  expect(focusedDay()).toBe("2026-02-18");
  key("ArrowLeft");
  key("ArrowUp");
  expect(focusedDay()).toBe("2026-02-10");
  key("Home");
  expect(focusedDay()).toBe("2026-02-09");
  key("End");
  expect(focusedDay()).toBe("2026-02-15");
  key("PageDown");
  expect(focusedDay()).toBe("2026-03-15");
  expect(screen.getByRole("dialog").textContent).toContain("March");
  key("PageUp");
  key("PageUp");
  expect(focusedDay()).toBe("2026-01-15");
  key("PageDown", { shiftKey: true });
  expect(focusedDay()).toBe("2027-01-15");
  key("PageUp", { shiftKey: true });
  key("PageUp", { shiftKey: true });
  expect(focusedDay()).toBe("2025-01-15");
  key("x");
  key("Enter");
  expect(change).toHaveBeenLastCalledWith({ year: 2025, month: 1, day: 15 });
  open();
  key("Escape");
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(document.activeElement).toBe(field());
});

test("the arrows change month; days outside the limits can't be chosen; a press outside closes", () => {
  const change = vi.fn();
  render(
    <DatePicker
      label="Visit"
      name="visit"
      value={{}}
      placeholder="Choose a day"
      min="2026-02-05"
      max="2026-03-10"
      locale="pt-PT"
      onChange={change}
      {...WORDS}
      today="2026-02-20"
    />,
  );
  expect(field().value).toBe("");
  expect(field().placeholder).toBe("Choose a day");
  // Nothing whole yet: nothing in the form.
  expect((document.querySelector('input[name="visit"]') as HTMLInputElement).value).toBe("");
  open();
  expect(focusedDay()).toBe("2026-02-20");
  expect(screen.getByRole("dialog").textContent).toContain("fevereiro");
  const early = screen.getByRole("button", { name: /, 4 de fevereiro de 2026/ });
  expect(early.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(early);
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(screen.getByRole("dialog").textContent).toContain("março");
  expect((screen.getByRole("button", { name: "Next month" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
  expect((screen.getByRole("button", { name: "Previous month" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.keyDown(document.activeElement!, { key: "Enter" });
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 2, day: 20 });
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  open();
  // A day outside the limits isn't chosen, by key or by click.
  key("PageUp");
  expect(focusedDay()).toBe("2026-01-20");
  key("Enter");
  expect(change).toHaveBeenCalledOnce();
  fireEvent.pointerDown(screen.getByRole("dialog"));
  expect(screen.getByRole("dialog")).toBeDefined();
  fireEvent.pointerDown(document.body);
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  // Controlled: it shows what it is given.
  expect(field().value).toBe("");
});

test("the month in the header opens the months, to jump to one; Escape goes back to the days", () => {
  render(<DatePicker label="Visit" defaultValue={FEBRUARY_10} locale="en" {...WORDS} />);
  open();
  const monthButton = screen.getByRole("button", { name: "February, Choose a Month" });
  expect(monthButton.getAttribute("data-variant")).toBe("inline");
  expect(monthButton.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(monthButton);
  expect(screen.getByRole("button", { name: "February, Choose a Month" }).getAttribute("aria-expanded")).toBe("true");
  const months = screen.getByRole("grid", { name: "Choose a Month" });
  const buttons = within(months).getAllByRole("button");
  expect(buttons.map((button) => button.textContent)).toEqual([
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ]);
  expect(within(months).getAllByRole("row")).toHaveLength(4);
  // The month shown is chosen (active) and has the focus.
  const february = within(months).getByRole("button", { name: "February" });
  expect(february.getAttribute("data-state")).toBe("active");
  expect(february.getAttribute("data-variant")).toBe("transparent");
  expect(document.activeElement).toBe(february);
  // No month arrows over the months.
  expect(screen.queryByRole("button", { name: "Next month" })).toBeNull();
  const focusedMonth = () => (document.activeElement as HTMLElement).getAttribute("data-month");
  key("ArrowRight");
  expect(focusedMonth()).toBe("3");
  key("ArrowDown");
  expect(focusedMonth()).toBe("6");
  key("ArrowLeft");
  key("ArrowUp");
  expect(focusedMonth()).toBe("2");
  key("ArrowUp");
  expect(focusedMonth()).toBe("2"); // the first row stays
  key("End");
  expect(focusedMonth()).toBe("12");
  key("ArrowRight");
  expect(focusedMonth()).toBe("12");
  key("Home");
  expect(focusedMonth()).toBe("1");
  key("x");
  key("Escape");
  // Back to the days, on the same day; the calendar stays open.
  expect(screen.getByRole("dialog")).toBeDefined();
  expect(focusedDay()).toBe("2026-02-10");
  fireEvent.click(screen.getByRole("button", { name: /Choose a Month/ }));
  fireEvent.click(within(screen.getByRole("grid", { name: "Choose a Month" })).getByRole("button", { name: "May" }));
  expect(focusedDay()).toBe("2026-05-10");
  // Pressed again, the month button goes back to the days.
  fireEvent.click(screen.getByRole("button", { name: /Choose a Month/ }));
  fireEvent.click(screen.getByRole("button", { name: /Choose a Month/ }));
  expect(focusedDay()).toBe("2026-05-10");
  // From the months to the years, and back to the day they were opened on.
  fireEvent.click(screen.getByRole("button", { name: /Choose a Month/ }));
  key("ArrowRight");
  fireEvent.click(screen.getByRole("button", { name: /Choose a Year/ }));
  expect(screen.getByRole("grid", { name: "Choose a Year" })).toBeDefined();
  key("Escape");
  expect(focusedDay()).toBe("2026-05-10");
});

test("the year in the header opens the years, scrolled to the year shown, to jump quickly", () => {
  // Every year 40 pixels down from the last, in a box 200 pixels tall.
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
    return (Number(this.getAttribute("data-year")) - 1926) * 40;
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(32);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(200);
  render(<DatePicker label="Visit" defaultValue={FEBRUARY_10} locale="en" today="2026-02-20" {...WORDS} />);
  open();
  const yearButton = screen.getByRole("button", { name: "2026, Choose a Year" });
  expect(yearButton.getAttribute("data-variant")).toBe("inline");
  fireEvent.click(yearButton);
  const years = screen.getByRole("grid", { name: "Choose a Year" });
  const buttons = within(years).getAllByRole("button");
  // A hundred years each way.
  expect(buttons[0]!.textContent).toBe("1926");
  expect(buttons.at(-1)!.textContent).toBe("2126");
  const shown = within(years).getByRole("button", { name: "2026" });
  expect(shown.getAttribute("data-state")).toBe("active");
  expect(document.activeElement).toBe(shown);
  // The year shown in the middle: 100 rows of 40 down, less half of what is left around it.
  expect(years.scrollTop).toBe(4000 - (200 - 32) / 2);
  const focusedYear = () => Number((document.activeElement as HTMLElement).getAttribute("data-year"));
  key("ArrowRight");
  expect(focusedYear()).toBe(2027);
  key("ArrowDown");
  expect(focusedYear()).toBe(2031);
  key("ArrowLeft");
  key("ArrowUp");
  expect(focusedYear()).toBe(2026);
  key("PageDown");
  expect(focusedYear()).toBe(2046);
  key("PageUp");
  key("PageUp");
  expect(focusedYear()).toBe(2006);
  key("End");
  expect(focusedYear()).toBe(2126);
  key("ArrowDown");
  expect(focusedYear()).toBe(2126);
  key("Home");
  expect(focusedYear()).toBe(1926);
  key("ArrowUp");
  expect(focusedYear()).toBe(1926);
  fireEvent.click(within(years).getByRole("button", { name: "1990" }));
  expect(focusedDay()).toBe("1990-02-10");
  fireEvent.click(screen.getByRole("button", { name: /Choose a Year/ }));
  key("Escape");
  expect(focusedDay()).toBe("1990-02-10");
});

test("the months and years outside the limits are disabled; the years end at the limits", () => {
  render(<DatePicker label="Visit" value={FEBRUARY_10} min="2025-03-15" max="2027-01-10" {...WORDS} />);
  open();
  fireEvent.click(screen.getByRole("button", { name: /Choose a Year/ }));
  const years = within(screen.getByRole("grid", { name: "Choose a Year" })).getAllByRole("button");
  expect(years.map((year) => year.textContent)).toEqual(["2025", "2026", "2027"]);
  fireEvent.click(years[0]!);
  fireEvent.click(screen.getByRole("button", { name: /Choose a Month/ }));
  const months = within(screen.getByRole("grid", { name: "Choose a Month" }));
  expect(months.getByRole("button", { name: "February" }).getAttribute("data-state")).toBe("disabled");
  expect(months.getByRole("button", { name: "March" }).getAttribute("data-state")).toBe("index");
  fireEvent.click(months.getByRole("button", { name: "February" }));
  // A disabled month isn't jumped to.
  expect(screen.getByRole("grid", { name: "Choose a Month" })).toBeDefined();
  fireEvent.click(months.getByRole("button", { name: "March" }));
  expect(focusedDay()).toBe("2025-03-10");
});

test("with a time, choosing a day keeps it open for the time; the time's columns choose each part", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" name="visit" defaultValue={FEBRUARY_10} onChange={change} {...WORDS} {...TIME} />);
  open();
  fireEvent.click(screen.getByRole("button", { name: /February 12, 2026/ }));
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 2, day: 12 });
  expect(screen.getByRole("dialog")).toBeDefined();
  const time = screen.getByRole("group", { name: "Time" });
  const hours = within(time).getByRole("listbox", { name: "Hour" });
  expect(within(hours).getAllByRole("option")).toHaveLength(24);
  expect(within(hours).getAllByRole("option")[0]!.textContent).toBe("00");
  // No seconds unless asked.
  expect(within(time).queryByRole("listbox", { name: "Second" })).toBeNull();
  fireEvent.click(within(hours).getByRole("option", { name: "14" }));
  // A part chosen fills the others with zero.
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 2, day: 12, hour: 14, minute: 0 });
  fireEvent.click(within(time).getByRole("option", { name: "35" }));
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 2, day: 12, hour: 14, minute: 35 });
  const fourteen = within(hours).getByRole("option", { name: "14" });
  expect(fourteen.getAttribute("aria-selected")).toBe("true");
  expect(fourteen.getAttribute("data-state")).toBe("active");
  expect(fourteen.getAttribute("data-variant")).toBe("transparent");
  expect(field().value).toBe("02/12/2026, 14:35");
  expect((document.querySelector('input[name="visit"]') as HTMLInputElement).value).toBe("2026-02-12T14:35:00");
  expect((document.querySelector('input[name="visit-time"]') as HTMLInputElement).value).toBe("14:35:00");
});

test("a time alone: no calendar, the columns with the keyboard, typed digits jump", () => {
  vi.useFakeTimers({ now: new Date("2026-02-10T12:00:00Z") });
  const change = vi.fn();
  render(<DatePicker label="Visit" date={false} name="visit" onChange={change} placeholder="--:--" {...TIME} />);
  expect(field().placeholder).toBe("--:--");
  // Its icon shows a clock.
  expect(sign().querySelector("path")!.getAttribute("d")).toBe(drawing("clock"));
  open();
  expect(screen.queryByRole("grid")).toBeNull();
  const hours = screen.getByRole("listbox", { name: "Hour" });
  // The first column takes the focus, on its first option when none is chosen.
  expect(document.activeElement).toBe(within(hours).getAllByRole("option")[0]);
  // Each column is one tab stop.
  expect(
    within(hours)
      .getAllByRole("option")
      .filter((option) => option.tabIndex === 0),
  ).toHaveLength(1);
  key("ArrowDown");
  expect(change).toHaveBeenLastCalledWith({ hour: 1, minute: 0 });
  expect(document.activeElement!.textContent).toBe("01");
  key("ArrowUp");
  key("ArrowUp");
  expect(change).toHaveBeenLastCalledWith({ hour: 0, minute: 0 });
  key("End");
  expect(document.activeElement!.textContent).toBe("23");
  key("ArrowDown");
  expect(document.activeElement!.textContent).toBe("23");
  key("Home");
  key("PageDown");
  expect(document.activeElement!.textContent).toBe("05");
  key("PageUp");
  expect(document.activeElement!.textContent).toBe("00");
  // Typing jumps: "1" then "7" is 17; after a pause, typing starts again.
  key("1");
  key("7");
  expect(document.activeElement!.textContent).toBe("17");
  act(() => vi.advanceTimersByTime(1500));
  key("0");
  key("9");
  expect(document.activeElement!.textContent).toBe("09");
  // A number with no option starts again from the last digit.
  key("8");
  expect(document.activeElement!.textContent).toBe("08");
  key("x");
  key("Shift");
  expect(document.activeElement!.textContent).toBe("08");
  expect((document.querySelector('input[name="visit"]') as HTMLInputElement).value).toBe("08:00:00");
  expect(document.querySelector('input[name="visit-date"]')).toBeNull();
  expect(field().value).toBe("08:00");
  key("Escape");
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
});

test("the switch shows the 12-hour clock, with a column for the morning and afternoon; the value stays 24-hour", () => {
  const change = vi.fn();
  render(
    <DatePicker label="Visit" date={false} seconds defaultValue={{ hour: 9, minute: 0 }} onChange={change} {...TIME} />,
  );
  open();
  expect(screen.getByRole("listbox", { name: "Second" })).toBeDefined();
  const clock = screen.getByRole("switch", { name: "12-Hour Clock" });
  // 24-hour by default.
  expect(clock.getAttribute("aria-checked")).toBe("false");
  expect(screen.queryByRole("listbox", { name: "Morning or Afternoon" })).toBeNull();
  fireEvent.click(clock);
  expect(field().value).toMatch(/^9:00:00\sAM$/);
  const hours = within(screen.getByRole("listbox", { name: "Hour" })).getAllByRole("option");
  expect(hours.map((hour) => hour.textContent)).toEqual([
    "12",
    "01",
    "02",
    "03",
    "04",
    "05",
    "06",
    "07",
    "08",
    "09",
    "10",
    "11",
  ]);
  const period = screen.getByRole("listbox", { name: "Morning or Afternoon" });
  expect(within(period).getByRole("option", { name: "AM" }).getAttribute("aria-selected")).toBe("true");
  fireEvent.click(within(period).getByRole("option", { name: "PM" }));
  expect(change).toHaveBeenLastCalledWith({ hour: 21, minute: 0, second: 0 });
  fireEvent.click(within(screen.getByRole("listbox", { name: "Hour" })).getByRole("option", { name: "12" }));
  expect(change).toHaveBeenLastCalledWith({ hour: 12, minute: 0, second: 0 });
  fireEvent.click(within(period).getByRole("option", { name: "AM" }));
  expect(change).toHaveBeenLastCalledWith({ hour: 0, minute: 0, second: 0 });
  fireEvent.click(within(screen.getByRole("listbox", { name: "Hour" })).getByRole("option", { name: "03" }));
  expect(change).toHaveBeenLastCalledWith({ hour: 3, minute: 0, second: 0 });
  fireEvent.click(within(screen.getByRole("listbox", { name: "Second" })).getByRole("option", { name: "45" }));
  expect(change).toHaveBeenLastCalledWith({ hour: 3, minute: 0, second: 45 });
  // Typed letters jump in the period column.
  within(period).getByRole("option", { name: "AM" }).focus();
  key("p");
  expect(change).toHaveBeenLastCalledWith({ hour: 15, minute: 0, second: 45 });
  fireEvent.click(screen.getByRole("switch", { name: "12-Hour Clock" }));
  expect(screen.queryByRole("listbox", { name: "Morning or Afternoon" })).toBeNull();
});

test("the morning or afternoon with no hour yet; a controlled clock; the minute step", () => {
  const change = vi.fn();
  const cycle = vi.fn();
  render(
    <DatePicker
      label="Visit"
      date={false}
      value={{}}
      onChange={change}
      hourCycle={12}
      onHourCycleChange={cycle}
      minuteStep={15}
      {...TIME}
    />,
  );
  open();
  expect(
    within(screen.getByRole("listbox", { name: "Minute" }))
      .getAllByRole("option")
      .map((minute) => minute.textContent),
  ).toEqual(["00", "15", "30", "45"]);
  fireEvent.click(
    within(screen.getByRole("listbox", { name: "Morning or Afternoon" })).getByRole("option", { name: "PM" }),
  );
  expect(change).toHaveBeenLastCalledWith({ hour: 12, minute: 0 });
  fireEvent.click(screen.getByRole("switch", { name: "12-Hour Clock" }));
  expect(cycle).toHaveBeenLastCalledWith(24);
  // Controlled: it stays 12-hour until it is given 24.
  expect(screen.getByRole("listbox", { name: "Morning or Afternoon" })).toBeDefined();
  expect(screen.getByRole("listbox", { name: "Hour" }).querySelector('[aria-selected="true"]')).toBeNull();
});

test("the time zone: a searchable list of every zone, by place, the device's first and chosen by default", () => {
  deviceZone("Europe/Lisbon");
  const change = vi.fn();
  render(
    <DatePicker
      label="Visit"
      name="visit"
      defaultValue={{ year: 2026, month: 7, day: 15, hour: 12, minute: 0 }}
      onChange={change}
      {...WORDS}
      {...TIME}
      {...ZONE}
    />,
  );
  expect(field().value).toBe("07/15/2026, 12:00");
  // The zone is chosen in the panel, not typed: it shows beside what is typed, and describes the field.
  const zoneWords = fieldBox().querySelector("[data-time-zone]")!;
  expect(zoneWords.textContent).toBe("Lisbon (UTC+01:00)");
  expect(field().getAttribute("aria-describedby")).toBe(zoneWords.id);
  expect((document.querySelector('input[name="visit"]') as HTMLInputElement).value).toBe(
    "2026-07-15T12:00:00+01:00[Europe/Lisbon]",
  );
  expect((document.querySelector('input[name="visit-time-zone"]') as HTMLInputElement).value).toBe("Europe/Lisbon");
  open();
  const zone = screen.getByRole("combobox", { name: "Time Zone" }) as HTMLInputElement;
  expect(zone.value).toBe("Lisbon — Europe/Lisbon (UTC+01:00)");
  fireEvent.focus(zone);
  const options = screen.getAllByRole("option").filter((option) => option.id.startsWith(zone.id));
  expect(options[0]!.textContent).toBe("Lisbon — Europe/Lisbon (UTC+01:00)");
  expect(options.length).toBeGreaterThan(100);
  // Found by its place, ignoring case and accents.
  fireEvent.change(zone, { target: { value: "são paulo" } });
  fireEvent.click(screen.getByRole("option", { name: /^Sao Paulo — America\/Sao_Paulo/ }));
  expect(change).toHaveBeenLastCalledWith({
    year: 2026,
    month: 7,
    day: 15,
    hour: 12,
    minute: 0,
    utcTimeZone: "America/Sao_Paulo",
  });
  expect(fieldBox().querySelector("[data-time-zone]")!.textContent).toBe("Sao Paulo (UTC-03:00)");
  // The combobox's Escape closes its list, not the picker.
  fireEvent.change(zone, { target: { value: "zzz" } });
  expect(screen.getByText("No time zone found.")).toBeDefined();
  fireEvent.keyDown(zone, { key: "Escape" });
  expect(screen.getByRole("dialog")).toBeDefined();
  fireEvent.keyDown(zone, { key: "Escape" });
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  // Typed, the date and time keep the zone chosen.
  type("16/07/2026 09:15");
  expect(change).toHaveBeenCalledTimes(1);
  type("07/16/2026 09:15");
  expect(change).toHaveBeenLastCalledWith({
    year: 2026,
    month: 7,
    day: 16,
    hour: 9,
    minute: 15,
    utcTimeZone: "America/Sao_Paulo",
  });
  // Emptied, only the zone stays.
  type("");
  expect(change).toHaveBeenLastCalledWith({ utcTimeZone: "America/Sao_Paulo" });
});

test("a time zone alone; a time and zone without a date", () => {
  deviceZone("Asia/Tokyo");
  const { unmount } = render(<DatePicker label="Visit" date={false} name="visit" {...ZONE} />);
  // Nothing to type: the field shows the zone, read only.
  expect(field().value).toBe("Tokyo (UTC+09:00)");
  expect(field().readOnly).toBe(true);
  expect(document.querySelector("[data-time-zone]")).toBeNull();
  expect((document.querySelector('input[name="visit"]') as HTMLInputElement).value).toBe("");
  open();
  // The combobox takes the focus.
  expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Time Zone" }));
  unmount();
  // A zone the browser lists under another name is still offered, first.
  const other = render(
    <DatePicker label="Visit" date={false} defaultValue={{ utcTimeZone: "Asia/Kolkata" }} {...ZONE} />,
  );
  open();
  fireEvent.focus(screen.getByRole("combobox", { name: "Time Zone" }));
  expect(screen.getAllByRole("option")[0]!.textContent).toMatch(/^Kolkata — Asia\/Kolkata/);
  other.unmount();
  render(
    <DatePicker
      label="Visit"
      date={false}
      name="visit"
      defaultValue={{ hour: 8, minute: 30, utcTimeZone: "UTC" }}
      {...TIME}
      {...ZONE}
    />,
  );
  expect(field().value).toBe("08:30");
  expect(document.querySelector("[data-time-zone]")!.textContent).toBe("UTC (UTC+00:00)");
  expect((document.querySelector('input[name="visit"]') as HTMLInputElement).value).toBe("08:30:00[UTC]");
  // With a date but no time, its midnight.
  cleanup();
  render(
    <DatePicker
      label="Visit"
      name="visit"
      defaultValue={{ ...FEBRUARY_10, utcTimeZone: "UTC" }}
      {...WORDS}
      {...ZONE}
    />,
  );
  expect((document.querySelector('input[name="visit"]') as HTMLInputElement).value).toBe(
    "2026-02-10T00:00:00+00:00[UTC]",
  );
});

test("a date typed in the page's language, or as ISO, is the value; the panel opens on it; left, it is rewritten", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" name="visit" locale="pt-PT" onChange={change} {...WORDS} today="2026-02-20" />);
  field().focus();
  type("27/11/2026");
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 11, day: 27 });
  expect(hidden("visit")).toBe("2026-11-27");
  expect(field().getAttribute("aria-invalid")).toBeNull();
  // Typing opened the panel, on the day typed.
  expect(screen.getByRole("dialog").textContent).toContain("novembro");
  expect(screen.getByRole("gridcell", { selected: true }).textContent).toBe("27");
  key("Escape");
  // Escape in the field closes it, the focus staying there.
  expect(document.activeElement).toBe(field());
  type("2026-03-05");
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 3, day: 5 });
  // What was typed stays as typed while it is typed; left, it is written the locale's way.
  expect(field().value).toBe("2026-03-05");
  fireEvent.blur(field());
  expect(field().value).toBe("05/03/2026");
  type("1-5-2026");
  fireEvent.keyDown(field(), { key: "Enter" });
  expect(field().value).toBe("01/05/2026");
  // Leaving without typing changes nothing.
  fireEvent.blur(field());
  expect(field().value).toBe("01/05/2026");
  // A day picked in the panel is written in the field.
  // Still open since typing opened it.
  fireEvent.click(screen.getByRole("button", { name: /, 2 de maio de 2026/ }));
  expect(field().value).toBe("02/05/2026");
  expect(change).toHaveBeenCalledTimes(4);
});

test("in English the month comes first; a time is typed after the date on either clock", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" locale="en-US" defaultHourCycle={12} onChange={change} {...WORDS} {...TIME} />);
  type("11/27/2026");
  // A date alone in a date and time field: the date, no time.
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 11, day: 27 });
  type("11/27/2026 2:3");
  expect(change).toHaveBeenCalledTimes(1);
  type("11/27/2026 2:30 PM");
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 11, day: 27, hour: 14, minute: 30 });
  fireEvent.blur(field());
  expect(field().value).toMatch(/^11\/27\/2026, 2:30\sPM$/);
  // Picked in the panel, the time is written too.
  // Typing opened the panel.
  fireEvent.click(within(screen.getByRole("listbox", { name: "Minute" })).getByRole("option", { name: "45" }));
  expect(field().value).toMatch(/^11\/27\/2026, 2:45\sPM$/);
});

test("an invalid entry on a filled field turns the fill the error's color", () => {
  render(<DatePicker label="Visit" locale="pt-PT" variant="filled" invalidError="Not a day." {...WORDS} />);
  type("31/02/2026");
  fireEvent.blur(field());
  expect(fieldBox().getAttribute("data-color")).toBe("error");
});

test("an invalid entry keeps its text, marks the field invalid once left, and doesn't change the value", () => {
  const change = vi.fn();
  render(
    <DatePicker
      label="Visit"
      name="visit"
      locale="pt-PT"
      defaultValue={FEBRUARY_10}
      min="2026-01-01"
      max="2026-12-31"
      invalidError="Not a day."
      onChange={change}
      {...WORDS}
    />,
  );
  type("31/02/2026");
  // Still being typed: not marked yet.
  expect(field().getAttribute("aria-invalid")).toBeNull();
  fireEvent.blur(field());
  expect(field().value).toBe("31/02/2026");
  expect(field().getAttribute("aria-invalid")).toBe("true");
  expect(fieldBox().getAttribute("data-color")).toBe("error");
  expect(screen.getByText("Not a day.")).toBeDefined();
  expect(field().getAttribute("aria-describedby")).toMatch(/-error$/);
  expect(change).not.toHaveBeenCalled();
  expect(hidden("visit")).toBe("2026-02-10");
  // Outside the limits isn't a day it takes either.
  type("01/01/2027");
  fireEvent.keyDown(field(), { key: "Enter" });
  expect(field().getAttribute("aria-invalid")).toBe("true");
  expect(change).not.toHaveBeenCalled();
  // Typed right, it is valid again.
  type("01/12/2026");
  expect(field().getAttribute("aria-invalid")).toBeNull();
  expect(fieldBox().getAttribute("data-color")).toBe("index");
  expect(screen.queryByText("Not a day.")).toBeNull();
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 12, day: 1 });
  // A day picked in the panel replaces an invalid text.
  type("junk");
  fireEvent.blur(field());
  // Typing opened the panel.
  fireEvent.click(screen.getByRole("button", { name: /, 2 de dezembro de 2026/ }));
  expect(field().value).toBe("02/12/2026");
  expect(field().getAttribute("aria-invalid")).toBeNull();
  // Emptied, the value is empty, and that isn't invalid.
  type("junk");
  fireEvent.blur(field());
  type("");
  expect(change).toHaveBeenLastCalledWith({});
  expect(field().getAttribute("aria-invalid")).toBeNull();
  fireEvent.blur(field());
  expect(field().getAttribute("aria-invalid")).toBeNull();
  expect(hidden("visit")).toBe("");
});

test("invalid without words of its own: marked, in the error's color, with no message", () => {
  render(<DatePicker label="Visit" {...WORDS} />);
  type("13/13/2026");
  fireEvent.blur(field());
  expect(field().getAttribute("aria-invalid")).toBe("true");
  expect(fieldBox().getAttribute("data-color")).toBe("error");
  expect(field().hasAttribute("aria-describedby")).toBe(false);
});

test("a time typed alone; seconds filled when shown, dropped when not", () => {
  const change = vi.fn();
  const { unmount } = render(
    <DatePicker label="Visit" date={false} locale="pt-PT" name="visit" onChange={change} {...TIME} />,
  );
  type("14:30:15");
  expect(change).toHaveBeenLastCalledWith({ hour: 14, minute: 30 });
  expect(hidden("visit")).toBe("14:30:00");
  type("27/11/2026");
  fireEvent.blur(field());
  expect(field().getAttribute("aria-invalid")).toBe("true");
  unmount();
  render(<DatePicker label="Visit" date={false} seconds onChange={change} {...TIME} />);
  type("9:05 pm");
  expect(change).toHaveBeenLastCalledWith({ hour: 21, minute: 5, second: 0 });
  fireEvent.blur(field());
  expect(field().value).toBe("21:05:00");
});

test("Alt+ArrowDown moves the focus into the panel from the field; a press on its icon focuses the field, which opens it; the field says so", () => {
  render(<DatePicker label="Visit" defaultValue={FEBRUARY_10} {...WORDS} />);
  field().focus();
  fireEvent.keyDown(field(), { key: "ArrowDown" });
  // Open since the field has the focus, the focus still in it.
  expect(document.activeElement).toBe(field());
  fireEvent.keyDown(field(), { key: "ArrowDown", altKey: true });
  expect(screen.getByRole("dialog")).toBeDefined();
  expect(focusedDay()).toBe("2026-02-10");
  key("Escape");
  expect(document.activeElement).toBe(field());
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  // From elsewhere, a press on its icon focuses the field, which opens the panel.
  act(() => field().blur());
  fireEvent.click(sign());
  expect(document.activeElement).toBe(field());
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
  // The field says it opens a dialog, whether it is open, and which.
  expect(field().getAttribute("aria-haspopup")).toBe("dialog");
  expect(field().getAttribute("aria-expanded")).toBe("true");
  expect(field().getAttribute("aria-controls")).toBe(screen.getByRole("dialog").id);
  fireEvent.keyDown(field(), { key: "Escape" });
  expect(field().getAttribute("aria-expanded")).toBe("false");
  open();
  expect(field().getAttribute("aria-expanded")).toBe("true");
});

test("being on the field opens the panel, the focus staying in it; Escape closes it until the next press or typing; Tab out closes it", () => {
  render(
    <>
      <DatePicker label="Visit" locale="pt-PT" defaultValue={FEBRUARY_10} {...WORDS} />
      <button type="button">After</button>
    </>,
  );
  const after = screen.getByRole("button", { name: "After" });
  // Reached by a press or Tab, the field opens the panel on the chosen day, and keeps the focus.
  act(() => field().focus());
  expect(screen.getByRole("dialog")).toBeDefined();
  expect(field().getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(field());
  expect(screen.getByRole("gridcell", { selected: true }).textContent).toBe("10");
  // Typing still works, and the panel follows.
  type("15/03/2026");
  expect(document.activeElement).toBe(field());
  expect(screen.getByRole("dialog").textContent).toContain("março");
  // Escape closes it; the focus stays, and the panel stays closed.
  fireEvent.keyDown(field(), { key: "Escape" });
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(document.activeElement).toBe(field());
  // The next press on the field opens it again; a press while open changes nothing.
  fireEvent.click(field());
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
  fireEvent.click(field());
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
  // Escape from the panel brings the focus back to the field without opening it again.
  (screen.getByRole("gridcell", { selected: true }).querySelector("button") as HTMLElement).focus();
  key("Escape");
  expect(document.activeElement).toBe(field());
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  // A day chosen closes it the same way.
  fireEvent.click(field());
  fireEvent.click(screen.getByRole("button", { name: /, 20 de março de 2026/ }));
  expect(document.activeElement).toBe(field());
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  // Typing opens it again.
  type("1");
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
  // The focus moving within it (into the panel) or nowhere (a press on the panel itself) keeps it open.
  fireEvent.focusOut(field(), { relatedTarget: screen.getByRole("dialog") });
  fireEvent.focusOut(field(), { relatedTarget: null });
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
  // Tab out of it closes it.
  fireEvent.focusOut(field(), { relatedTarget: after });
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  // Closed, the focus leaving changes nothing.
  fireEvent.focusOut(field(), { relatedTarget: after });
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
});

test("typing in the field opens the panel, the focus staying in the field; Escape there closes it", () => {
  const { unmount } = render(
    <DatePicker label="Visit" locale="pt-PT" defaultValue={FEBRUARY_10} today="2026-11-20" {...WORDS} />,
  );
  field().focus();
  type("1");
  expect(screen.getByRole("dialog")).toBeDefined();
  expect(field().getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(field());
  // Not a day yet: on the chosen day, in the days.
  expect(screen.getByRole("dialog").textContent).toContain("fevereiro");
  type("15/03/2026");
  expect(document.activeElement).toBe(field());
  expect(screen.getByRole("dialog").textContent).toContain("março");
  expect(screen.getByRole("gridcell", { selected: true }).textContent).toBe("15");
  fireEvent.keyDown(field(), { key: "Escape" });
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(document.activeElement).toBe(field());
  // Escape with the panel closed is left alone.
  const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  field().dispatchEvent(escape);
  expect(escape.defaultPrevented).toBe(false);
  unmount();
  // Nothing chosen: on today. A time alone opens its columns, the focus still in the field.
  render(<DatePicker label="Visit" locale="pt-PT" today="2026-11-20" {...WORDS} />);
  field().focus();
  type("3");
  expect(screen.getByRole("dialog").textContent).toContain("novembro");
  cleanup();
  render(<DatePicker label="Visit" date={false} locale="pt-PT" {...TIME} />);
  field().focus();
  type("1");
  expect(screen.getByRole("listbox", { name: "Hour" })).toBeDefined();
  expect(document.activeElement).toBe(field());
});

test("typed while the panel is open, the calendar follows and the focus stays in the field", () => {
  render(<DatePicker label="Visit" locale="pt-PT" defaultValue={FEBRUARY_10} {...WORDS} />);
  open();
  field().focus();
  type("15/03/2026");
  expect(document.activeElement).toBe(field());
  expect(screen.getByRole("dialog").textContent).toContain("março");
  expect(screen.getByRole("gridcell", { selected: true }).textContent).toBe("15");
  // The keyboard in the calendar still moves the focus.
  (screen.getByRole("gridcell", { selected: true }).querySelector("button") as HTMLElement).focus();
  key("ArrowRight");
  expect(focusedDay()).toBe("2026-03-16");
});

test("its calendar or clock only shows what it does: an icon at the end of its content, no section, no button", () => {
  render(<DatePicker label="Visit" {...WORDS} />);
  const box = fieldBox();
  expect(box.querySelector('[data-section="suffix"]')).toBeNull();
  expect(box.querySelector("button")).toBeNull();
  // At the end: the content's words spaced from it.
  expect(box.getAttribute("data-justify")).toBe("space-between");
  expect(sign().querySelector("path")!.getAttribute("d")).toBe(drawing("calendar"));
  expect(box.querySelector('[data-section="content"]')!.firstElementChild).toBe(field());
  // A caller's justify wins.
  cleanup();
  render(<DatePicker label="Visit" {...WORDS} justify="start" />);
  expect(fieldBox().getAttribute("data-justify")).toBe("start");
});

test("the panel follows its field's look; the field is active while it is open; the panel is active (a filled one in its own fill)", () => {
  // Filled, it ignores a background color passed: its fill is its own color's, in its color style.
  render(
    <DatePicker
      label="Visit"
      defaultValue={FEBRUARY_10}
      variant="filled"
      color="red"
      panel={{ backgroundColor: "background" }}
      {...WORDS}
      {...TIME}
    />,
  );
  const box = fieldBox();
  expect(box.getAttribute("data-state")).toBe("index");
  open();
  expect(box.getAttribute("data-state")).toBe("active");
  const panel = screen.getByRole("dialog");
  expect(panel.getAttribute("data-variant")).toBe("filled");
  expect(panel.getAttribute("data-color")).toBe("red");
  expect(panel.getAttribute("data-state")).toBe("active");
  expect(panel.getAttribute("data-background")).toBeNull();
  expect(panel.getAttribute("data-background-color")).toBeNull();
  // Inside a fill, everything takes the fill's text color, so it shows.
  for (const button of [
    screen.getByRole("button", { name: "Previous month" }),
    screen.getByRole("button", { name: /Choose a Month/ }),
    panel.querySelector('[data-day="2026-02-10"]')!,
    screen.getAllByRole("option")[0]!,
  ])
    expect(button.getAttribute("data-color")).toBe("inherit");
  key("Escape");
  expect(box.getAttribute("data-state")).toBe("index");
});

test("the panel's own properties win over its button's look", () => {
  render(
    <DatePicker
      label="Visit"
      variant="filled"
      color="red"
      panel={{ variant: "outlined", color: "blue", state: "enabled", background: "index" }}
      {...WORDS}
    />,
  );
  open();
  const panel = screen.getByRole("dialog");
  expect(panel.getAttribute("data-variant")).toBe("outlined");
  expect(panel.getAttribute("data-color")).toBe("blue");
  expect(panel.getAttribute("data-state")).toBe("enabled");
  expect(panel.getAttribute("data-background")).toBe("index");
  // Outlined, it sits on the background color's see-through tint.
  expect(panel.getAttribute("data-background-color")).toBe("background");
  // Floating over the page: opaque transparency (its see-through alphas mirrored), on by default.
  expect(panel.getAttribute("data-opaque-transparency")).toBe("");
  expect(screen.getByRole("button", { name: "Next month" }).getAttribute("data-color")).toBe("blue");
});

test("a filled panel's time zone list is filled like it", () => {
  deviceZone("Europe/Lisbon");
  render(<DatePicker label="Visit" date={false} variant={{ base: "filled" }} color="red" {...ZONE} />);
  open();
  const list = screen.getByRole("listbox");
  expect(list.getAttribute("data-variant")).toBe("filled");
  expect(list.getAttribute("data-color")).toBe("red");
});

test("by default everything is outlined, index and medium; the days, month arrows and time options transparent", () => {
  render(<DatePicker label="Visit" defaultValue={FEBRUARY_10} {...WORDS} {...TIME} today="2026-02-20" />);
  const box = fieldBox();
  open();
  const panel = screen.getByRole("dialog");
  expect(panel.getAttribute("data-state")).toBe("active");
  const chosen = screen.getByRole("gridcell", { selected: true }).querySelector("button")!;
  expect(chosen.getAttribute("data-state")).toBe("active");
  const days = screen.getAllByRole("gridcell").map((cell) => cell.querySelector("button")!);
  expect(days.some((day) => day.closest("[data-outside]"))).toBe(true);
  expect(days.find((day) => day !== chosen && !day.closest("[data-outside]"))!.getAttribute("data-state")).toBe(
    "index",
  );
  for (const each of [box, panel]) {
    expect(each.getAttribute("data-variant")).toBe("outlined");
    expect(each.getAttribute("data-color")).toBe("index");
    expect(each.getAttribute("data-size")).toBe("medium");
  }
  const transparent = [
    screen.getByRole("button", { name: "Previous month" }),
    screen.getByRole("button", { name: "Next month" }),
    ...days,
    ...screen.getAllByRole("option"),
  ];
  for (const each of transparent) {
    expect(each.getAttribute("data-variant")).toBe("transparent");
    expect(each.getAttribute("data-color")).toBe("index");
    expect(each.getAttribute("data-size")).toBe("medium");
    expect(each.hasAttribute("data-style-corner")).toBe(false);
    expect(each.hasAttribute("data-style-line")).toBe(false);
  }
  for (const each of [
    screen.getByRole("button", { name: /Choose a Month/ }),
    screen.getByRole("button", { name: /Choose a Year/ }),
  ])
    expect(each.getAttribute("data-variant")).toBe("inline");
  // The time's switch is the interface's own, outlined.
  expect(screen.getByRole("switch").querySelector("[data-variant]")!.getAttribute("data-variant")).toBe("outlined");
});

test("a chosen day outside the limits shows as disabled, not active", () => {
  render(<DatePicker label="Visit" value={FEBRUARY_10} min="2026-02-15" {...WORDS} today="2026-02-20" />);
  open();
  const chosen = screen.getByRole("gridcell", { selected: true }).querySelector("button")!;
  expect(chosen.getAttribute("data-state")).toBe("disabled");
});

test("the chosen day keeps the others' variant and is active over their state; pressed again, it chooses and closes", () => {
  const change = vi.fn();
  render(
    <DatePicker
      label="Visit"
      defaultValue={FEBRUARY_10}
      onChange={change}
      {...WORDS}
      today="2026-02-20"
      day={{ variant: "outlined", state: "hover" }}
    />,
  );
  open();
  const chosen = screen.getByRole("gridcell", { selected: true }).querySelector("button")!;
  const other = screen.getByRole("button", { name: /February 12, 2026/ });
  expect(chosen.getAttribute("data-variant")).toBe("outlined");
  expect(chosen.getAttribute("data-state")).toBe("active");
  expect(other.getAttribute("data-state")).toBe("hover");
  fireEvent.click(chosen);
  expect(change).toHaveBeenLastCalledWith(FEBRUARY_10);
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(document.activeElement).toBe(field());
});

test("its style: the hand cursor on chosen buttons, 4px between days, months, years and times, glass, text sizes", () => {
  const css = sheet();
  expect(css).toMatch(/\.choice\[data-state=["']?active["']?\][^{]*\{[^}]*cursor: pointer/);
  expect(css).toMatch(/\.grid \{[^}]*border-spacing: var\(--scale-4\);[^}]*margin: calc\(-1 \* var\(--scale-4\)\)/);
  expect(css).toMatch(/\.cell \{[^}]*padding: 0/);
  expect(css).toMatch(/\.selector:not\(\[data-gap\]\)[^{]*\{[^}]*gap: var\(--scale-4\)/);
  expect(css).toMatch(/\.row\) \{[^}]*gap: var\(--scale-4\)/);
  expect(css).toMatch(/\.column\) \{[^}]*gap: var\(--scale-4\)/);
  // 4px gaps everywhere: the only pixel is the range's words, heard and not seen.
  expect(css).toMatch(/\.announcement \{[^}]*inline-size: 1px;[^}]*clip-path: inset\(50%\)/);
  expect(css.replace(/\.announcement \{[^}]*\}/, "")).not.toMatch(/\b1px/);
  // As wide as a week of days and their six gaps; six rows of years and seven of times, with the gaps between them.
  expect(css).toMatch(
    /\.calendar\) \{[^}]*min-inline-size: calc\(7 \* var\(--current-minimum-size\) \+ 6 \* var\(--scale-4\)\)/,
  );
  expect(css).toMatch(
    /\.years\) \{[^}]*max-block-size: calc\(6 \* var\(--current-minimum-size\) \+ 5 \* var\(--scale-4\)/,
  );
  expect(css).toMatch(
    /\.column\) \{[^}]*max-block-size: calc\(7 \* var\(--current-minimum-size\) \+ 6 \* var\(--scale-4\)/,
  );
  expect(css).toMatch(/\.panel \{[^}]*inline-size: max-content;/);
  expect(css).not.toMatch(/\.panel \{[^}]*background:/);
  // No background or blur of its own: its variant's active look, glassed like every box.
  expect(css).not.toMatch(/frosted/);
  expect(css).not.toMatch(/backdrop-filter/);
  expect(css).toMatch(/presence-in/);
  expect(fontSizes(compiledStyle("date-picker"), ".weekday")).toEqual(["var(--current-font-size)"]);
  // Its input fills the field box to its edge: no padding of its own to beat the box's filling.
  expect(css).toMatch(/\.input\) \{/);
  expect(css).not.toMatch(/\.input\) \{[^}]*padding/);
  // The zone's words beside it stay on one line.
  expect(css).toMatch(/\.zone\) \{[^}]*white-space: nowrap/);
});

test("disabled, an error and any look", () => {
  render(<DatePicker label="Visit" disabled error="Pick a day." color="blue" state="hover" {...WORDS} />);
  expect(field().disabled).toBe(true);
  expect(field().getAttribute("aria-invalid")).toBe("true");
  const box = fieldBox();
  // With an error, the error color over the one passed.
  expect(box.getAttribute("data-color")).toBe("error");
  // A state passed wins over disabled's.
  expect(box.getAttribute("data-state")).toBe("hover");
});

test("disabled alone shows as disabled", () => {
  render(<DatePicker label="Visit" disabled {...WORDS} />);
  expect(field().closest("[data-field]")!.getAttribute("data-state")).toBe("disabled");
});

test("an error alone turns it to the error color", () => {
  render(<DatePicker label="Visit" error="Pick a day." today="2026-02-20" {...WORDS} />);
  expect(field().closest("[data-field]")!.getAttribute("data-color")).toBe("error");
  open();
  // The panel opens in the error's color too, and what is inside it.
  expect(screen.getByRole("dialog").getAttribute("data-color")).toBe("error");
  expect(screen.getByRole("button", { name: "Next month" }).getAttribute("data-color")).toBe("error");
  key("Escape");
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
});

test("its panel takes the error color over a color given while there is an error; the color given once fixed", () => {
  const { rerender } = render(<DatePicker label="Visit" locale="pt-PT" color="blue" {...WORDS} />);
  open();
  expect(screen.getByRole("dialog").getAttribute("data-color")).toBe("blue");
  key("Escape");
  rerender(<DatePicker label="Visit" locale="pt-PT" error="Pick a day." color="blue" {...WORDS} />);
  open();
  expect(screen.getByRole("dialog").getAttribute("data-color")).toBe("error");
  key("Escape");
  type("31/02/2026");
  fireEvent.blur(field());
  open();
  expect(screen.getByRole("dialog").getAttribute("data-color")).toBe("error");
});

test("a state passed stays while it is closed", () => {
  render(<DatePicker label="Visit" state="hover" {...WORDS} />);
  expect(field().closest("[data-field]")!.getAttribute("data-state")).toBe("hover");
});

test("takes glass, glow and an icon, and a prefix of its own", () => {
  render(<DatePicker label="Visit" {...WORDS} glass={false} glow icon="calendar" prefix="#" />);
  const box = field().closest("[data-field]")!;
  expect(box.getAttribute("data-glass")).toBe("false");
  expect(box.nextElementSibling!.hasAttribute("data-glow")).toBe(true);
  expect(box.querySelector('[data-section="content"] > svg')).not.toBeNull();
  expect(box.querySelector('[data-section="prefix"]')!.textContent).toBe("#");
});

test("it builds on Box: every base property reaches its field box and wins over its defaults", () => {
  buildsOnBox(
    (base) => <DatePicker label="Visit" {...WORDS} {...(base as object)} />,
    (container) => container.querySelector("[data-field]")!,
    // Aria attributes go to its input, which a screen reader reads.
    { without: ["aria-describedby"] },
  );
});

test("aria attributes go to its input, the description joined with its hint's; the field box keeps none", () => {
  render(<DatePicker label="Visit" {...WORDS} hint="Help." aria-describedby="note" aria-required="true" />);
  expect(field().getAttribute("aria-describedby")!.split(" ")).toEqual(["note", expect.stringMatching(/-hint$/)]);
  expect(field().getAttribute("aria-required")).toBe("true");
  expect(fieldBox().hasAttribute("aria-describedby")).toBe(false);
});

// Opens the panel (and a view of it), then picks one of its parts out.
const opened =
  (selector: string, view?: "months" | "years") =>
  (container: HTMLElement): Element => {
    fireEvent.click(container.querySelector('[aria-haspopup="dialog"]')!);
    if (view) fireEvent.click(container.querySelector(`[data-view-button="${view}"]`)!);
    return container.querySelector(selector)!;
  };
const PICKER = { label: "Visit", defaultValue: FEBRUARY_10, today: "2026-02-20", ...WORDS, ...TIME };
const BUTTON = { without: ["as"] } as const;

test("its panel builds on Box: the field's look first, then its own, which win", () => {
  buildsOnBox((base) => <DatePicker {...PICKER} panel={base} />, opened('[role="dialog"]'), { floating: true });
  const { container } = render(<DatePicker {...PICKER} color="blue" corner="circle" panel={{ corner: "square" }} />);
  const panel = opened('[role="dialog"]')(container);
  expect(panel.getAttribute("data-color")).toBe("blue");
  expect(panel.getAttribute("data-style-corner")).toBe("square");
  expect(panel.getAttribute("role")).toBe("dialog");
});

// Many renders: slow on a busy server, so it has a minute.
test("each part builds on Box", () => {
  const parts: ReadonlyArray<[string, string, ("months" | "years")?, object?]> = [
    ["calendar", "[data-calendar]"],
    ["navigation", "[data-navigation]"],
    ["monthSelector", '[role="grid"][data-selector]', "months"],
    ["yearSelector", '[role="grid"][data-selector]', "years"],
    ["timeBox", '[role="group"]'],
    ["timeColumn", '[role="listbox"]'],
  ];
  for (const [part, selector, view] of parts)
    buildsOnBox((base) => <DatePicker {...PICKER} {...{ [part]: base }} />, opened(selector, view));
  const buttons: ReadonlyArray<[string, string, ("months" | "years")?]> = [
    ["previousMonthButton", '[aria-label="Previous month"]'],
    ["nextMonthButton", '[aria-label="Next month"]'],
    ["monthButton", '[data-view-button="months"]'],
    ["yearButton", '[data-view-button="years"]'],
    ["month", '[data-month="2"]', "months"],
    ["year", '[data-year="2026"]', "years"],
    ["day", '[data-day="2026-02-10"]'],
    ["timeOption", '[role="option"]'],
  ];
  // Buttons stay buttons: they are pressed and moved to with the keyboard.
  for (const [part, selector, view] of buttons)
    buildsOnBox((base) => <DatePicker {...PICKER} {...{ [part]: base }} />, opened(selector, view), BUTTON);
  // The switch's base properties reach its track.
  buildsOnBox(
    (base) => <DatePicker {...PICKER} hourCycleSwitch={base as object} />,
    (container) => opened('[role="switch"]')(container).querySelector("[data-interactive]")!,
    // Its aria attributes go to the button with the switch role.
    { without: ["aria-describedby"] },
  );
  deviceZone("UTC");
  buildsOnBox(
    (base) => <DatePicker {...PICKER} {...ZONE} timeZoneCombobox={base as object} />,
    (container) => opened('[role="dialog"] [role="combobox"]')(container).closest("[data-field]")!,
    { without: ["aria-describedby"] },
  );
}, 60_000);

test("its parts take the look of the box they sit in, then their own", () => {
  const { container } = render(
    <DatePicker {...PICKER} color="blue" panel={{ corner: "square" }} day={{ line: "dotted" }} />,
  );
  const day = opened('[data-day="2026-02-10"]')(container);
  expect(day.getAttribute("data-color")).toBe("blue");
  expect(day.getAttribute("data-style-corner")).toBe("square");
  expect(day.getAttribute("data-style-line")).toBe("dotted");
});

test("its panel comes in with a fade and leaves the same way, backwards; its animation end joins the caller's", () => {
  const ended = vi.fn();
  render(<DatePicker label="Visit" {...WORDS} panel={{ onAnimationEnd: ended }} />);
  open();
  const panel = screen.getByRole("dialog");
  key("Escape");
  expect(panel.hasAttribute("data-leaving")).toBe(true);
  fireEvent.animationEnd(panel);
  expect(ended).toHaveBeenCalledOnce();
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
});

test("its buttons' own handlers join the caller's; a prevented click does nothing", () => {
  const previous = vi.fn();
  const next = vi.fn();
  const click = vi.fn();
  const keyDown = vi.fn();
  const change = vi.fn();
  const panelKey = vi.fn();
  const { container, unmount } = render(
    <DatePicker
      {...PICKER}
      time={false}
      onChange={change}
      previousMonthButton={{ onClick: previous }}
      nextMonthButton={{ onClick: next }}
      day={{ onClick: click, onKeyDown: keyDown }}
      panel={{ onKeyDown: panelKey }}
    />,
  );
  const month = () => container.querySelector('[aria-live="polite"]')!.textContent;
  const february = opened('[data-day="2026-02-10"]')(container) && month();
  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(next).toHaveBeenCalledOnce();
  expect(month()).not.toBe(february);
  fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
  expect(previous).toHaveBeenCalledOnce();
  expect(month()).toBe(february);
  fireEvent.keyDown(container.querySelector('[data-day="2026-02-10"]')!, { key: "ArrowRight" });
  expect(keyDown).toHaveBeenCalledOnce();
  expect(panelKey).toHaveBeenCalled();
  fireEvent.click(container.querySelector('[data-day="2026-02-12"]')!);
  expect(click).toHaveBeenCalledOnce();
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 2, day: 12 });
  unmount();
  change.mockClear();
  const prevent = (event: { preventDefault: () => void }) => event.preventDefault();
  const second = render(
    <DatePicker
      {...PICKER}
      onChange={change}
      nextMonthButton={{ onClick: prevent }}
      day={{ onClick: prevent }}
      panel={{ onKeyDown: prevent }}
    />,
  );
  const shown =
    opened('[data-day="2026-02-10"]')(second.container) &&
    second.container.querySelector('[aria-live="polite"]')!.textContent;
  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(second.container.querySelector('[aria-live="polite"]')!.textContent).toBe(shown);
  fireEvent.click(second.container.querySelector('[data-day="2026-02-12"]')!);
  expect(change).not.toHaveBeenCalled();
  // A prevented Escape keeps it open.
  key("Escape");
  expect(screen.getByRole("dialog")).toBeDefined();
});

test("a property passed as undefined keeps its default: an error keeps its color", () => {
  const { container } = render(<DatePicker {...PICKER} error="Wrong." color={undefined} />);
  expect(container.querySelector("[data-field]")!.getAttribute("data-color")).toBe("error");
});

test("the field box follows the pointer; its layout boxes are enabled by default", () => {
  followsThePointer(
    (base) => <DatePicker label="Visit" {...WORDS} {...(base as object)} />,
    (container) => container.querySelector("[data-field]")!,
    { pressable: true },
  );
  followsThePointer((calendar) => <DatePicker {...PICKER} calendar={calendar} />, opened("[data-calendar]"));
  followsThePointer((navigation) => <DatePicker {...PICKER} navigation={navigation} />, opened("[data-navigation]"));
  // The panel is in the index state, and takes another.
  const { container } = render(<DatePicker {...PICKER} panel={{ state: "enabled" }} />);
  expect(opened('[role="dialog"]')(container).getAttribute("data-state")).toBe("enabled");
});

test("its panel opens in the top layer, by its field, before the focus moves into it; its zone list too", () => {
  const focusedWhenShown: (Element | null)[] = [];
  HTMLElement.prototype.showPopover = vi.fn(() => focusedWhenShown.push(document.activeElement));
  HTMLElement.prototype.hidePopover = vi.fn();
  try {
    deviceZone("Europe/Lisbon");
    const { container } = render(<DatePicker {...PICKER} {...ZONE} />);
    open();
    const panel = screen.getByRole("dialog");
    expect(panel.getAttribute("popover")).toBe("manual");
    expect(HTMLElement.prototype.showPopover).toHaveBeenCalledTimes(1);
    // Shown first, then focused inside.
    expect(panel.contains(focusedWhenShown[0]!)).toBe(false);
    expect(panel.contains(document.activeElement)).toBe(true);
    const anchor = container
      .querySelector('[aria-haspopup="dialog"]')!
      .closest(`div:has(> [role="dialog"])`) as HTMLElement;
    expect(panel.parentElement).toBe(anchor);
    expect(panel.style.getPropertyValue("position-anchor")).toBe(anchor.style.getPropertyValue("anchor-name"));
    // The zone list opens in the top layer too, over the panel.
    fireEvent.focus(within(panel).getByRole("combobox", { name: "Time Zone" }));
    expect(within(panel).getByRole("listbox", { name: "Time Zone" }).getAttribute("popover")).toBe("manual");
    expect(HTMLElement.prototype.showPopover).toHaveBeenCalledTimes(2);
  } finally {
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
  }
});

test("its panel's style: in the top layer, below its field (above without room), its own width", () => {
  const css = sheet();
  expect(css).toMatch(
    /\.panel \{[^}]*position: fixed;[^}]*position-area: y-end span-x-end;[^}]*position-try-fallbacks:/,
  );
  expect(css).toMatch(/\.panel \{[^}]*margin-block: var\(--scale-4\);/);
  expect(css).toMatch(/\.panel \{[^}]*inline-size: max-content;/);
  expect(css).not.toMatch(/inset-block-start: calc\(100%/);
});

test("the years and the time columns scroll with room for the keyboard's ring inside them", () => {
  const sheet = compile(join(process.cwd(), "source/date-picker/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  for (const part of ["years", "column"])
    expect(sheet, part).toMatch(
      new RegExp(`\\.${part}\\) \\{[^}]*padding: calc\\(var\\(--focus-offset\\) \\+ var\\(--focus-thickness\\)\\);`),
    );
});

test("on a phone its panel is a sheet at the bottom of the screen, scrolling inside when taller than it", () => {
  const sheet = compile(join(process.cwd(), "source/date-picker/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /@media \(max-width: 639\.98px\) \{[^@]*\.panel[^{]*\{[^}]*position-area: none;[^}]*inset: auto var\(--scale-8\) var\(--scale-8\) !important;[^}]*max-block-size: calc\(100dvh - 2 \* var\(--scale-8\)\);[^}]*overflow-y: auto;/,
  );
});

test("the time's columns and its switch are centered in the time box; the switch is small, unless its part says", () => {
  render(<DatePicker label="Visit" date={false} size="large" {...TIME} />);
  open();
  const group = screen.getByRole("group", { name: TIME.timeLabel });
  expect(group.getAttribute("data-align")).toBe("center");
  expect(group.className).toMatch("time");
  expect(sheet()).toMatch(/\.time\) \{[^}]*flex: 1 1 auto/);
  const columns = screen.getByRole("listbox", { name: TIME.hourLabel }).parentElement!;
  expect(columns.getAttribute("data-justify")).toBe("center");
  const track = () => screen.getByRole("switch").querySelector("[data-interactive]")!;
  expect(track().getAttribute("data-size")).toBe("small");
  cleanup();
  render(<DatePicker label="Visit" date={false} {...TIME} hourCycleSwitch={{ size: "large" }} />);
  open();
  expect(track().getAttribute("data-size")).toBe("large");
});

test("the time zone list is active on the background color's tint like every floating list, in the panel's look", () => {
  deviceZone("Europe/Lisbon");
  render(<DatePicker label="Visit" date={false} {...ZONE} />);
  open();
  const list = screen.getByRole("listbox");
  expect(list.getAttribute("data-variant")).toBe("outlined");
  expect(list.getAttribute("data-state")).toBe("active");
  expect(list.getAttribute("data-background")).toBeNull();
  expect(list.getAttribute("data-background-color")).toBe("background");
});

test("an inline field, or a transparent one with no background, opens an outlined panel: never bare text", () => {
  const { rerender } = render(<DatePicker label="Visit" variant="inline" {...WORDS} />);
  open();
  const panel = screen.getByRole("dialog");
  expect(panel.getAttribute("data-variant")).toBe("outlined");
  rerender(<DatePicker label="Visit" variant="transparent" background="none" {...WORDS} />);
  expect(panel.getAttribute("data-variant")).toBe("outlined");
  rerender(<DatePicker label="Visit" variant="transparent" {...WORDS} />);
  expect(panel.getAttribute("data-variant")).toBe("transparent");
  // The panel's own variant still wins.
  rerender(<DatePicker label="Visit" variant="inline" panel={{ variant: "filled" }} {...WORDS} />);
  expect(panel.getAttribute("data-variant")).toBe("filled");
});

test("a large picker's calendar is medium on a phone (its sheet), so a week fits, and large from 640; parts win", () => {
  render(<DatePicker label="Visit" size="large" defaultValue={FEBRUARY_10} {...WORDS} {...TIME} />);
  open();
  const calendar = screen.getByRole("dialog").querySelector("[data-calendar]")!;
  const day = screen.getByRole("gridcell", { selected: true }).querySelector("button")!;
  const phoneThenLarge = (each: Element) => [each.getAttribute("data-size"), each.getAttribute("data-size-640")];
  // The calendar, its days and its arrows: medium below 640 pixels wide, large from there.
  for (const each of [calendar, day, screen.getByRole("button", { name: "Previous month" })])
    expect(phoneThenLarge(each)).toEqual(["medium", "large"]);
  // The months and the years too.
  fireEvent.click(screen.getByRole("button", { name: /Choose a Month/ }));
  const month = within(screen.getByRole("grid", { name: "Choose a Month" })).getAllByRole("button")[0]!;
  expect(phoneThenLarge(month)).toEqual(["medium", "large"]);
  // The field, the panel and the time (it fits) stay large at every width.
  for (const each of [fieldBox(), screen.getByRole("dialog"), screen.getAllByRole("option")[0]!])
    expect(phoneThenLarge(each)).toEqual(["large", null]);
  cleanup();
  // A size given to the calendar or its days wins; a picker that isn't large keeps its size everywhere.
  render(<DatePicker label="Visit" size="large" calendar={{ size: "large" }} {...WORDS} />);
  open();
  expect(phoneThenLarge(screen.getByRole("dialog").querySelector("[data-calendar]")!)).toEqual(["large", null]);
  cleanup();
  render(<DatePicker label="Visit" size="large" day={{ size: "small" }} {...WORDS} />);
  open();
  expect(phoneThenLarge(screen.getAllByRole("gridcell")[0]!.querySelector("button")!)).toEqual(["small", null]);
  cleanup();
  render(<DatePicker label="Visit" size="small" {...WORDS} />);
  open();
  expect(phoneThenLarge(screen.getByRole("dialog").querySelector("[data-calendar]")!)).toEqual(["small", null]);
});

/** A standalone picker's main box: the panel's content in the page, named by its label. */
const standalone = (name = "Visit") => screen.getByRole("group", { name });

test("standalone, the panel's content sits in the page by itself: no field, no button, never in the top layer", () => {
  const show = vi.fn();
  HTMLElement.prototype.showPopover = show;
  try {
    render(
      <DatePicker standalone label="Visit" name="visit" defaultValue={FEBRUARY_10} today="2026-02-01" {...WORDS} />,
    );
    // No field to type in or to press: the calendar is there at once, without being opened.
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    const box = standalone();
    expect(box.getAttribute("popover")).toBeNull();
    expect(show).not.toHaveBeenCalled();
    expect(within(box).getByRole("grid", { name: "February 2026" })).toBeDefined();
    expect(screen.getByRole("gridcell", { selected: true }).textContent).toBe("10");
    // Its label is shown above it, like a field's; the focus stays where it was.
    expect(screen.getByText("Visit").tagName).toBe("LABEL");
    expect(document.activeElement).toBe(document.body);
    // The form's hidden fields, as with the field.
    expect(hidden("visit")).toBe("2026-02-10");
    expect(hidden("visit-date")).toBe("2026-02-10");
  } finally {
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
  }
});

test("standalone, it is a box at rest in the page: outlined, index, enabled, medium, no floating background", () => {
  render(<DatePicker standalone label="Visit" {...WORDS} />);
  const box = standalone();
  expect(box.getAttribute("data-variant")).toBe("outlined");
  expect(box.getAttribute("data-color")).toBe("index");
  expect(box.getAttribute("data-state")).toBe("enabled");
  expect(box.getAttribute("data-size")).toBe("medium");
  expect(box.getAttribute("data-background-color")).toBeNull();
  expect(box.className).not.toMatch(/panel/);
  expect(box.className).toMatch(/standalone/);
  // In the page's flow: none of the floating panel's placing.
  expect(sheet()).toMatch(/\.standalone\)? \{[^}]*inline-size: max-content;[^}]*max-inline-size: 100%;/);
});

test("standalone, choosing never closes it: the choices stay shown, and each one reaches onChange and the form", () => {
  const change = vi.fn();
  render(
    <DatePicker
      standalone
      label="Visit"
      name="visit"
      today="2026-02-01"
      onChange={change}
      {...WORDS}
      {...TIME}
      {...ZONE}
    />,
  );
  fireEvent.click(standalone().querySelector('[data-day="2026-02-12"]')!);
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ year: 2026, month: 2, day: 12 }));
  expect(screen.getByRole("gridcell", { selected: true }).textContent).toBe("12");
  fireEvent.click(within(screen.getByRole("listbox", { name: "Hour" })).getByRole("option", { name: "14" }));
  fireEvent.click(within(screen.getByRole("listbox", { name: "Minute" })).getByRole("option", { name: "30" }));
  expect(hidden("visit-date")).toBe("2026-02-12");
  expect(hidden("visit-time")).toBe("14:30:00");
  // Everything still there: the calendar, the time and the zone.
  expect(screen.getByRole("grid")).toBeDefined();
  expect(screen.getByRole("group", { name: "Time" })).toBeDefined();
  expect(screen.getByRole("combobox", { name: "Time Zone" })).toBeDefined();
  // A date alone doesn't close it either.
  cleanup();
  render(<DatePicker standalone label="Day" today="2026-02-01" {...WORDS} />);
  fireEvent.click(standalone("Day").querySelector('[data-day="2026-02-03"]')!);
  expect(screen.getByRole("gridcell", { selected: true }).textContent).toBe("3");
  // The time alone likewise.
  cleanup();
  render(<DatePicker standalone label="Hour" date={false} {...TIME} />);
  fireEvent.click(within(screen.getByRole("listbox", { name: "Hour" })).getByRole("option", { name: "09" }));
  expect(screen.getByRole("listbox", { name: "Hour" })).toBeDefined();
});

test("standalone, controlled: the value given shows, and changes go out through onChange", () => {
  const change = vi.fn();
  const { rerender } = render(
    <DatePicker standalone label="Visit" value={FEBRUARY_10} onChange={change} today="2026-02-01" {...WORDS} />,
  );
  fireEvent.click(standalone().querySelector('[data-day="2026-02-20"]')!);
  expect(change).toHaveBeenCalledWith({ year: 2026, month: 2, day: 20 });
  // Controlled, it shows what it is given.
  expect(screen.getByRole("gridcell", { selected: true }).textContent).toBe("10");
  rerender(
    <DatePicker
      standalone
      label="Visit"
      value={{ year: 2026, month: 2, day: 20 }}
      onChange={change}
      today="2026-02-01"
      {...WORDS}
    />,
  );
  expect(screen.getByRole("gridcell", { selected: true }).textContent).toBe("20");
});

test("standalone, the keyboard moves through the calendar as a grid; Enter chooses, Escape only leaves a selector", () => {
  const change = vi.fn();
  render(<DatePicker standalone label="Visit" defaultValue={FEBRUARY_10} onChange={change} {...WORDS} />);
  const day = (iso: string) => standalone().querySelector<HTMLElement>(`[data-day="${iso}"]`)!;
  // One day in the tab order: the chosen one.
  expect(day("2026-02-10").tabIndex).toBe(0);
  expect(day("2026-02-11").tabIndex).toBe(-1);
  act(() => day("2026-02-10").focus());
  key("ArrowRight");
  expect(focusedDay()).toBe("2026-02-11");
  key("ArrowDown");
  expect(focusedDay()).toBe("2026-02-18");
  key("Enter");
  expect(change).toHaveBeenLastCalledWith({ year: 2026, month: 2, day: 18 });
  // Escape on the days does nothing: it never closes.
  key("Escape");
  expect(standalone()).toBeDefined();
  expect(focusedDay()).toBe("2026-02-18");
  // In the months, Escape goes back to the days.
  fireEvent.click(screen.getByRole("button", { name: /Choose a Month/ }));
  expect(screen.getByRole("grid", { name: "Choose a Month" })).toBeDefined();
  act(() => standalone().querySelector<HTMLElement>('[data-month="2"]')!.focus());
  key("Escape");
  expect(screen.getByRole("grid", { name: "February 2026" })).toBeDefined();
  expect(focusedDay()).toBe("2026-02-18");
  // Moving within it keeps the focus following the calendar; once it has gone elsewhere on the page, a month changed
  // (by a press that doesn't focus) leaves the focus where it is.
  fireEvent.blur(day("2026-02-18"), { relatedTarget: day("2026-02-19") });
  cleanup();
  render(
    <>
      <DatePicker standalone label="Visit" defaultValue={FEBRUARY_10} {...WORDS} />
      <button type="button">Elsewhere</button>
    </>,
  );
  const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
  act(() => standalone().querySelector<HTMLElement>('[data-day="2026-02-10"]')!.focus());
  fireEvent.blur(document.activeElement!, { relatedTarget: elsewhere });
  act(() => elsewhere.focus());
  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(screen.getByRole("grid", { name: "March 2026" })).toBeDefined();
  expect(document.activeElement).toBe(elsewhere);
});

test("standalone, its hint and error describe it; an error colors it; disabled, nothing in it can be reached", () => {
  const { rerender } = render(
    <DatePicker standalone label="Visit" hint="Pick a day." error="Too late." aria-describedby="note" {...WORDS} />,
  );
  const box = standalone();
  expect(box.getAttribute("data-color")).toBe("error");
  expect(box.getAttribute("aria-invalid")).toBe("true");
  const described = box.getAttribute("aria-describedby")!.split(" ");
  expect(described[0]).toBe("note");
  expect(described.slice(1).map((id) => document.getElementById(id)!.textContent)).toEqual([
    "Pick a day.",
    "Too late.",
  ]);
  rerender(<DatePicker standalone label="Visit" disabled {...WORDS} />);
  expect(box.getAttribute("data-state")).toBe("disabled");
  expect(box.getAttribute("aria-disabled")).toBe("true");
  expect(box.hasAttribute("inert")).toBe(true);
  // A state passed wins.
  rerender(<DatePicker standalone label="Visit" state="active" {...WORDS} />);
  expect(box.getAttribute("data-state")).toBe("active");
  expect(box.hasAttribute("inert")).toBe(false);
});

test("standalone, it builds on Box: every base property reaches its box and wins; its panel part too, then its parts", () => {
  buildsOnBox(
    (base) => <DatePicker standalone label="Visit" {...WORDS} {...(base as object)} />,
    (container) => container.querySelector('[role="group"]')!,
  );
  buildsOnBox(
    (panel) => <DatePicker standalone label="Visit" {...WORDS} panel={panel} />,
    (container) => container.querySelector('[role="group"]')!,
  );
  render(
    <DatePicker standalone label="Visit" color="red" corner="circle" calendar={{ corner: "square" }} {...WORDS} />,
  );
  const calendar = standalone().querySelector("[data-calendar]")!;
  expect(calendar.getAttribute("data-color")).toBe("red");
  expect(calendar.getAttribute("data-style-corner")).toBe("square");
  cleanup();
  // Filled, what is inside takes the text on its fill.
  render(<DatePicker standalone label="Visit" variant="filled" color="red" defaultValue={FEBRUARY_10} {...WORDS} />);
  expect(standalone().getAttribute("data-background-color")).toBeNull();
  expect(screen.getByRole("button", { name: "Previous month" }).getAttribute("data-color")).toBe("inherit");
});

test("its rules check its parts once a date was chosen and it was left, live from then on", () => {
  checksRules<DateTimeParts>(
    (value, rules, color) => (
      <DatePicker label="Visit" locale="en" value={value} rules={rules} onChange={() => {}} color={color} {...WORDS} />
    ),
    { values: [{}, { year: 2026, month: 2, day: 14 }, FEBRUARY_10], right: (value) => value.day !== 14 },
  );
});

const RANGE = { selection: "range", startLabel: "Start", endLabel: "End" } as const;
const FEBRUARY = (day: number) => ({ year: 2026, month: 2, day });
/** A day's button, and its cell in the grid. */
const dayButton = (iso: string) => document.querySelector<HTMLElement>(`[data-day="${iso}"]`)!;
const dayCell = (iso: string) => dayButton(iso).closest("td")!;
const selectedDays = () => screen.queryAllByRole("gridcell", { selected: true }).map((cell) => cell.textContent);
const option = (group: HTMLElement, column: string, name: string) =>
  within(within(group).getByRole("listbox", { name: column })).getByRole("option", { name });

test("a range: the first pick sets its start, the second its end; its ends are filled, the days between tinted", () => {
  const change = vi.fn();
  render(<DatePicker standalone label="Stay" name="stay" today="2026-02-01" onChange={change} {...WORDS} {...RANGE} />);
  // Always one month.
  expect(screen.getAllByRole("grid")).toHaveLength(1);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("");
  expect(hidden("stay")).toBe("");
  fireEvent.click(dayButton("2026-02-10"));
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY_10, end: {} });
  expect(selectedDays()).toEqual(["10"]);
  expect(dayButton("2026-02-10").getAttribute("data-variant")).toBe("filled");
  expect(dayButton("2026-02-10").getAttribute("data-range")).toBe("start");
  expect(hidden("stay-start")).toBe("2026-02-10");
  expect(hidden("stay-end")).toBe("");
  // The whole range only once both ends are there.
  expect(hidden("stay")).toBe("");
  expect(status.textContent).toBe("Start: Tuesday, February 10, 2026.");
  fireEvent.click(dayButton("2026-02-13"));
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY_10, end: FEBRUARY(13) });
  expect(selectedDays()).toEqual(["10", "11", "12", "13"]);
  expect(dayButton("2026-02-13").getAttribute("data-range")).toBe("end");
  expect(dayButton("2026-02-13").getAttribute("data-variant")).toBe("filled");
  for (const iso of ["2026-02-11", "2026-02-12"]) {
    expect(dayButton(iso).getAttribute("data-range")).toBe("inside");
    expect(dayButton(iso).getAttribute("data-variant")).toBe("transparent");
    // The range's color's see-through tint.
    expect(dayButton(iso).getAttribute("data-background-color")).toBe("index");
  }
  expect(dayButton("2026-02-14").hasAttribute("data-range")).toBe(false);
  expect(dayButton("2026-02-14").hasAttribute("data-background-color")).toBe(false);
  expect(dayCell("2026-02-14").getAttribute("aria-selected")).toBe("false");
  expect(hidden("stay")).toBe("2026-02-10/2026-02-13");
  expect(hidden("stay-start-date")).toBe("2026-02-10");
  expect(hidden("stay-end-date")).toBe("2026-02-13");
  expect(document.querySelector('input[name="stay-date"]')).toBeNull();
  expect(document.querySelector('input[name="stay-start-time"]')).toBeNull();
  // The range is read out, and describes the calendar.
  expect(status.textContent).toBe("Start: Tuesday, February 10, 2026. End: Friday, February 13, 2026.");
  expect(screen.getByRole("grid").getAttribute("aria-describedby")).toBe(status.id);
  // Standalone, it stays; a third pick starts a new range.
  fireEvent.click(dayButton("2026-02-20"));
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY(20), end: {} });
  expect(selectedDays()).toEqual(["20"]);
  // The same day twice: a one-day range, both its ends.
  fireEvent.click(dayButton("2026-02-20"));
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY(20), end: FEBRUARY(20) });
  expect(dayButton("2026-02-20").getAttribute("data-range")).toBe("start end");
  expect(selectedDays()).toEqual(["20"]);
});

test("a range: a second pick before the start starts it there; hovering or moving after the start previews the range", () => {
  const change = vi.fn();
  render(
    <DatePicker
      standalone
      label="Stay"
      today="2026-02-01"
      defaultValue={{ start: FEBRUARY_10, end: {} }}
      onChange={change}
      {...WORDS}
      {...RANGE}
    />,
  );
  fireEvent.pointerEnter(dayButton("2026-02-12"));
  expect(dayButton("2026-02-11").getAttribute("data-range")).toBe("inside");
  expect(dayButton("2026-02-12").getAttribute("data-range")).toBe("end");
  expect(dayButton("2026-02-11").hasAttribute("data-preview")).toBe(true);
  expect(dayButton("2026-02-11").getAttribute("data-background-color")).toBe("index");
  // Only a preview: nothing chosen yet.
  expect(selectedDays()).toEqual(["10"]);
  fireEvent.pointerLeave(screen.getByRole("grid"));
  expect(dayButton("2026-02-11").hasAttribute("data-range")).toBe(false);
  // The keyboard previews too.
  act(() => dayButton("2026-02-10").focus());
  key("ArrowRight");
  key("ArrowRight");
  expect(dayButton("2026-02-11").getAttribute("data-range")).toBe("inside");
  // Before the start, there is nothing to preview.
  fireEvent.pointerEnter(dayButton("2026-02-05"));
  expect(dayButton("2026-02-08").hasAttribute("data-range")).toBe(false);
  fireEvent.click(dayButton("2026-02-05"));
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY(5), end: {} });
  fireEvent.click(dayButton("2026-02-07"));
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY(5), end: FEBRUARY(7) });
  // A whole range previews nothing more.
  fireEvent.pointerEnter(dayButton("2026-02-20"));
  expect(dayButton("2026-02-15").hasAttribute("data-range")).toBe(false);
  expect(dayButton("2026-02-06").hasAttribute("data-preview")).toBe(false);
});

test("a range in a field: Enter picks the start, then the end, which closes it; the field writes and reads both ends", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" name="visit" today="2026-02-10" onChange={change} {...WORDS} {...RANGE} />);
  open();
  expect(focusedDay()).toBe("2026-02-10");
  key("Enter");
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY_10, end: {} });
  // Open for the end.
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
  expect(field().value).toBe("02/10/2026");
  key("ArrowRight");
  key("ArrowRight");
  key("Enter");
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY_10, end: FEBRUARY(12) });
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(document.activeElement).toBe(field());
  expect(field().value).toBe("02/10/2026 – 02/12/2026");
  expect(screen.getByRole("status").textContent).toBe(
    "Start: Tuesday, February 10, 2026. End: Thursday, February 12, 2026.",
  );
  // Opened again, on its start.
  open();
  expect(focusedDay()).toBe("2026-02-10");
  key("Escape");
  // Typed: both ends, in the page's language or as ISO, a dash between them.
  type("02/20/2026 - 2026-02-25");
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY(20), end: FEBRUARY(25) });
  // The start alone.
  type("02/21/2026");
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY(21), end: {} });
  const calls = change.mock.calls.length;
  // Backwards, three parts, or a side that isn't a date: invalid, nothing changes.
  type("02/25/2026 – 02/20/2026");
  type("02/20/2026 – 02/21/2026 – 02/22/2026");
  type("02/20/2026 – soon");
  expect(change).toHaveBeenCalledTimes(calls);
  fireEvent.blur(field());
  expect(field().getAttribute("aria-invalid")).toBe("true");
  type("");
  expect(change).toHaveBeenLastCalledWith({ start: {}, end: {} });
  expect(field().value).toBe("");
});

test("disabled days can't be picked, and a range can't span one unless `spanDisabled`", () => {
  const change = vi.fn();
  const { rerender } = render(
    <DatePicker
      standalone
      label="Stay"
      today="2026-02-01"
      disabledDays={["2026-02-12"]}
      onChange={change}
      {...WORDS}
      {...RANGE}
    />,
  );
  expect(dayButton("2026-02-12").getAttribute("data-state")).toBe("disabled");
  fireEvent.click(dayButton("2026-02-12"));
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(dayButton("2026-02-10"));
  // No preview across it.
  fireEvent.pointerEnter(dayButton("2026-02-14"));
  expect(dayButton("2026-02-11").hasAttribute("data-range")).toBe(false);
  // Picked past it, the day starts a new range.
  fireEvent.click(dayButton("2026-02-14"));
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY(14), end: {} });
  rerender(
    <DatePicker
      standalone
      label="Stay"
      today="2026-02-01"
      disabledDays={(day) => day === "2026-02-12"}
      spanDisabled
      onChange={change}
      {...WORDS}
      {...RANGE}
    />,
  );
  fireEvent.click(dayButton("2026-02-10"));
  fireEvent.click(dayButton("2026-02-14"));
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY_10, end: FEBRUARY(14) });
  // Inside the range, still disabled.
  expect(dayButton("2026-02-12").getAttribute("data-range")).toBe("inside");
  expect(dayButton("2026-02-12").getAttribute("data-state")).toBe("disabled");
  // A single date takes disabled days too.
  cleanup();
  const single = vi.fn();
  render(
    <DatePicker
      standalone
      label="Day"
      today="2026-02-01"
      disabledDays={(day) => day.endsWith("-13")}
      onChange={single}
      {...WORDS}
    />,
  );
  fireEvent.click(dayButton("2026-02-13"));
  expect(single).not.toHaveBeenCalled();
  fireEvent.click(dayButton("2026-02-14"));
  expect(single).toHaveBeenLastCalledWith(FEBRUARY(14));
});

test("a range with a time: each end its own time, one clock for both; open for them; the form gets each end", () => {
  const change = vi.fn();
  render(
    <DatePicker label="Visit" name="visit" today="2026-02-01" onChange={change} {...WORDS} {...TIME} {...RANGE} />,
  );
  open();
  fireEvent.click(dayButton("2026-02-10"));
  fireEvent.click(dayButton("2026-02-12"));
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
  const time = screen.getByRole("group", { name: "Time" });
  const start = within(time).getByRole("group", { name: "Start" });
  const end = within(time).getByRole("group", { name: "End" });
  // Each end's time is captioned.
  expect(start.textContent).toMatch(/^Start/);
  expect(within(time).getAllByRole("switch")).toHaveLength(1);
  fireEvent.click(option(start, "Hour", "09"));
  expect(change).toHaveBeenLastCalledWith({ start: { ...FEBRUARY_10, hour: 9, minute: 0 }, end: FEBRUARY(12) });
  fireEvent.click(option(end, "Minute", "30"));
  expect(change).toHaveBeenLastCalledWith({
    start: { ...FEBRUARY_10, hour: 9, minute: 0 },
    end: { ...FEBRUARY(12), hour: 0, minute: 30 },
  });
  expect(field().value).toBe("02/10/2026, 09:00 – 02/12/2026, 00:30");
  expect(hidden("visit")).toBe("2026-02-10T09:00:00/2026-02-12T00:30:00");
  expect(hidden("visit-start")).toBe("2026-02-10T09:00:00");
  expect(hidden("visit-start-time")).toBe("09:00:00");
  expect(hidden("visit-end-date")).toBe("2026-02-12");
  expect(hidden("visit-end-time")).toBe("00:30:00");
  expect(screen.getByRole("status").textContent).toBe(
    "Start: Tuesday, February 10, 2026 at 09:00. End: Thursday, February 12, 2026 at 00:30.",
  );
  // The 12-hour clock: each end its morning or afternoon.
  fireEvent.click(within(time).getByRole("switch"));
  fireEvent.click(option(end, "Morning or Afternoon", "PM"));
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ end: { ...FEBRUARY(12), hour: 12, minute: 30 } }));
  fireEvent.click(option(end, "Hour", "03"));
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ end: { ...FEBRUARY(12), hour: 15, minute: 30 } }));
  // A new start keeps each end's time.
  fireEvent.click(dayButton("2026-02-20"));
  expect(change).toHaveBeenLastCalledWith({
    start: { ...FEBRUARY(20), hour: 9, minute: 0 },
    end: { hour: 15, minute: 30 },
  });
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
});

test("a time range without days, on a zone: both ends on it, typed or chosen", () => {
  deviceZone("Europe/Lisbon");
  const change = vi.fn();
  render(<DatePicker label="Visit" name="visit" date={false} onChange={change} {...TIME} {...ZONE} {...RANGE} />);
  open();
  expect(screen.queryByRole("grid")).toBeNull();
  fireEvent.click(option(screen.getByRole("group", { name: "Start" }), "Hour", "14"));
  fireEvent.click(option(screen.getByRole("group", { name: "End" }), "Hour", "16"));
  const lisbon = { utcTimeZone: "Europe/Lisbon" };
  expect(change).toHaveBeenLastCalledWith({
    start: { hour: 14, minute: 0, ...lisbon },
    end: { hour: 16, minute: 0, ...lisbon },
  });
  expect(field().value).toBe("14:00 – 16:00");
  expect(hidden("visit")).toBe("14:00:00[Europe/Lisbon]/16:00:00[Europe/Lisbon]");
  expect(hidden("visit-time-zone")).toBe("Europe/Lisbon");
  expect(hidden("visit-end-time")).toBe("16:00:00");
  expect(document.querySelector('input[name="visit-start-date"]')).toBeNull();
  expect(screen.getByRole("status").textContent).toMatch(/^Start: 14:00.* End: 16:00/);
  // A time range may cross midnight: the end before the start is taken.
  type("22:00 – 06:15");
  expect(change).toHaveBeenLastCalledWith({
    start: { hour: 22, minute: 0, ...lisbon },
    end: { hour: 6, minute: 15, ...lisbon },
  });
  // A zone chosen is both ends' zone.
  const zone = screen.getByRole("combobox", { name: "Time Zone" });
  fireEvent.focus(zone);
  fireEvent.change(zone, { target: { value: "tokyo" } });
  fireEvent.click(screen.getByRole("option", { name: /^Tokyo — Asia\/Tokyo/ }));
  expect(change).toHaveBeenLastCalledWith({
    start: { hour: 22, minute: 0, utcTimeZone: "Asia/Tokyo" },
    end: { hour: 6, minute: 15, utcTimeZone: "Asia/Tokyo" },
  });
  // Emptied, only the zone stays.
  type("");
  expect(change).toHaveBeenLastCalledWith({ start: { utcTimeZone: "Asia/Tokyo" }, end: { utcTimeZone: "Asia/Tokyo" } });
});

test("a controlled range shows what it is given; changes go out through onChange", () => {
  const change = vi.fn();
  const draw = (value: { start: DateTimeParts; end: DateTimeParts }) => (
    <DatePicker standalone label="Stay" today="2026-02-01" value={value} onChange={change} {...WORDS} {...RANGE} />
  );
  const { rerender } = render(draw({ start: FEBRUARY_10, end: FEBRUARY(11) }));
  fireEvent.click(dayButton("2026-02-20"));
  expect(change).toHaveBeenLastCalledWith({ start: FEBRUARY(20), end: {} });
  expect(selectedDays()).toEqual(["10", "11"]);
  rerender(draw({ start: FEBRUARY(20), end: FEBRUARY(21) }));
  expect(selectedDays()).toEqual(["20", "21"]);
});

test("its range parts take the day's look, then their own; in a filled picker, the fill's text color", () => {
  const value = { start: FEBRUARY_10, end: FEBRUARY(12) };
  render(
    <DatePicker
      standalone
      label="Stay"
      color="red"
      today="2026-02-01"
      defaultValue={value}
      day={{ corner: "square" }}
      rangeBoundaryDay={{ variant: "outlined" }}
      rangeInsideDay={{ backgroundColor: "green" }}
      {...WORDS}
      {...RANGE}
    />,
  );
  expect(dayButton("2026-02-10").getAttribute("data-variant")).toBe("outlined");
  expect(dayButton("2026-02-10").getAttribute("data-style-corner")).toBe("square");
  expect(dayButton("2026-02-10").getAttribute("data-color")).toBe("red");
  expect(dayButton("2026-02-11").getAttribute("data-background-color")).toBe("green");
  expect(dayButton("2026-02-11").getAttribute("data-style-corner")).toBe("square");
  cleanup();
  render(
    <DatePicker
      standalone
      label="Stay"
      variant="filled"
      color="red"
      today="2026-02-01"
      defaultValue={value}
      {...WORDS}
      {...RANGE}
    />,
  );
  expect(dayButton("2026-02-10").getAttribute("data-color")).toBe("inherit");
  expect(dayButton("2026-02-11").getAttribute("data-background-color")).toBe("inherit");
});

test("its range parts build on Box", () => {
  const value = { start: FEBRUARY_10, end: FEBRUARY(12) };
  const RANGE_PICKER = {
    label: "Stay",
    standalone: true,
    today: "2026-02-01",
    defaultValue: value,
    ...WORDS,
    ...RANGE,
  };
  buildsOnBox(
    (base) => <DatePicker {...RANGE_PICKER} rangeBoundaryDay={base} />,
    (container) => container.querySelector('[data-range="end"]')!,
    BUTTON,
  );
  buildsOnBox(
    (base) => <DatePicker {...RANGE_PICKER} rangeInsideDay={base} />,
    (container) => container.querySelector('[data-range="inside"]')!,
    BUTTON,
  );
});

test("its rules check the range", () => {
  checksRules<{ start: DateTimeParts; end: DateTimeParts }>(
    (value, rules, color) => (
      <DatePicker label="Visit" value={value} rules={rules} onChange={() => {}} color={color} {...WORDS} {...RANGE} />
    ),
    {
      values: [
        { start: {}, end: {} },
        { start: FEBRUARY_10, end: FEBRUARY(14) },
        { start: FEBRUARY_10, end: FEBRUARY(12) },
      ],
      right: (value) => value.end.day !== 14,
    },
  );
});

test("the month arrows point to the start and the end, which the icons turn with the reading direction", () => {
  render(<DatePicker label="Visit" defaultValue={FEBRUARY_10} locale="en" {...WORDS} />);
  open();
  const drawn = (name: "chevron-start" | "chevron-end") => render(<Icon name={name} />).container.innerHTML;
  expect(screen.getByRole("button", { name: "Previous month" }).querySelector("svg")!.outerHTML).toBe(
    drawn("chevron-start"),
  );
  expect(screen.getByRole("button", { name: "Next month" }).querySelector("svg")!.outerHTML).toBe(drawn("chevron-end"));
});

test("a range on one day: an end time before the start is refused, and those times are disabled in the end's columns", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" today="2026-02-01" onChange={change} {...WORDS} {...TIME} {...RANGE} />);
  open();
  fireEvent.click(dayButton("2026-02-10"));
  fireEvent.click(dayButton("2026-02-10"));
  const time = screen.getByRole("group", { name: "Time" });
  const start = within(time).getByRole("group", { name: "Start" });
  const end = within(time).getByRole("group", { name: "End" });
  fireEvent.click(option(start, "Hour", "09"));
  fireEvent.click(option(start, "Minute", "30"));
  // Before the start's hour: disabled, and a press does nothing.
  expect(option(end, "Hour", "08").getAttribute("data-state")).toBe("disabled");
  expect(option(end, "Hour", "09").getAttribute("data-state")).not.toBe("disabled");
  change.mockClear();
  fireEvent.click(option(end, "Hour", "08"));
  expect(change).not.toHaveBeenCalled();
  // The start's hour: never earlier than the start, its minutes before it disabled.
  fireEvent.click(option(end, "Hour", "09"));
  expect(change).toHaveBeenLastCalledWith({
    start: { ...FEBRUARY_10, hour: 9, minute: 30 },
    end: { ...FEBRUARY_10, hour: 9, minute: 30 },
  });
  expect(option(end, "Minute", "15").getAttribute("data-state")).toBe("disabled");
  expect(option(end, "Minute", "45").getAttribute("data-state")).not.toBe("disabled");
  // The keyboard skips what is disabled: up from 09 stays (08 and before are before the start).
  act(() => option(end, "Hour", "09").focus());
  key("ArrowUp");
  expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ end: { ...FEBRUARY_10, hour: 9, minute: 30 } }));
  // The start moved past the end: the end follows it.
  fireEvent.click(option(start, "Hour", "11"));
  expect(change).toHaveBeenLastCalledWith({
    start: { ...FEBRUARY_10, hour: 11, minute: 30 },
    end: { ...FEBRUARY_10, hour: 11, minute: 30 },
  });
  // The 12-hour clock: the morning is before an afternoon start.
  fireEvent.click(option(start, "Hour", "14"));
  fireEvent.click(within(time).getByRole("switch"));
  expect(option(end, "Morning or Afternoon", "AM").getAttribute("data-state")).toBe("disabled");
  // Typed, an end before the start on the same day is invalid: nothing changes.
  change.mockClear();
  type("02/10/2026, 10:00 AM – 02/10/2026, 09:00 AM");
  expect(change).not.toHaveBeenCalled();
  type("02/10/2026, 09:00 AM – 02/10/2026, 10:00 AM");
  expect(change).toHaveBeenCalledTimes(1);
  // Other days are free: an end on a later day takes any time.
  cleanup();
  render(
    <DatePicker
      label="Visit"
      today="2026-02-01"
      defaultValue={{ start: { ...FEBRUARY_10, hour: 9, minute: 30 }, end: { ...FEBRUARY(11), hour: 9, minute: 0 } }}
      {...WORDS}
      {...TIME}
      {...RANGE}
    />,
  );
  open();
  const later = within(screen.getByRole("group", { name: "Time" })).getByRole("group", { name: "End" });
  expect(option(later, "Hour", "08").getAttribute("data-state")).not.toBe("disabled");
});

test("a range on one day with seconds: the end's seconds before the start's are disabled; left behind, it takes them", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" today="2026-02-01" seconds onChange={change} {...WORDS} {...TIME} {...RANGE} />);
  open();
  fireEvent.click(dayButton("2026-02-10"));
  fireEvent.click(dayButton("2026-02-10"));
  const time = screen.getByRole("group", { name: "Time" });
  const start = within(time).getByRole("group", { name: "Start" });
  const end = within(time).getByRole("group", { name: "End" });
  // An end time before the start has one: anything goes.
  fireEvent.click(option(end, "Second", "30"));
  fireEvent.click(option(start, "Second", "20"));
  expect(option(end, "Second", "10").getAttribute("data-state")).toBe("disabled");
  // The start moved past the end: the end takes the start's time, its seconds too.
  fireEvent.click(option(start, "Second", "40"));
  expect(change).toHaveBeenLastCalledWith({
    start: { ...FEBRUARY_10, hour: 0, minute: 0, second: 40 },
    end: { ...FEBRUARY_10, hour: 0, minute: 0, second: 40 },
  });
});
