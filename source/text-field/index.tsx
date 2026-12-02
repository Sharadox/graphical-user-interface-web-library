"use client";
import {
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type MouseEvent,
  type TextareaHTMLAttributes,
} from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { BoxProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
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
 * optional prefix and suffix sections, and its hint and error list under it. One line by default; `multiline` makes it
 * a text area. Its `rules` check what is typed, live once it was typed into and left (see `Field`).
 *
 * It builds on Box: every base property goes to the field box and wins over its defaults, while the input's own
 * attributes (`name`, `type`, `value`, `placeholder`, `onChange`, `onFocus`…) and every `aria-*` go to the input (an
 * `aria-describedby` joins the hint's and the error's). Its parts, each with every base property after the field
 * box's color, color style, corner, line, size and glass: `container` (the column around everything), `labelBox`
 * (always a `<label>`), `hintBox` and `errorBox`.
 *
 * A password field (`type="password"`) has a button in its suffix (after any suffix given) that shows the password
 * and hides it again: named by `showPasswordLabel` and pressed while it shows (`aria-pressed`), it keeps the focus in
 * the input when pressed. It is a part, `passwordButton`: a square transparent `Button` with no background, index (the error's
 * color with an error; on a filled field the text on its fill) and in the index state, taking the field box's color,
 * color style, corner, line, size and glass, then its own.
 *
 * @example
 * <TextField label="Email" type="email" name="email" error={error} />
 * <TextField label="Price" type="number" prefix="€" />
 * <TextField label="Message" multiline rows={6} />
 * <TextField label="Password" type="password" showPasswordLabel="Show Password" />
 * <TextField label="Name" rules={[{ test: (value) => value.trim() !== "", message: "Write a name." }]} />
 */
export function TextField(properties: TextFieldProperties) {
  const {
    label,
    hideLabel,
    hint,
    error,
    rules,
    validityMessages,
    id,
    multiline,
    container,
    labelBox,
    hintBox,
    errorBox,
    showPasswordLabel = "Show Password",
    passwordButton,
    ...rest
  } = properties;
  // Whether a password shows as text.
  const [shown, setShown] = useState(false);
  const control: Record<string, unknown> = {};
  const base: BoxProperties = {};
  for (const [key, value] of Object.entries(rest))
    (CONTROL_ATTRIBUTES.has(key) || key.startsWith("aria-") ? control : base)[key] = value;
  const password = !multiline && control.type === "password";
  // What is typed, which the rules check: the value given, or what the field holds.
  const [own, setOwn] = useState(control.defaultValue === undefined ? "" : String(control.defaultValue));
  const text = control.value === undefined ? own : String(control.value);
  const onChange = control.onChange as ((event: ChangeEvent<HTMLInputElement>) => void) | undefined;
  control.onChange = (event: ChangeEvent<HTMLInputElement>) => {
    setOwn(event.target.value);
    onChange?.(event);
  };
  return (
    <Field
      {...container}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      rules={rules}
      validityMessages={validityMessages}
      value={text}
      id={id}
      {...fieldParts(base, { labelBox, hintBox, errorBox })}
    >
      {(attributes) => {
        // Index by default, the error's color while the error list shows.
        const color = attributes["aria-invalid"] ? "error" : "index";
        // While it has errors, the error color over any color passed; fixed, the passed one comes back.
        const look = attributes["aria-invalid"] ? { ...base, color: "error" } : base;
        return (
          <Box
            field
            variant="outlined"
            color={color}
            size={32}
            state={control.disabled ? "disabled" : undefined}
            {...defined(look)}
            {...(password && {
              suffix: (
                <>
                  {base.suffix}
                  <Button
                    variant="transparent"
                    background="none"
                    color={color}
                    size={32}
                    state="index"
                    square
                    icon={shown ? "eye-off" : "eye"}
                    {...(ownProperties(insidePartProperties(look, passwordButton as PartProperties), {
                      ...(control.disabled === true && { disabled: true }),
                      "aria-label": showPasswordLabel,
                      "aria-pressed": shown,
                      "aria-controls": attributes.id,
                      // Pressed, it leaves the focus in the input, where the typing goes on.
                      onMouseDown: (event: MouseEvent) => event.preventDefault(),
                      onClick: () => setShown(!shown),
                    }) as Partial<ButtonProperties>)}
                  />
                </>
              ),
            })}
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
                {...(password && shown && { type: "text" })}
                className={styles.control}
              />
            )}
          </Box>
        );
      }}
    </Field>
  );
}
