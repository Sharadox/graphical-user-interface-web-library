import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import type { BoxProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { controlAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { Field, fieldParts } from "@sharadox/graphical-user-interface-web-library/field";
import type {
  SharedControlAttribute,
  TextFieldProperties,
} from "@sharadox/graphical-user-interface-web-library/text-field/type";
import styles from "./index.module.scss";

type ControlAttribute =
  | keyof InputHTMLAttributes<HTMLInputElement>
  | keyof TextareaHTMLAttributes<HTMLTextAreaElement>
  | SharedControlAttribute;

/** What goes to the input or text area; everything else goes to the field box. */
const CONTROL_ATTRIBUTES: ReadonlySet<string> = new Set([
  "accept",
  "alt",
  "autoComplete",
  "capture",
  "checked",
  "disabled",
  "form",
  "formAction",
  "formEncType",
  "formMethod",
  "formNoValidate",
  "formTarget",
  "height",
  "list",
  "max",
  "maxLength",
  "min",
  "minLength",
  "multiple",
  "name",
  "pattern",
  "placeholder",
  "readOnly",
  "required",
  "src",
  "step",
  "type",
  "value",
  "width",
  "cols",
  "dirName",
  "rows",
  "defaultValue",
  "autoFocus",
  "autoCapitalize",
  "autoCorrect",
  "enterKeyHint",
  "inputMode",
  "spellCheck",
  "tabIndex",
  "onChange",
  "onInput",
  "onBeforeInput",
  "onInvalid",
  "onSelect",
  "onFocus",
  "onBlur",
  "onKeyDown",
  "onKeyUp",
  "onPaste",
  "onCopy",
  "onCut",
  "onCompositionStart",
  "onCompositionUpdate",
  "onCompositionEnd",
] satisfies ControlAttribute[]);

/**
 * A text field: its label, an outlined field box (index by default, the error color with an error) with
 * optional prefix and suffix sections, and its hint and error under it. One line by default; `multiline` makes it a
 * text area.
 *
 * It builds on Box: every base property goes to the field box and wins over its defaults, while the input's own
 * attributes (`name`, `type`, `value`, `placeholder`, `onChange`, `onFocus`…) and every `aria-*` go to the input (an
 * `aria-describedby` joins the hint's and the error's). Its parts, each with every base property after the field
 * box's color, color style, corner, line, size and glass: `container` (the column around everything), `labelBox`
 * (always a `<label>`), `hintBox` and `errorBox`.
 *
 * @example
 * <TextField label="Email" type="email" name="email" error={error} />
 * <TextField label="Price" type="number" prefix="€" />
 * <TextField label="Message" multiline rows={6} />
 */
export function TextField(properties: TextFieldProperties) {
  const { label, hideLabel, hint, error, id, multiline, container, labelBox, hintBox, errorBox, ...rest } = properties;
  const control: Record<string, unknown> = {};
  const base: BoxProperties = {};
  for (const [key, value] of Object.entries(rest))
    (CONTROL_ATTRIBUTES.has(key) || key.startsWith("aria-") ? control : base)[key] = value;
  return (
    <Field
      {...container}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      id={id}
      {...fieldParts(base, { labelBox, hintBox, errorBox })}
    >
      {(attributes) => (
        <Box
          field
          variant="outlined"
          color={error === undefined ? "index" : "error"}
          size="medium"
          state={control.disabled ? "disabled" : undefined}
          {...defined(base)}
          className={classNames(styles.field, multiline && styles.multiline, base.className)}
          {...(multiline && { "data-multiline": "" })}
        >
          {multiline ? (
            <textarea
              rows={3}
              {...(controlAria(control, attributes) as TextareaHTMLAttributes<HTMLTextAreaElement>)}
              className={styles.control}
            />
          ) : (
            <input
              type="text"
              {...(controlAria(control, attributes) as InputHTMLAttributes<HTMLInputElement>)}
              className={styles.control}
            />
          )}
        </Box>
      )}
    </Field>
  );
}
