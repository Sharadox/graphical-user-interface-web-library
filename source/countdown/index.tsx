"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import type { CountdownProperties } from "@sharadox/graphical-user-interface-web-library/countdown/type";
import styles from "./index.module.scss";

/** A number of seconds as hours, minutes and seconds. */
function parts(seconds: number) {
  return { hours: Math.floor(seconds / 3600), minutes: Math.floor((seconds % 3600) / 60), seconds: seconds % 60 };
}

/**
 * The time left as a clock reads it, in the locale's digits: `mm:ss` under an hour, `h:mm:ss` from an hour.
 *
 * @example
 * formatCountdown(65, "en"); // "01:05"
 * formatCountdown(3909, "en"); // "1:05:09"
 */
export function formatCountdown(seconds: number, locale: string): string {
  const time = parts(seconds);
  const two = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  const clock = `${two.format(time.minutes)}:${two.format(time.seconds)}`;
  if (time.hours === 0) return clock;
  return `${new Intl.NumberFormat(locale, { useGrouping: false }).format(time.hours)}:${clock}`;
}

/**
 * The time left as an ISO 8601 duration, for a `time` element's `dateTime`.
 *
 * @example
 * countdownDuration(3909); // "PT1H5M9S"
 */
export function countdownDuration(seconds: number): string {
  const time = parts(seconds);
  const written = (
    [
      [time.hours, "H"],
      [time.minutes, "M"],
      [time.seconds, "S"],
    ] as const
  )
    .filter(([value]) => value > 0)
    .map(([value, unit]) => `${value}${unit}`)
    .join("");
  return `PT${written || "0S"}`;
}

/**
 * Whether screen readers hear the time left at this second: each whole minute, then 30 and 10 seconds, and the end;
 * never every second.
 *
 * @example
 * isCheckpoint(60); // true
 * isCheckpoint(59); // false
 */
export function isCheckpoint(seconds: number): boolean {
  return seconds % 60 === 0 || seconds === 30 || seconds === 10;
}

/**
 * The time left in words, in the locale (`Intl.DurationFormat`, long), leaving out the parts that are zero.
 *
 * @example
 * countdownAnnouncement(90, "en"); // "1 minute, 30 seconds"
 */
export function countdownAnnouncement(seconds: number, locale: string): string {
  const time = parts(seconds);
  const shown = Object.fromEntries(Object.entries(time).filter(([, value]) => value > 0));
  return new (Intl as unknown as { DurationFormat: DurationFormatConstructor }).DurationFormat(locale, {
    style: "long",
  }).format(shown);
}

/** `Intl.DurationFormat` (ES2025, in every current browser and Node), as far as it is used here. */
type DurationFormatConstructor = new (
  locale: string,
  options: { style: "long" },
) => { format(duration: Record<string, number>): string };

/** The whole seconds left until an instant. */
const secondsUntil = (end: number) => Math.max(0, Math.ceil((end - Date.now()) / 1000));

/**
 * Counts down to a time (a one-time code's expiry, a reservation's hold): `mm:ss`, or `h:mm:ss` from an hour, in the
 * locale's digits, in a `time` element whose `dateTime` is the time left. It redraws on each second's boundary; while
 * the page is hidden it stops redrawing (only its end stays on time) and catches up once shown. `onEnd` runs once, at
 * zero. Screen readers hear it at sensible moments only (each whole minute, then 30 and 10 seconds, then
 * `endLabel`), through a polite live region beside it.
 *
 * It builds on Box: every base property works and wins over its defaults (an outlined index medium box, padded along
 * its line like every box of its size: its size's section padding, 8 pixels at medium, and its edge).
 *
 * @example
 * <Countdown to={code.expiresAt} locale="pt" endLabel="O código expirou." onEnd={() => setExpired(true)} />
 */
export function Countdown({ to, locale = "en", onEnd, announce, endLabel, className, ...base }: CountdownProperties) {
  const end = typeof to === "number" ? to : to.getTime();
  const [seconds, setSeconds] = useState(() => secondsUntil(end));
  const [said, setSaid] = useState("");
  const ended = useRef(false);
  // The latest callbacks, without restarting the clock when they change.
  const latest = useRef({ onEnd, announce, endLabel, locale });
  useLayoutEffect(() => {
    latest.current = { onEnd, announce, endLabel, locale };
  });
  useEffect(() => {
    ended.current = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let last = secondsUntil(end);
    const tick = () => {
      const left = secondsUntil(end);
      setSeconds(left);
      if (left !== last && isCheckpoint(left)) {
        const { announce: own, endLabel: ending, locale: language } = latest.current;
        const words = left === 0 ? ending : (own?.(left) ?? countdownAnnouncement(left, language));
        if (words !== undefined) setSaid(words);
      }
      last = left;
      if (left === 0) {
        if (!ended.current) latest.current.onEnd?.();
        ended.current = true;
        return;
      }
      // Hidden: only the end is kept (nothing is seen); shown: the next second's boundary.
      const hidden = document.visibilityState === "hidden";
      const delay = hidden ? end - Date.now() : (end - Date.now()) % 1000 || 1000;
      timer = setTimeout(tick, delay);
    };
    tick();
    const visibility = () => {
      clearTimeout(timer);
      tick();
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [end]);
  return (
    <>
      <Box
        as="time"
        variant="outlined"
        color="index"
        size="medium"
        {...defined(base)}
        dateTime={countdownDuration(seconds)}
        data-countdown=""
        className={classNames(styles.countdown, base.padding === undefined && styles.padded, className)}
      >
        {formatCountdown(seconds, locale)}
      </Box>
      <span role="status" className={styles.status}>
        {said}
      </span>
    </>
  );
}
