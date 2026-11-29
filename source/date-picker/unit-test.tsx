import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { DatePicker, monthDays, parseDay, formatDay } from "@sharadox/graphical-user-interface-web-library/date-picker";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);
// Closed: gone, or leaving the way it came (it goes when its animation ends).
const gone = (element: Element | null) => element === null || element.hasAttribute("data-leaving");
const WORDS = { previousLabel: "Previous month", nextLabel: "Next month" };

test("days as yyyy-mm-dd, read and written without time zones", () => {
  expect(formatDay(parseDay("2026-02-28")!)).toBe("2026-02-28");
  expect(parseDay("2026-13-01")).toBeUndefined();
  expect(parseDay("nonsense")).toBeUndefined();
  expect(parseDay(undefined)).toBeUndefined();
});

test("a month's grid: whole weeks from the chosen first day, with the days of the months around it", () => {
  const weeks = monthDays(2026, 1, 1); // February 2026, weeks from Monday
  expect(weeks[0]![0]).toBe("2026-01-26");
  expect(weeks[0]![6]).toBe("2026-02-01");
  expect(weeks.at(-1)![6]).toBe("2026-03-01");
  expect(monthDays(2026, 1, 0)[0]![0]).toBe("2026-02-01"); // from Sunday
});

test("a field showing the day in the page's language; the calendar opens on it", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" name="visit" defaultValue="2026-02-10" locale="en" onChange={change} {...WORDS} />);
  const field = screen.getByRole("button", { name: /Visit/ });
  expect(field.textContent).toContain("February 10, 2026");
  expect((document.querySelector('input[name="visit"]') as HTMLInputElement).value).toBe("2026-02-10");
  fireEvent.click(field);
  const calendar = screen.getByRole("dialog", { name: "Visit" });
  expect(calendar.textContent).toContain("February 2026");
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
  expect(change).toHaveBeenLastCalledWith("2026-02-12");
  expect(field.textContent).toContain("February 12, 2026");
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
});

test("the keyboard moves by day, week and month; Enter chooses, Escape closes", () => {
  const change = vi.fn();
  render(<DatePicker label="Visit" defaultValue="2026-02-10" locale="en" onChange={change} {...WORDS} />);
  fireEvent.click(screen.getByRole("button", { name: /Visit/ }));
  const focused = () => (document.activeElement as HTMLElement).getAttribute("data-day");
  const key = (name: string) => fireEvent.keyDown(document.activeElement!, { key: name });
  key("ArrowRight");
  expect(focused()).toBe("2026-02-11");
  key("ArrowDown");
  expect(focused()).toBe("2026-02-18");
  key("ArrowLeft");
  key("ArrowUp");
  expect(focused()).toBe("2026-02-10");
  key("Home");
  expect(focused()).toBe("2026-02-09");
  key("End");
  expect(focused()).toBe("2026-02-15");
  key("PageDown");
  expect(focused()).toBe("2026-03-15");
  expect(screen.getByRole("dialog").textContent).toContain("March 2026");
  key("PageUp");
  key("PageUp");
  expect(focused()).toBe("2026-01-15");
  key("x");
  key("Enter");
  expect(change).toHaveBeenLastCalledWith("2026-01-15");
  fireEvent.click(screen.getByRole("button", { name: /Visit/ }));
  key("Escape");
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
});

