import { join } from "node:path";
import { compile } from "sass";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { DatePicker } from "@sharadox/graphical-user-interface-web-library/date-picker";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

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
const ZONE = { timeZone: true, timeZoneLabel: "Time Zone", timeZoneEmpty: "No time zone found." } as const;
const FEBRUARY_10 = { year: 2026, month: 2, day: 10 };
const field = () => screen.getByRole("button", { name: /Visit/ });
const open = () => fireEvent.click(field());
const key = (name: string, options: object = {}) =>
  fireEvent.keyDown(document.activeElement!, { key: name, ...options });
const focusedDay = () => (document.activeElement as HTMLElement).getAttribute("data-day");
/** The device's zone, for the tests that need one. */
const deviceZone = (timeZone: string) =>
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    timeZone,
  } as Intl.ResolvedDateTimeFormatOptions);

test("a field showing the day in the page's language; the calendar opens on it", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" name="visit" defaultValue={FEBRUARY_10} locale="en" onChange={change} {...WORDS} />);
  expect(field().textContent).toContain("February 10, 2026");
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
  expect(field().textContent).toContain("February 12, 2026");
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
  expect(field().textContent).toContain("Choose a day");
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
  expect(field().textContent).toContain("Choose a day");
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
  expect(field().textContent).toContain("February 12, 2026 at 14:35");
  expect((document.querySelector('input[name="visit"]') as HTMLInputElement).value).toBe("2026-02-12T14:35:00");
  expect((document.querySelector('input[name="visit-time"]') as HTMLInputElement).value).toBe("14:35:00");
});

test("a time alone: no calendar, the columns with the keyboard, typed digits jump", () => {
  vi.useFakeTimers({ now: new Date("2026-02-10T12:00:00Z") });
  const change = vi.fn();
  render(<DatePicker label="Visit" date={false} name="visit" onChange={change} placeholder="--:--" {...TIME} />);
  expect(field().textContent).toContain("--:--");
  expect(field().closest("[data-field]")!.querySelector('[data-section="suffix"] svg')).not.toBeNull();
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
  expect(field().textContent).toContain("08:00");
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
  expect(field().textContent).toMatch(/9:00:00\sAM/);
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
  expect(field().textContent).toContain("July 15, 2026 at 12:00, Lisbon (UTC+01:00)");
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
  expect(field().textContent).toContain("Sao Paulo (UTC-03:00)");
  // The combobox's Escape closes its list, not the picker.
  fireEvent.change(zone, { target: { value: "zzz" } });
  expect(screen.getByText("No time zone found.")).toBeDefined();
  fireEvent.keyDown(zone, { key: "Escape" });
  expect(screen.getByRole("dialog")).toBeDefined();
  fireEvent.keyDown(zone, { key: "Escape" });
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
});

