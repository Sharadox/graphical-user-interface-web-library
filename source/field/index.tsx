"use client";
import {
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
} from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insideLook, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { FormContext } from "@sharadox/graphical-user-interface-web-library/form-context";
import { InterfaceWords } from "@sharadox/graphical-user-interface-web-library/interface-words";
import { validityMessage } from "@sharadox/graphical-user-interface-web-library/validity-message";
import type { ValidityMessages } from "@sharadox/graphical-user-interface-web-library/validity-message/type";
import type {
  FieldCheck,
  FieldControl,
  FieldParts,
  FieldProperties,
  FieldRule,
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
 * What a value breaks of the rules: the message of every rule it doesn't pass, in the rules' order (none for a value
 * that passes them all). The same check a field shows, for checking a whole form before sending it.
 *
 * @example
 * fieldErrors("abc", [{ test: (value) => value.length >= 8, message: "At least 8 characters." }]); // ["At least 8 characters."]
 */
export function fieldErrors<Value>(value: Value, rules: ReadonlyArray<FieldRule<Value>> = []): ReactNode[] {
  return rules.filter((rule) => !rule.test(value)).map((rule) => rule.message);
}

/** How long the error list waits, once typing settles, before it is announced. */
const ANNOUNCEMENT_MILLISECONDS = 1000;

/** The words of a message (text, numbers, and what elements hold), as a screen reader would say them. */
function wordsOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return wordsOf(node.props.children);
  return "";
}

/**
 * What a field's polite live region says: its error list's words, once the value and the list have stayed the same for
 * about a second (typing settled), and only when they changed since last said (nothing when fixed). Not the list it starts with.
 */
function useAnnouncement(messages: readonly ReactNode[], value: unknown): string {
  const words = messages
    .map(wordsOf)
    .filter((each) => each !== "")
    .join(" ");
  const said = useRef(words);
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      if (words === said.current) return;
      said.current = words;
      setAnnouncement(words);
    }, ANNOUNCEMENT_MILLISECONDS);
    return () => clearTimeout(timer);
    // Each change of the value (a key typed) waits again, whatever the list.
  }, [words, value]);
  return announcement;
}

/**
 * What the browser's own checks (`required`, `type="email"`, `min`, `pattern`…) find wrong with a control, in the
 * library's words: its message, or none.
 */
function browserMessage(id: string | undefined, messages: ValidityMessages): string {
  const control = id === undefined ? null : document.getElementById(id);
  if (!control || !("validity" in control)) return "";
  return validityMessage(control as HTMLInputElement, messages);
}

/**
 * When a field's rules show, and what its error list holds: the `error` passed (always), then, once checking, what
 * the browser's own checks find wrong with its control (given its `id`: `required`, `type="email"`, `min`, `maxLength`,
 * `pattern`…, in the library's words: `validityMessages` over the site's `InterfaceWords`, English by default), then the message of every rule the `value` breaks. Checking starts once the
 * value has changed (or something was typed) and the field is left (`leave`, with the focus going outside the field's
 * box), or on `reveal` (a submit attempt); from then on every change is checked. `Field` uses it itself; a piece that
 * needs to know before drawing its field whether it is invalid (to color more than the field box) calls it and passes
 * the result as the field's `check`. `broken` says whether the value breaks a rule (or the browser's checks) now,
 * shown or not (what a `Form` checks before sending).
 *
 * @example
 * const check = useFieldCheck({ error, rules, value });
 * <Field label="Visit" check={check}>…</Field>
 */
export function useFieldCheck<Value>({
  error,
  rules,
  value,
  id,
  validityMessages,
}: Pick<FieldProperties<Value>, "error" | "rules" | "value" | "id" | "validityMessages">): FieldCheck {
  // The library's words for the browser's checks: the field's own over the site's (English by default).
  const words = useContext(InterfaceWords).validity;
  const validityWords = { ...words, ...validityMessages };
  // What the words say, to know when they change (a function by its source).
  const validityKey = JSON.stringify(validityWords, (_, each: unknown) =>
    typeof each === "function" ? String(each) : each,
  );
  const [first] = useState(value);
  const [changed, setChanged] = useState(false);
  if (!changed && !Object.is(value, first)) setChanged(true);
  // Something typed, kept without a render: a render while the input's own event runs (a browser renders between its
  // listeners) would draw the control with its old text and undo what was just put in it.
  const typedSomething = useRef(false);
  const [checking, setChecking] = useState(false);
  // What the browser's checks say of the control, read after every render and once each event is done (the control
  // may hold its own value, which changes without a render).
  const [browser, setBrowser] = useState("");
  // Set only when it changed: a state set to the same value in an effect run after every render can render again
  // and again.
  const said = useRef("");
  const measure = useCallback(() => {
    const message = browserMessage(id, validityWords);
    if (message === said.current) return;
    said.current = message;
    setBrowser(message);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the messages change only when their words do.
  }, [id, validityKey]);
  useEffect(measure);
  const reveal = useCallback(() => {
    measure();
    setChecking(true);
  }, [measure]);
  const broken = [...(browser === "" ? [] : [browser]), ...fieldErrors(value as Value, rules)];
  const messages = [...(error === undefined ? [] : [error]), ...(checking ? broken : [])];
  return {
    messages,
    invalid: messages.length > 0,
    broken: broken.length > 0,
    reveal,
    // Left for somewhere outside it, after a change: the rules start to show.
    leave: (event) => {
      if ((changed || typedSomething.current) && !event.currentTarget.contains(event.relatedTarget as Node | null))
        setChecking(true);
    },
    // Typing counts as a change, even when the value stays the same (words typed in a combobox, nothing chosen); the
    // browser's checks are read again once the event is done.
    typed: () => {
      typedSomething.current = true;
      setTimeout(measure, 0);
    },
  };
}

