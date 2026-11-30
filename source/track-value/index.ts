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