test("a time zone alone; a time and zone without a date", () => {
  deviceZone("Asia/Tokyo");
  const { unmount } = render(<DatePicker label="Visit" date={false} name="visit" {...ZONE} />);
  expect(field().textContent).toContain("Tokyo (UTC+09:00)");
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
  expect(field().textContent).toContain("08:30, UTC (UTC+00:00)");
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

test("its own display options replace the default words", () => {
  render(
    <DatePicker
      label="Visit"
      defaultValue={{ ...FEBRUARY_10, hour: 9, minute: 0, utcTimeZone: "Europe/Lisbon" }}
      display={{ dateStyle: "short", timeZoneName: "shortOffset" }}
      {...WORDS}
      {...TIME}
      {...ZONE}
    />,
  );
  expect(field().textContent).toMatch(/^2\/10\/26, 09:00 GMT(\+0)?$/);
});

test("the panel follows its button's look; the button is active while it is open; the panel is in the index state", () => {
  render(<DatePicker label="Visit" defaultValue={FEBRUARY_10} variant="filled" color="red" {...WORDS} {...TIME} />);
  const box = field().closest("[data-field]")!;
  expect(box.getAttribute("data-state")).toBe("index");
  open();
  expect(box.getAttribute("data-state")).toBe("active");
  const panel = screen.getByRole("dialog");
  expect(panel.getAttribute("data-variant")).toBe("filled");
  expect(panel.getAttribute("data-color")).toBe("red");
  expect(panel.getAttribute("data-state")).toBe("index");
  // Filled: no glass background of its own over the fill.
  expect(panel.className).not.toMatch("frosted");
  // Inside a fill, everything takes the fill's text color, so it shows.
  for (const button of [
    screen.getByRole("button", { name: "Previous month" }),
    screen.getByRole("button", { name: /Choose a Month/ }),
    panel.querySelector('[data-day="2026-02-10"]')!,
    screen.getAllByRole("option")[0]!,
  ])
    expect(button.getAttribute("data-color")).toBe("inherit");
  fireEvent.click(field());
  expect(box.getAttribute("data-state")).toBe("index");
});

test("the panel's own properties win over its button's look", () => {
  render(
    <DatePicker label="Visit" variant="filled" color="red" panel={{ variant: "outlined", color: "blue" }} {...WORDS} />,
  );
  open();
  const panel = screen.getByRole("dialog");
  expect(panel.getAttribute("data-variant")).toBe("outlined");
  expect(panel.getAttribute("data-color")).toBe("blue");
  expect(panel.className).toMatch("frosted");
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
  const box = field().closest("[data-field]")!;
  open();
  const panel = screen.getByRole("dialog");
  expect(panel.className).toMatch("frosted");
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

test("its style: the hand cursor on chosen buttons, one pixel between days and months, glass, text sizes", () => {
  const css = sheet();
  expect(css).toMatch(/\.choice\[data-state=["']?active["']?\][^{]*\{[^}]*cursor: pointer/);
  expect(css).toMatch(/\.grid \{[^}]*border-spacing: 1px/);
  expect(css).toMatch(/\.cell \{[^}]*padding: 0/);
  expect(css).toMatch(/\.selector:not\(\[data-gap\]\)[^{]*\{[^}]*gap: 1px/);
  expect(css).toMatch(
    /\.panel \{[^}]*-webkit-backdrop-filter: blur\(var\(--glass-blur\)\);[^}]*backdrop-filter: blur\(var\(--glass-blur\)\)/,
  );
  expect(css).not.toMatch(/\.panel \{[^}]*background:/);
  expect(css).toMatch(/\.frosted \{[^}]*background: rgb\(var\(--background-color-rgb\) ?\/ ?90%\)/);
  expect(css).toMatch(/presence-in/);
  expect(fontSizes(compiledStyle("date-picker"), ".weekday")).toEqual(["var(--current-font-size)"]);
  // Its button fills the field box to its edge: no padding of its own to beat the box's filling.
  expect(css).toMatch(/\.button\) \{/);
  expect(css).not.toMatch(/\.button\) \{[^}]*padding/);
});

test("disabled, an error and any look", () => {
  render(<DatePicker label="Visit" disabled error="Pick a day." color="blue" state="hover" {...WORDS} />);
  const button = field() as HTMLButtonElement;
  expect(button.disabled).toBe(true);
  expect(button.getAttribute("aria-invalid")).toBe("true");
  const box = button.closest("[data-field]")!;
  expect(box.getAttribute("data-color")).toBe("blue");
  // A state passed wins over disabled's.
  expect(box.getAttribute("data-state")).toBe("hover");
});

test("disabled alone shows as disabled", () => {
  render(<DatePicker label="Visit" disabled {...WORDS} />);
  expect(field().closest("[data-field]")!.getAttribute("data-state")).toBe("disabled");
});

test("a second press on the field closes it; an error alone turns it to the error color", () => {
  render(<DatePicker label="Visit" error="Pick a day." today="2026-02-20" {...WORDS} />);
  expect(field().closest("[data-field]")!.getAttribute("data-color")).toBe("error");
  open();
  // The panel doesn't take the error's color.
  expect(screen.getByRole("dialog").getAttribute("data-color")).toBe("index");
  open();
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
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
    // Aria attributes go to its button, which a screen reader reads.
    { without: ["aria-describedby"] },
  );
});

test("aria attributes go to its button, the description joined with its hint's; the field box keeps none", () => {
  render(<DatePicker label="Visit" {...WORDS} hint="Help." aria-describedby="note" aria-required="true" />);
  const button = screen.getByRole("button", { name: "Visit" });
  expect(button.getAttribute("aria-describedby")!.split(" ")).toEqual(["note", expect.stringMatching(/-hint$/)]);
  expect(button.getAttribute("aria-required")).toBe("true");
  expect(button.getAttribute("aria-haspopup")).toBe("dialog");
  expect(button.closest("[data-field]")!.hasAttribute("aria-describedby")).toBe(false);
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
  buildsOnBox((base) => <DatePicker {...PICKER} panel={base} />, opened('[role="dialog"]'));
  const { container } = render(<DatePicker {...PICKER} color="blue" corner="circle" panel={{ corner: "square" }} />);
  const panel = opened('[role="dialog"]')(container);
  expect(panel.getAttribute("data-color")).toBe("blue");
  expect(panel.getAttribute("data-style-corner")).toBe("square");
  expect(panel.getAttribute("role")).toBe("dialog");
});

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
    (container) => opened('[role="combobox"]')(container).closest("[data-field]")!,
    { without: ["aria-describedby"] },
  );
});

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
  open();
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

test("the field box follows the pointer with the hand cursor; its layout boxes are enabled by default", () => {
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
