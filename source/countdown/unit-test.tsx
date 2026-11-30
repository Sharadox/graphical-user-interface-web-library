import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  Countdown,
  countdownAnnouncement,
  countdownDuration,
  formatCountdown,
  isCheckpoint,
} from "@sharadox/graphical-user-interface-web-library/countdown";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

const START = new Date("2026-11-30T12:00:00.000Z").getTime();

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
});

const time = () => document.querySelector("time")!;
const status = () => screen.getByRole("status");

test("formatCountdown: mm:ss under an hour, h:mm:ss over, in the locale's digits", () => {
  expect(formatCountdown(0, "en")).toBe("00:00");
  expect(formatCountdown(65, "en")).toBe("01:05");
  expect(formatCountdown(3600 + 5 * 60 + 9, "en")).toBe("1:05:09");
  expect(formatCountdown(65, "ar-EG")).toBe("٠١:٠٥");
});

test("countdownDuration: an ISO 8601 duration for the time element", () => {
  expect(countdownDuration(0)).toBe("PT0S");
  expect(countdownDuration(3600 + 5 * 60 + 9)).toBe("PT1H5M9S");
  expect(countdownDuration(60)).toBe("PT1M");
});

test("isCheckpoint: each whole minute, then 30 and 10 seconds, and the end", () => {
  expect([120, 60, 30, 10, 0].every(isCheckpoint)).toBe(true);
  expect([119, 59, 31, 9, 1].some(isCheckpoint)).toBe(false);
});

test("countdownAnnouncement: the time left in words, in the locale", () => {
  expect(countdownAnnouncement(120, "en")).toBe("2 minutes");
  expect(countdownAnnouncement(3600 + 30, "en")).toBe("1 hour, 30 seconds");
  expect(countdownAnnouncement(90, "pt")).toBe("1 minuto e 30 segundos");
});

test("it counts down every second to a date, in a time element, and calls onEnd once at the end", () => {
  const onEnd = vi.fn();
  render(<Countdown to={new Date(START + 3000)} onEnd={onEnd} />);
  expect(time().textContent).toBe("00:03");
  expect(time().getAttribute("datetime")).toBe("PT3S");
  act(() => vi.advanceTimersByTime(1000));
  expect(time().textContent).toBe("00:02");
  act(() => vi.advanceTimersByTime(2000));
  expect(time().textContent).toBe("00:00");
  expect(onEnd).toHaveBeenCalledOnce();
  act(() => vi.advanceTimersByTime(5000));
  expect(onEnd).toHaveBeenCalledOnce();
});

test("it takes milliseconds since the epoch too, and keeps to the second's boundary", () => {
  render(<Countdown to={START + 1500} />);
  expect(time().textContent).toBe("00:02");
  act(() => vi.advanceTimersByTime(500));
  expect(time().textContent).toBe("00:01");
});

test("a time already past shows zero and ends at once", () => {
  const onEnd = vi.fn();
  render(<Countdown to={START - 1000} onEnd={onEnd} />);
  expect(time().textContent).toBe("00:00");
  expect(onEnd).toHaveBeenCalledOnce();
});

test("its live region speaks only at checkpoints, not every second; the end says endLabel", () => {
  render(<Countdown to={START + 62_000} endLabel="The code expired." />);
  expect(status().textContent).toBe("");
  act(() => vi.advanceTimersByTime(1000));
  expect(status().textContent).toBe("");
  act(() => vi.advanceTimersByTime(1000));
  expect(status().textContent).toBe("1 minute");
  act(() => vi.advanceTimersByTime(1000));
  expect(status().textContent).toBe("1 minute");
  act(() => vi.advanceTimersByTime(29_000));
  expect(status().textContent).toBe("30 seconds");
  act(() => vi.advanceTimersByTime(30_000));
  expect(status().textContent).toBe("The code expired.");
});

test("without endLabel the end says nothing new; announce can say it in its own words", () => {
  const { rerender } = render(<Countdown to={START + 11_000} />);
  act(() => vi.advanceTimersByTime(1000));
  expect(status().textContent).toBe("10 seconds");
  act(() => vi.advanceTimersByTime(10_000));
  expect(status().textContent).toBe("10 seconds");
  rerender(<Countdown to={START + 22_000} announce={(seconds) => `${seconds} left`} />);
  act(() => vi.advanceTimersByTime(1000));
  expect(status().textContent).toBe("10 left");
});

test("hidden, it stops redrawing every second, still ending on time; shown again, it catches up", () => {
  const onEnd = vi.fn();
  render(<Countdown to={START + 10_000} onEnd={onEnd} />);
  Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  act(() => vi.advanceTimersByTime(3000));
  expect(time().textContent).toBe("00:10");
  Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  expect(time().textContent).toBe("00:07");
  Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  act(() => vi.advanceTimersByTime(7000));
  expect(onEnd).toHaveBeenCalledOnce();
  // Shown again after the end, it stays at zero and ends no second time.
  Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  expect(time().textContent).toBe("00:00");
  expect(onEnd).toHaveBeenCalledOnce();
});

test("an outlined index medium box by default, the locale's digits", () => {
  render(<Countdown to={START + 65_000} locale="ar-EG" />);
  expect(time().textContent).toBe("٠١:٠٥");
  expect(time().getAttribute("data-variant")).toBe("outlined");
  expect(time().getAttribute("data-color")).toBe("index");
  expect(time().getAttribute("data-size")).toBe("medium");
});

test("its one line fits inside its size (the box's line limit), so it is exactly 16, 32 or 48 tall", () => {
  expect(compiledStyle("countdown")).toMatch(
    /\.countdown \{[^}]*line-height: min\(var\(--line-height\) \* 1em, var\(--box-line-limit\)\)/,
  );
});

test("it pads along its line like every box of its size (its section padding and edge), unless a padding is passed", () => {
  expect(compiledStyle("countdown")).toMatch(
    /\.padded \{\s*padding-inline: calc\(var\(--box-section-padding\) \+ var\(--box-edge-thickness\) - var\(--box-border-thickness\)\);/,
  );
  const { unmount } = render(<Countdown to={START + 5000} />);
  expect(time().className).toMatch("padded");
  unmount();
  render(<Countdown to={START + 5000} padding={4} />);
  expect(time().className).not.toMatch("padded");
});

test("it builds on Box: every base property reaches it and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Countdown to={START + 5000} {...base} />,
    () => document.querySelector("[data-countdown]")!,
  );
});

test("a property passed as undefined keeps its default", () => {
  render(<Countdown to={START} variant={undefined} />);
  expect(time().getAttribute("data-variant")).toBe("outlined");
});

test("it is enabled by default (nothing presses it), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <Countdown to={START} {...base} />,
    () => document.querySelector("[data-countdown]")!,
  );
});