test("the arrows change month; days outside the limits can't be chosen; a press outside closes", () => {
  const change = vi.fn();
  render(
    <DatePicker
      label="Visit"
      value=""
      placeholder="Choose a day"
      min="2026-02-05"
      max="2026-03-10"
      locale="pt-PT"
      onChange={change}
      {...WORDS}
      today="2026-02-20"
    />,
  );
  const field = screen.getByRole("button", { name: /Visit/ });
  expect(field.textContent).toContain("Choose a day");
  fireEvent.click(field);
  expect(document.activeElement!.getAttribute("data-day")).toBe("2026-02-20");
  expect(screen.getByRole("dialog").textContent).toContain("fevereiro de 2026");
  const early = screen.getByRole("button", { name: /, 4 de fevereiro de 2026/ });
  expect(early.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(early);
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(screen.getByRole("dialog").textContent).toContain("março de 2026");
  expect((screen.getByRole("button", { name: "Next month" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
  expect((screen.getByRole("button", { name: "Previous month" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.keyDown(document.activeElement!, { key: "Enter" });
  expect(change).toHaveBeenLastCalledWith("2026-02-20");
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  fireEvent.click(field);
  // A day outside the limits isn't chosen, by key or by click.
  fireEvent.keyDown(document.activeElement!, { key: "PageUp" });
  expect(document.activeElement!.getAttribute("data-day")).toBe("2026-01-20");
  fireEvent.keyDown(document.activeElement!, { key: "Enter" });
  expect(change).toHaveBeenCalledOnce();
  fireEvent.pointerDown(screen.getByRole("dialog"));
  expect(screen.getByRole("dialog")).toBeDefined();
  fireEvent.pointerDown(document.body);
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(field.textContent).toContain("Choose a day");
});

test("the chosen day keeps the others' variant and is active over their state; pressed again, it chooses and closes", () => {
  const change = vi.fn();
  render(
    <DatePicker
      label="Visit"
      defaultValue="2026-02-10"
      onChange={change}
      {...WORDS}
      today="2026-02-20"
      day={{ variant: "outlined", state: "hover" }}
    />,
  );
  const field = screen.getByRole("button", { name: /Visit/ });
  fireEvent.click(field);
  const chosen = screen.getByRole("gridcell", { selected: true }).querySelector("button")!;
  const other = screen.getByRole("button", { name: /February 12, 2026/ });
  expect(chosen.getAttribute("data-variant")).toBe("outlined");
  expect(chosen.getAttribute("data-state")).toBe("active");
  expect(other.getAttribute("data-variant")).toBe("outlined");
  expect(other.getAttribute("data-state")).toBe("hover");
  expect(document.activeElement).toBe(chosen);
  fireEvent.click(chosen);
  expect(change).toHaveBeenLastCalledWith("2026-02-10");
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(document.activeElement).toBe(field);
});

test("by default its field box, calendar, month buttons and days are outlined, index and medium; the chosen day active", () => {
  render(<DatePicker label="Visit" defaultValue="2026-02-10" {...WORDS} today="2026-02-20" />);
  const field = screen.getByRole("button", { name: /Visit/ });
  expect(field.closest("[data-field]")!.getAttribute("data-state")).toBe("index");
  fireEvent.click(field);
  const chosen = screen.getByRole("gridcell", { selected: true }).querySelector("button")!;
  expect(chosen.getAttribute("data-state")).toBe("active");
  const days = screen.getAllByRole("gridcell").map((cell) => cell.querySelector("button")!);
  // A day of the month around it is like any other.
  expect(days.some((day) => day.closest("[data-outside]"))).toBe(true);
  expect(days.find((day) => day !== chosen && !day.closest("[data-outside]"))!.getAttribute("data-state")).toBe(
    "index",
  );
  for (const box of [
    field.closest("[data-field]")!,
    screen.getByRole("dialog"),
    screen.getByRole("button", { name: "Previous month" }),
    screen.getByRole("button", { name: "Next month" }),
    ...days,
  ]) {
    expect(box.getAttribute("data-variant")).toBe("outlined");
    expect(box.getAttribute("data-color")).toBe("index");
    expect(box.getAttribute("data-size")).toBe("medium");
    expect(box.hasAttribute("data-style-corner")).toBe(false);
    expect(box.hasAttribute("data-style-line")).toBe(false);
  }
  // The month's row is layout: no look of its own.
  expect(screen.getByRole("dialog").firstElementChild!.hasAttribute("data-variant")).toBe(false);
});

test("a chosen day outside the limits shows as disabled, not active", () => {
  render(<DatePicker label="Visit" value="2026-02-10" min="2026-02-15" {...WORDS} today="2026-02-20" />);
  fireEvent.click(screen.getByRole("button", { name: /Visit/ }));
  const chosen = screen.getByRole("gridcell", { selected: true }).querySelector("button")!;
  expect(chosen.getAttribute("data-state")).toBe("disabled");
});

test("the chosen day keeps the hand cursor: pressing it again chooses it and closes", () => {
  const sheet = compile(join(process.cwd(), "source/date-picker/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.day\[data-state=["']?active["']?\][^{]*\{[^}]*cursor: pointer/);
});

test("disabled, an error and any look", () => {
  render(<DatePicker label="Visit" disabled error="Pick a day." color="blue" state="hover" {...WORDS} />);
  const field = screen.getByRole("button", { name: /Visit/ }) as HTMLButtonElement;
  expect(field.disabled).toBe(true);
  expect(field.getAttribute("aria-invalid")).toBe("true");
  const box = field.closest("[data-field]")!;
  expect(box.getAttribute("data-color")).toBe("blue");
  expect(box.getAttribute("data-state")).toBe("hover");
});

test("a second press on the field closes it; an error alone turns it to the error color", () => {
  render(<DatePicker label="Visit" error="Pick a day." today="2026-02-20" {...WORDS} />);
  const field = screen.getByRole("button", { name: /Visit/ });
  expect(field.closest("[data-field]")!.getAttribute("data-color")).toBe("error");
  fireEvent.click(field);
  fireEvent.click(field);
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
});

test("disabled alone shows as disabled", () => {
  render(<DatePicker label="Visit" disabled {...WORDS} />);
  expect(screen.getByRole("button", { name: /Visit/ }).closest("[data-field]")!.getAttribute("data-state")).toBe(
    "disabled",
  );
});

test("its own background is glass", () => {
  const sheet = compile(join(process.cwd(), "source/date-picker/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /\.calendar \{[^}]*-webkit-backdrop-filter: blur\(var\(--glass-blur\)\);[^}]*backdrop-filter: blur\(var\(--glass-blur\)\)/,
  );
  // Its nearly opaque background is a default: a passed variant shows its own.
  expect(sheet).not.toMatch(/\.calendar \{[^}]*background:/);
  expect(sheet).toMatch(/\.frosted \{[^}]*background: rgb\(var\(--background-color-rgb\) ?\/ ?90%\)/);
});

test("a variant passed to its calendar shows, in place of the glass background", () => {
  const { container, unmount } = render(<DatePicker label="Visit" {...WORDS} variant="filled" />);
  fireEvent.click(screen.getByRole("button", { name: /Visit/ }));
  expect(container.querySelector('[role="dialog"]')!.className).toMatch("frosted");
  unmount();
  const again = render(<DatePicker label="Visit" {...WORDS} calendar={{ variant: "filled" }} />);
  fireEvent.click(screen.getByRole("button", { name: /Visit/ }));
  const calendar = again.container.querySelector('[role="dialog"]')!;
  expect(calendar.className).not.toMatch("frosted");
  expect(calendar.getAttribute("data-variant")).toBe("filled");
});

test("takes glass, glow and an icon, and a prefix of its own", () => {
  render(
    <DatePicker label="Day" previousLabel="Previous" nextLabel="Next" glass={false} glow icon="calendar" prefix="#" />,
  );
  const field = screen.getByRole("button", { name: /Day/ }).closest("[data-field]")!;
  expect(field.getAttribute("data-glass")).toBe("false");
  expect(field.nextElementSibling!.hasAttribute("data-glow")).toBe(true);
  expect(field.querySelector('[data-section="content"] > svg')).not.toBeNull();
  expect(field.querySelector('[data-section="prefix"]')!.textContent).toBe("#");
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
  expect(button.closest("[data-field]")!.hasAttribute("aria-describedby")).toBe(false);
});

// Opens the calendar, then picks one of its parts out.
const opened = (selector: string) => (container: HTMLElement) => {
  fireEvent.click(container.querySelector('[aria-haspopup="dialog"]')!);
  return container.querySelector(selector)!;
};
const DAY = '[data-day="2026-02-10"]';
const PICKER = { label: "Visit", defaultValue: "2026-02-10", today: "2026-02-20", ...WORDS };

test("its calendar builds on Box: the field's look first, then its own, which win", () => {
  buildsOnBox((base) => <DatePicker {...PICKER} calendar={base} />, opened('[role="dialog"]'));
  const { container } = render(<DatePicker {...PICKER} color="blue" corner="circle" calendar={{ corner: "square" }} />);
  const calendar = opened('[role="dialog"]')(container);
  expect(calendar.getAttribute("data-color")).toBe("blue");
  expect(calendar.getAttribute("data-style-corner")).toBe("square");
  expect(calendar.getAttribute("role")).toBe("dialog");
});

test("its month navigation builds on Box", () => {
  buildsOnBox(
    (base) => <DatePicker {...PICKER} navigation={base} />,
    // The box around the month buttons (with sections, they sit in its content).
    (container) => opened('[aria-label="Previous month"]')(container).parentElement!.closest("[data-justify]")!,
  );
});

test("its month buttons build on Box; they stay buttons", () => {
  for (const [part, name] of [
    ["previousMonthButton", "Previous month"],
    ["nextMonthButton", "Next month"],
  ] as const)
    buildsOnBox(
      (base) => <DatePicker {...PICKER} {...{ [part]: base }} />,
      opened(`[aria-label="${name}"]`),
      // A month button changes the month when pressed and takes the focus: it stays a button.
      { without: ["as"] },
    );
});

test("each day builds on Box; it stays a button", () => {
  buildsOnBox(
    (base) => <DatePicker {...PICKER} day={base} />,
    opened(DAY),
    // A day is pressed and moved to with the arrow keys: it stays a button.
    { without: ["as"] },
  );
  const { container } = render(
    <DatePicker {...PICKER} color="blue" calendar={{ corner: "square" }} day={{ line: "dotted" }} />,
  );
  const day = opened(DAY)(container);
  expect(day.getAttribute("data-color")).toBe("blue");
  expect(day.getAttribute("data-style-corner")).toBe("square");
  expect(day.getAttribute("data-style-line")).toBe("dotted");
});

test("its calendar comes in with a fade and leaves the same way, backwards", () => {
  render(<DatePicker label="Day" previousLabel="Previous" nextLabel="Next" />);
  fireEvent.click(screen.getByRole("button", { name: /Day/ }));
  const calendar = screen.getByRole("dialog");
  fireEvent.click(screen.getByRole("button", { name: /Day/ }));
  expect(calendar.hasAttribute("data-leaving")).toBe(true);
  fireEvent.animationEnd(calendar);
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(
    compile(join(process.cwd(), "source/date-picker/index.module.scss"), { loadPaths: [join(process.cwd(), "source")] })
      .css,
  ).toMatch(/presence-in/);
});

test("its month buttons' and days' own handlers join the caller's; a prevented click does nothing", () => {
  const previous = vi.fn();
  const next = vi.fn();
  const click = vi.fn();
  const key = vi.fn();
  const change = vi.fn();
  const { container, unmount } = render(
    <DatePicker
      {...PICKER}
      onChange={change}
      previousMonthButton={{ onClick: previous }}
      nextMonthButton={{ onClick: next }}
      day={{ onClick: click, onKeyDown: key }}
    />,
  );
  const month = () => container.querySelector('[aria-live="polite"]')!.textContent;
  const february = opened(DAY)(container) && month();
  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(next).toHaveBeenCalledOnce();
  expect(month()).not.toBe(february);
  fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
  expect(previous).toHaveBeenCalledOnce();
  expect(month()).toBe(february);
  fireEvent.keyDown(container.querySelector(DAY)!, { key: "ArrowRight" });
  expect(key).toHaveBeenCalledOnce();
  fireEvent.click(container.querySelector('[data-day="2026-02-12"]')!);
  expect(click).toHaveBeenCalledOnce();
  expect(change).toHaveBeenLastCalledWith("2026-02-12");
  unmount();
  change.mockClear();
  const prevent = (event: { preventDefault: () => void }) => event.preventDefault();
  const second = render(
    <DatePicker {...PICKER} onChange={change} nextMonthButton={{ onClick: prevent }} day={{ onClick: prevent }} />,
  );
  const shown = opened(DAY)(second.container) && second.container.querySelector('[aria-live="polite"]')!.textContent;
  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(second.container.querySelector('[aria-live="polite"]')!.textContent).toBe(shown);
  fireEvent.click(second.container.querySelector('[data-day="2026-02-12"]')!);
  expect(change).not.toHaveBeenCalled();
});

test("its calendar's own animation end joins the caller's", () => {
  const ended = vi.fn();
  render(<DatePicker label="Day" previousLabel="Previous" nextLabel="Next" calendar={{ onAnimationEnd: ended }} />);
  fireEvent.click(screen.getByRole("button", { name: /Day/ }));
  const calendar = screen.getByRole("dialog");
  fireEvent.click(screen.getByRole("button", { name: /Day/ }));
  fireEvent.animationEnd(calendar);
  expect(ended).toHaveBeenCalledOnce();
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
});

test("a property passed as undefined keeps its default: an error keeps its color", () => {
  const { container } = render(<DatePicker {...PICKER} error="Wrong." color={undefined} />);
  expect(container.querySelector("[data-field]")!.getAttribute("data-color")).toBe("error");
});

test("the field box follows the pointer with the hand cursor; the calendar and its month row are enabled by default", () => {
  followsThePointer(
    (base) => <DatePicker label="Visit" {...WORDS} {...(base as object)} />,
    (container) => container.querySelector("[data-field]")!,
    { pressable: true },
  );
  followsThePointer((calendar) => <DatePicker {...PICKER} calendar={calendar} />, opened('[role="dialog"]'));
  followsThePointer((navigation) => <DatePicker {...PICKER} navigation={navigation} />, opened('[role="dialog"] > *'));
});

test("the weekdays are the size's text size, like the days", () => {
  expect(fontSizes(compiledStyle("date-picker"), ".weekday")).toEqual(["var(--current-font-size)"]);
});

test("its button fills the field box to its edge: no padding of its own to beat the box's filling", () => {
  const sheet = compile(join(process.cwd(), "source/date-picker/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.button\) \{/);
  expect(sheet).not.toMatch(/\.button\) \{[^}]*padding/);
});