/**
 * A form control with its label above it and its hint and error list under it, all linked for assistive technology:
 * the label names the control, the hint and the error list describe it, and an error marks it invalid. The control is
 * drawn by `children`, which receives the attributes to spread on it. The label's id is the control's plus `-label`.
 *
 * While it has errors the whole field (its box, label, hint and error list) is in the error color, over any color
 * passed, which comes back once nothing is wrong. The error list (a `ul`, an item per thing wrong) holds the `error` passed, which always shows,
 * then what the browser's own checks find wrong with the control (`required`, `type="email"`, `min`, `max`, `minLength`,
 * `maxLength`, `pattern`, `step`…, in the library's words: `validityMessages` over the site's `InterfaceWords`, English
 * by default; a `Form` leaves them to its fields), then the message of every `rule` the `value` breaks. The rules are checked once the value has changed and the field
 * was left (focused and left untouched, nothing shows), or once its form is submitted or the browser finds a control
 * in it invalid; from then on on every change, so the list follows what is still wrong, and goes once nothing is.
 * Inside a `Form`, it registers itself (its control's id, whether its rules break, what reveals them): the form reveals
 * every field's errors on a submit attempt, focuses the first broken field and sends nothing while a rule breaks.
 * Its changes are announced politely to screen readers (a visually hidden live region) once typing settles, about a
 * second after the last change, and only when the list's words changed since last said.
 *
 * It builds on Box: its box (a column around the label, the control and the messages) takes every base property,
 * which wins over its defaults. Its parts, each with every base property after the field's color, color style,
 * corner, line, size and glass: `labelBox` (always a `<label>`), `hintBox` and `errorBox`.
 *
 * @example
 * <Field label="Email" hint="We never share it." error={error}>{(control) => <input {...control} type="email" />}</Field>
 * <Field label="Code" validityMessages={{ tooShort: "Use pelo menos {minimum} caracteres." }}>{(control) => <input {...control} minLength={6} />}</Field>
 * <Field label="Password" value={password} rules={[{ test: (value) => value.length >= 8, message: "At least 8 characters." }]}>
 *   {(control) => <input {...control} value={password} onChange={(event) => setPassword(event.target.value)} />}
 * </Field>
 */
export function Field<Value = string>({
  label,
  hideLabel,
  hint,
  error,
  rules,
  validityMessages,
  value,
  check,
  id,
  labelBox,
  hintBox,
  errorBox,
  children,
  ...base
}: FieldProperties<Value>) {
  const made = useId();
  const controlId = id ?? made;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const own = useFieldCheck({ error, rules, value, id: controlId, validityMessages });
  const { messages, invalid, broken, reveal, leave, typed } = check ?? own;
  const announcement = useAnnouncement(messages, value);
  // In a Form, it registers itself, so the form checks its rules before sending and focuses it when they break.
  const form = useContext(FormContext);
  useEffect(() => form?.register({ id: controlId, broken, reveal }), [form, controlId, broken, reveal]);
  useEffect(() => {
    const form = document.getElementById(controlId)?.closest("form");
    if (!form) return;
    form.addEventListener("submit", reveal);
    return () => form.removeEventListener("submit", reveal);
  }, [controlId, reveal]);
  const describedBy = [hint !== undefined && hintId, invalid && errorId].filter(Boolean).join(" ");
  const control: FieldControl = {
    id: controlId,
    ...(describedBy && { "aria-describedby": describedBy }),
    ...(invalid && { "aria-invalid": true }),
  };
  const onBlur = base.onBlur as ((event: FocusEvent<HTMLElement>) => void) | undefined;
  // While it has errors, the whole field is in the error color, over any color passed (to it or its parts); fixed, the
  // passed color comes back.
  const look = invalid ? { ...base, color: "error" } : base;
  const uncolored = (part: PartProperties | undefined) => (invalid && part ? { ...part, color: undefined } : part);
  // Its label and hint sit inside it: on its fill, they take the text on it.
  const parts = fieldParts(insideLook(look), {
    labelBox: uncolored(labelBox),
    hintBox: uncolored(hintBox),
    errorBox: uncolored(errorBox),
  });
  return (
    <Box
      direction="top-to-bottom"
      align="stretch"
      textAlign="start"
      gap={8}
      {...defined(look)}
      onBlur={(event: FocusEvent<HTMLElement>) => {
        onBlur?.(event);
        leave(event);
      }}
      onInputCapture={typed}
      onInvalidCapture={reveal}
    >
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
      {invalid && (
        <Box
          as="ul"
          role="list"
          color="error"
          direction="top-to-bottom"
          align="stretch"
          justify="start"
          textAlign="start"
          gap={4}
          {...parts.errorBox}
          id={errorId}
          className={classNames(styles.message, styles.errors, errorBox?.className)}
        >
          {messages.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </Box>
      )}
      <span aria-live="polite" className={styles.announcement} data-field-announcement="">
        {announcement}
      </span>
    </Box>
  );
}
