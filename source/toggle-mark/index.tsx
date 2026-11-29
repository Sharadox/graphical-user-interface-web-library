import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box } from "@sharadox/graphical-user-interface-web-library/box";
import type { ToggleMarkProperties } from "@sharadox/graphical-user-interface-web-library/toggle-mark/type";
import styles from "./index.module.scss";

/**
 * A checkbox's or a radio's mark beside its label, the same for both: the native input, invisible, lies over a square
 * box drawn like a button (outlined, or the variant given, then filled once checked) holding a check, so keyboards,
 * forms and screen readers get the real control. Takes every look, glass and glow. Used by `Checkbox`.
 *
 * @example
 * <ToggleMark type="checkbox" label="Remember me" checked={on} onChange={setOn} />
 */
export function ToggleMark(properties: ToggleMarkProperties) {
  const {
    type,
    label,
    checked,
    onChange,
    state,
    variant = "outlined",
    color = "index",
    colorStyle,
    corner,
    line,
    size = "medium",
    glass,
    glow,
    className,
    ...input
  } = properties;
  return (
    <label className={classNames(styles.toggle, className)} data-checked={checked || undefined}>
      <span className={styles.control}>
        <input
          {...input}
          type={type}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className={styles.native}
        />
        <Box
          as="span"
          square
          interactive
          variant={checked ? "filled" : variant}
          color={color}
          colorStyle={colorStyle}
          corner={corner}
          line={line}
          size={size}
          glass={glass}
          glow={glow}
          state={state ?? (input.disabled ? "disabled" : "index")}
          aria-hidden="true"
          className={styles.mark}
        >
          <Icon name="check" strokeWidth={2.5} />
        </Box>
      </span>
      <span className={styles.label}>{label}</span>
    </label>
  );
}
