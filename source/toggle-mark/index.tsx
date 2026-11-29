import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, lookAttributes, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { ToggleMarkProperties } from "@sharadox/graphical-user-interface-web-library/toggle-mark/type";
import styles from "./index.module.scss";

/**
 * A checkbox's or a radio's mark beside its label, the same for both: the native input, invisible, lies over a square
 * box drawn like a button (outlined, or the variant given, then filled once checked) holding a check, so keyboards,
 * forms and screen readers get the real control. The input takes the mark's corner, so a click outside its curve
 * misses it. Used by `Checkbox`.
 *
 * It builds on Box: every base property goes to the mark and wins over its defaults (but its variant, filled while
 * checked); the input's own attributes (`id`, `name`, `value`, `disabled`, `required`, `onFocus`…) go to the input.
 * Its parts, each with every base property after the mark's color, color style, corner, line, size and glass:
 * `container` (the `<label>` around it all) and `labelBox` (the words).
 *
 * @example
 * <ToggleMark type="checkbox" label="Remember me" checked={on} onChange={setOn} />
 */
export function ToggleMark({
  type,
  label,
  checked,
  onChange,
  id,
  name,
  value,
  disabled,
  required,
  form,
  autoFocus,
  tabIndex,
  onFocus,
  onBlur,
  container,
  labelBox,
  ...base
}: ToggleMarkProperties) {
  return (
    <Box
      gap={8}
      {...partProperties(base, container)}
      as="label"
      className={classNames(styles.toggle, container?.className)}
      data-checked={checked || undefined}
    >
      {/* The mark's corner, so the input over it takes its curve. */}
      <span className={styles.control} {...lookAttributes({ corner: base.corner })}>
        <input
          {...{ id, name, value, disabled, required, form, autoFocus, tabIndex, onFocus, onBlur }}
          type={type}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className={styles.native}
        />
        <Box
          as="span"
          square
          interactive
          variant="outlined"
          color="index"
          size="medium"
          state={disabled ? "disabled" : "index"}
          {...defined(base)}
          {...(checked && { variant: "filled" })}
          aria-hidden="true"
          className={classNames(styles.mark, base.className)}
        >
          <Icon name="check" strokeWidth={2.5} />
        </Box>
      </span>
      <Box as="span" {...partProperties(base, labelBox)} className={classNames(styles.label, labelBox?.className)}>
        {label}
      </Box>
    </Box>
  );
}
