"use client";
import { useState } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, ownProperties, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { Spinner } from "@sharadox/graphical-user-interface-web-library/spinner";
import type { SwitchProperties } from "@sharadox/graphical-user-interface-web-library/switch/type";
import styles from "./index.module.scss";

/**
 * An on/off switch beside its label: a track (outlined and small, or the variant and size given, on or off; active while on) whose
 * thumb glides to its end when on.
 * A change shows at once: while an asynchronous `onChange` runs the thumb holds a spinner and clicks are ignored, and
 * if it answers `false` the switch flips back.
 *
 * It builds on Box: every base property goes to the track and wins over its defaults (but every `aria-*`, which goes to the button with the switch role; its own `aria-checked` stays). Its parts, each with every base property after the track's color, color style, corner, line, size and glass:
 * `container` (the `<button>` around it all, which stays one, with the switch role), `thumb` and `labelBox`.
 *
 * @example
 * <Switch label="Email me" checked={on} onChange={async (next) => (await save(next)).ok} />
 */
export function Switch(properties: SwitchProperties) {
  const {
    label,
    checked,
    defaultChecked = false,
    onChange,
    disabled,
    container,
    thumb,
    labelBox,
    ...given
  } = properties;
  // Aria attributes go to the button with the switch role, which a screen reader reads; everything else to the track.
  const { aria, rest: base } = splitAria(given);
  const [own, setOwn] = useState(defaultChecked);
  const [shown, setShown] = useState<boolean | undefined>(undefined);
  const [pending, setPending] = useState(false);
  const current = shown ?? checked ?? own;
  const toggle = async () => {
    if (pending) return;
    const next = !current;
    setShown(next);
    const answer = onChange?.(next);
    if (answer instanceof Promise) {
      setPending(true);
      const accepted = (await answer) !== false;
      setPending(false);
      if (accepted && checked === undefined) setOwn(next);
      setShown(undefined);
    } else {
      if (checked === undefined) setOwn(next);
      setShown(undefined);
    }
  };
  return (
    <Box
      gap={8}
      {...ownProperties(
        { ...aria, ...partProperties(base, container) },
        {
          as: "button",
          type: "button",
          role: "switch",
          "aria-checked": current,
          ...(pending && { "aria-busy": true }),
          disabled,
          onClick: () => void toggle(),
          className: classNames(styles.switch, container?.className),
          "data-checked": current || undefined,
        },
      )}
    >
      <Box
        as="span"
        interactive
        variant="outlined"
        color="index"
        size="small"
        {...defined(base)}
        // Left to the pointer (no state, or `index`): it turns when hovered and pressed, and is active while on, like
        // a checked mark (disabled when it is). Any other state passed stays.
        state={
          base.state !== undefined && base.state !== "index"
            ? base.state
            : disabled
              ? "disabled"
              : current
                ? "active"
                : "index"
        }
        // It turns with its button: hovering or pressing the words turns the track as well.
        data-follow-pressable=""
        className={classNames(styles.track, base.className)}
      >
        <Box as="span" {...partProperties(base, thumb)} className={classNames(styles.knob, thumb?.className)}>
          {pending && <Spinner />}
        </Box>
      </Box>
      <Box as="span" {...partProperties(base, labelBox)} className={classNames(styles.label, labelBox?.className)}>
        {label}
      </Box>
    </Box>
  );
}
