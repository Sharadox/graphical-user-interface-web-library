import { useId } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insideLook, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type {
  FieldControl,
  FieldParts,
  FieldProperties,
} from "@sharadox/graphical-user-interface-web-library/field/type";
import styles from "./index.module.scss";

/**
 * A field's label, hint and error parts for a piece whose main box is another (a text field's field box, a select's
 * button): each takes that box's color, color style, corner, line, size and glass, then its own, which win; but the
 * error keeps the error color, which is what it says, unless its own part sets another.
 *
 * @example
 * <Field label={label} {...fieldParts(base, { labelBox, hintBox, errorBox })}>…</Field>
 */
export function fieldParts(
  main: PartProperties,
  { labelBox, hintBox, errorBox }: Pick<FieldParts, "labelBox" | "hintBox" | "errorBox">,
): Required<Pick<FieldParts, "labelBox" | "hintBox" | "errorBox">> {
  return {
    labelBox: partProperties(main, labelBox),
    hintBox: partProperties(main, hintBox),
    errorBox: partProperties({ ...main, color: undefined }, errorBox),
  };
}

/**
 * A form control with its label above it and its hint and error under it, all linked for assistive technology: the
 * label names the control, the hint and error describe it, and an error marks it invalid. The control is drawn by
 * `children`, which receives the attributes to spread on it. The label's id is the control's plus `-label`.
 *
 * It builds on Box: its box (a column around the label, the control and the messages) takes every base property,
 * which wins over its defaults. Its parts, each with every base property after the field's color, color style,
 * corner, line, size and glass: `labelBox` (always a `<label>`), `hintBox` and `errorBox`.
 *
 * @example
 * <Field label="Email" hint="We never share it." error={error}>{(control) => <input {...control} type="email" />}</Field>
 */
export function Field({
  label,
  hideLabel,
  hint,
  error,
  id,
  labelBox,
  hintBox,
  errorBox,
  children,
  ...base
}: FieldProperties) {
  const made = useId();
  const controlId = id ?? made;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const describedBy = [hint !== undefined && hintId, error !== undefined && errorId].filter(Boolean).join(" ");
  const control: FieldControl = {
    id: controlId,
    ...(describedBy && { "aria-describedby": describedBy }),
    ...(error !== undefined && { "aria-invalid": true }),
  };
  // Its label and hint sit inside it: on its fill, they take the text on it.
  const parts = fieldParts(insideLook(base), { labelBox, hintBox, errorBox });
  return (
    <Box direction="top-to-bottom" align="stretch" textAlign="start" gap={8} {...defined(base)}>
      <Box
        justify="start"
        textAlign="start"
        {...parts.labelBox}
        as="label"
        id={`${controlId}-label`}
        htmlFor={controlId}
        className={classNames(styles.label, labelBox?.className)}
        {...(hideLabel && { "data-hidden": "" })}
      >
        {label}
      </Box>
      {children(control)}
      {hint !== undefined && (
        <Box
          as="p"
          justify="start"
          textAlign="start"
          {...parts.hintBox}
          id={hintId}
          className={classNames(styles.message, hintBox?.className)}
        >
          {hint}
        </Box>
      )}
      {error !== undefined && (
        <Box
          as="p"
          color="error"
          justify="start"
          textAlign="start"
          {...parts.errorBox}
          id={errorId}
          className={classNames(styles.message, errorBox?.className)}
        >
          {error}
        </Box>
      )}
    </Box>
  );
}
