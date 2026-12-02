"use client";
import type { RangeProperties } from "@sharadox/graphical-user-interface-web-library/range/type";
import { Track } from "@sharadox/graphical-user-interface-web-library/track";

/**
 * A range: a low and a high value between `minimum` and `maximum` (0 to 100 by default), each with a knob (role
 * `slider`, named `lowLabel` and `highLabel`) at either end of the chosen area between them, in a group named by
 * `label`. Drawn like a `Switch`: an outlined index 16 track left to the pointer (hovered, and active while a knob
 * is dragged), each knob the switch's (a square of the track's inner height, a line inside its border, in the corner
 * style), the chosen area one filled bar from knob to knob, left to the pointer, its rounded ends the knobs. It is
 * an adjustable `Progress` with two thumbs, sharing all of it: a press on the track moves the nearest thumb there and
 * a drag follows it, the keyboard moves the focused one (arrows by `step`, Page Up and Page Down by a tenth, Home and
 * End), and neither passes the other. `value` or `defaultValue` (the whole range by default), `onChange`, and hidden
 * inputs `<name>-low` and `<name>-high` for forms. Its label shows above it like a field's, with "low – high" at the
 * end of its row (`hideLabel` hides the row from sight); `showValue` shows it beside or inside the track instead (the value shows once).
 *
 * It builds on Box: every base property goes to the track and wins over its defaults (a state passed stays), but `prefix`, `suffix` and `icon`;
 * every `aria-*` goes to both sliders. Parts as `Progress`'s: `column`, `header`, `labelBox`, `headerValueBox`, `container`, `fill`, `thumb` (each of the two),
 * `valueBox`.
 *
 * @example
 * <Range label="Price" lowLabel="Lowest Price" highLabel="Highest Price" maximum={500} currency="EUR" showValue name="price" />
 */
export function Range({
  value,
  defaultValue,
  onChange,
  minimum = 0,
  maximum = 100,
  lowLabel,
  highLabel,
  name,
  ...rest
}: RangeProperties) {
  return (
    <Track
      {...rest}
      minimum={minimum}
      maximum={maximum}
      value={value}
      defaultValue={defaultValue ?? [minimum, maximum]}
      onChange={onChange && ((values) => onChange([values[0]!, values[1]!]))}
      adjustable
      between
      thumbLabels={[lowLabel, highLabel]}
      names={name === undefined ? [] : [`${name}-low`, `${name}-high`]}
      containerRole="group"
    />
  );
}
