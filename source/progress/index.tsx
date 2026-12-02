"use client";
import type { ProgressProperties } from "@sharadox/graphical-user-interface-web-library/progress/type";
import { Track } from "@sharadox/graphical-user-interface-web-library/track";

/**
 * A progress bar: a track filled to any value between `minimum` and `maximum` (0 to 100 by default), role
 * `progressbar`, or sweeping while `indeterminate`. With `adjustable` it is a slider drawn like a `Switch` (16 by
 * default; the switch's knob at the value, the chosen area one filled bar up to it, the knob its end): the knob drags it to either side (a press anywhere on the track moves it there), the keyboard moves it (arrows by `step`, Page Up
 * and Page Down by a tenth, Home and End), and it works like an input: `value` or `defaultValue`, `onChange`, and a
 * hidden input with its `name` for forms. With `showValue` it shows its value (a percent by default, or a `currency`,
 * a `unit` or a `format` of your own, in the `locale`) at the `end`, `start`, `above`, `below` or `inside`. Horizontal
 * (filling from where the text starts: the right in right-to-left text) or vertical (upward). Its label shows above it
 * like a field's, the formatted value at the end of its row (`hideLabel` hides that row from sight; the label still
 * names the bar). The value shows once: with `showValue`, only where `valuePosition` puts it, and not in that row.
 *
 * It builds on Box: every base property goes to the track (outlined index 32 and enabled, or 16 and left to the pointer when
 * adjustable) and wins over its defaults, but `prefix`, `suffix` and `icon` (it holds only its fill); every `aria-*`
 * goes to the progress bar or the slider. Its parts, each with every base property after the track's color, color
 * style, corner, line, size and glass: `column` (around everything), `header` (the label's row), `labelBox`,
 * `headerValueBox` (the value in that row), `container` (around the track and its value), `fill` (filled), `thumb` (the knob,
 * drawn by the fill; it paints only a variant given to it) and `valueBox`.
 *
 * @example
 * <Progress label="Upload" value={uploaded} maximum={size} showValue />
 * <Progress label="Volume" adjustable name="volume" defaultValue={40} />
 * <Progress label="Budget" value={1250} maximum={5000} showValue currency="EUR" locale="pt-PT" color="success" />
 */
export function Progress({ value, defaultValue, onChange, minimum = 0, name, ...rest }: ProgressProperties) {
  return (
    <Track
      {...rest}
      minimum={minimum}
      value={value === undefined ? undefined : [value]}
      defaultValue={[defaultValue ?? minimum]}
      onChange={onChange && (([next]) => onChange(next!))}
      names={[name]}
    />
  );
}
