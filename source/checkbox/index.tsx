"use client";
import { useContext, useState } from "react";
import { ToggleMark } from "@sharadox/graphical-user-interface-web-library/toggle-mark";
import { RadioGroupContext } from "@sharadox/graphical-user-interface-web-library/radio-group-context";
import type { CheckboxProperties } from "@sharadox/graphical-user-interface-web-library/checkbox/type";
import { defined } from "@sharadox/graphical-user-interface-web-library/box";

/**
 * A checkbox drawn like the buttons: outlined (or any variant), filled once checked, with a check growing in. A native
 * checkbox underneath, so it works with forms, keyboards and screen readers. Controlled (`checked`) or not
 * (`defaultChecked`). Inside a `RadioGroup` it looks the same but is one of the group's radios: one choice among them,
 * sharing the group's name, its looks the group's unless it sets its own.
 *
 * It builds on Box through `ToggleMark`: every base property goes to its mark and wins over its defaults (but its
 * variant, filled while checked); the input's own attributes go to the native input. Its parts: `container` (the
 * `<label>` around it all) and `labelBox` (the words).
 *
 * @example
 * <Checkbox label="Remember me" name="remember" />
 * <RadioGroup label="Contact me by" name="contact"><Checkbox value="email" label="Email" />…</RadioGroup>
 */
export function Checkbox({ checked, defaultChecked = false, onChange, value, ...mark }: CheckboxProperties) {
  const group = useContext(RadioGroupContext);
  const [own, setOwn] = useState(defaultChecked);
  if (group)
    return (
      <ToggleMark
        disabled={group.disabled}
        {...group.look}
        {...defined(mark)}
        type="radio"
        name={group.name}
        value={value}
        checked={group.chosen === value}
        onChange={(next) => group.choose(next ? value! : null)}
      />
    );
  const current = checked ?? own;
  return (
    <ToggleMark
      {...defined(mark)}
      type="checkbox"
      value={value}
      checked={current}
      onChange={(next) => {
        if (checked === undefined) setOwn(next);
        onChange?.(next);
      }}
    />
  );
}
