import { clamp } from "@sharadox/web-library/math/clamp";
import type { TrackKeys, TrackRange } from "@sharadox/graphical-user-interface-web-library/track-value/type";

/** How many decimals a number has, so a value built from steps of 0.1 shows 0.3, not 0.30000000000000004. */
const decimals = (number: number) => (String(number).split(".")[1] ?? "").length;

/**
 * A value's share of its range, from 0 at the minimum to 1 at the maximum, held between them (0 for an empty range).
 *
 * @example
 * shareOf(25, 0, 100); // 0.25
 */
export function shareOf(value: number, minimum: number, maximum: number): number {
  if (maximum <= minimum) return 0;
  return clamp((value - minimum) / (maximum - minimum), 0, 1);
}

/**
 * A value on the nearest step from the minimum, held within the range.
 *
 * @example
 * snap(42.4, { minimum: 0, maximum: 100, step: 1 }); // 42
 */
export function snap(value: number, { minimum, maximum, step }: TrackRange): number {
  const stepped = minimum + Math.round((clamp(value, minimum, maximum) - minimum) / step) * step;
  return Number(clamp(stepped, minimum, maximum).toFixed(Math.max(decimals(step), decimals(minimum))));
}

/**
 * The value a key moves a track's value to, or `undefined` for a key that moves nothing: the arrows by a step (up and
 * the one pointing toward the maximum raise it: right, or left when a horizontal track reads right to left), Page Up
 * and Page Down by a page (a tenth of the range, at least a step), Home and End to either end.
 *
 * @example
 * keyboardValue("PageUp", 50, { minimum: 0, maximum: 100, step: 1 }); // 60
 */
export function keyboardValue(key: string, value: number, keys: TrackKeys): number | undefined {
  const { minimum, maximum, step, orientation = "horizontal", rightToLeft = false } = keys;
  const page = Math.max(step, (maximum - minimum) / 10);
  const turned = orientation === "horizontal" && rightToLeft;
  const moves: Record<string, number> = {
    ArrowUp: step,
    ArrowDown: -step,
    ArrowRight: turned ? -step : step,
    ArrowLeft: turned ? step : -step,
    PageUp: page,
    PageDown: -page,
    Home: -Infinity,
    End: Infinity,
  };
  const move = moves[key];
  if (move === undefined) return undefined;
  return snap(value + move, keys);
}

/**
 * The value whose thumb centers on a point along the track (measured from the end the value starts at), snapped to a
 * step: a thumb's center travels from half its size from one end to half its size from the other.
 *
 * @example
 * pointerValue(100, 200, 20, { minimum: 0, maximum: 100, step: 1 }); // 50
 */
export function pointerValue(position: number, length: number, thumb: number, range: TrackRange): number {
  const travel = length - thumb;
  const share = travel > 0 ? clamp((position - thumb / 2) / travel, 0, 1) : 0;
  return snap(range.minimum + share * (range.maximum - range.minimum), range);
}

/** How many steps a range may have for every value to be read; past it, it is sampled. */
const READ_EVERY_VALUE = 1000;

/**
 * The texts that are as wide as any value of a range can be, whatever its format: one text per shape (its digits all
 * taken as alike, as tabular digits are all as wide), the longest first, at most `limit`. Every value of the range is
 * read (or, past a thousand steps, its ends, the four steps beside each and a thousand points across it). Shown
 * stacked, unseen, where a value shows, they keep its room the same whatever the value: a value that grows from
 * 999 € to 1000 € never moves what is beside it.
 *
 * @example
 * widestTexts({ minimum: 0, maximum: 1000, step: 1 }, (value) => `${value} €`); // ["1000 €", "100 €", "10 €", "0 €"]
 */
export function widestTexts(range: TrackRange, text: (value: number) => string, limit = 16): string[] {
  const { minimum, maximum, step } = range;
  const steps = step > 0 && maximum > minimum ? Math.floor((maximum - minimum) / step) : 0;
  const around = [1, 2, 3, 4].flatMap((count) => [minimum + count * step, maximum - count * step]);
  const values =
    steps <= READ_EVERY_VALUE
      ? Array.from({ length: steps + 1 }, (_, index) => minimum + index * step)
      : [
          ...around,
          ...Array.from(
            { length: READ_EVERY_VALUE + 1 },
            (_, index) => minimum + (index / READ_EVERY_VALUE) * (maximum - minimum),
          ),
        ];
  const shapes = new Map<string, string>();
  // Each value as a step puts it, and the ends as they are (a range starts at them, on a step or not).
  for (const value of [...values.map((each) => (step > 0 ? snap(each, range) : each)), minimum, maximum]) {
    const shown = text(value);
    const shape = shown.replace(/\p{Nd}/gu, "0");
    if (!shapes.has(shape)) shapes.set(shape, shown);
  }
  return [...shapes.values()].sort((first, second) => second.length - first.length).slice(0, limit);
}
