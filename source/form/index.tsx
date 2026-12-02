"use client";
import { useFormStatus } from "react-dom";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Alert } from "@sharadox/graphical-user-interface-web-library/alert";
import { Box, insideLook, ownProperties, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { FormContext } from "@sharadox/graphical-user-interface-web-library/form-context";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { FormField } from "@sharadox/graphical-user-interface-web-library/form-context/type";
import type { FormProperties, FormResult } from "@sharadox/graphical-user-interface-web-library/form/type";
import styles from "./index.module.scss";

interface InsideProperties {
  /** Sending, either way. */
  pending: boolean;
  /** Told whether React runs the form's action. */
  onActing: (acting: boolean) => void;
  register: (field: FormField) => () => void;
  alert: ReactNode;
  children: ReactNode;
}

/** What is inside the form: it knows whether React runs the form's action, so the whole form is busy either way. */
function Inside({ pending, onActing, register, alert, children }: InsideProperties) {
  const acting = useFormStatus().pending;
  useEffect(() => onActing(acting), [acting, onActing]);
  return (
    <FormContext.Provider value={{ pending, register }}>
      {alert}
      <fieldset disabled={pending} className={styles.fields}>
        {children}
      </fieldset>
    </FormContext.Provider>
  );
}

/** Whether a variant draws a surface (filled or outlined), which holds its content padded. */
const isSurface = (variant: unknown) => variant === "filled" || variant === "outlined";

/** The standard padding (16) wherever the form's variant draws a surface, for every width or per breakpoint. */
function surfacePadding(variant: FormProperties["variant"]): Pick<FormProperties, "padding"> {
  if (variant === undefined) return {};
  if (typeof variant !== "object") return isSurface(variant) ? { padding: 16 } : {};
  return {
    padding: Object.fromEntries(Object.entries(variant).map(([width, each]) => [width, isSurface(each) ? 16 : 0])),
  };
}

/** Two elements in the page's order. */
const pageOrder = (first: Element, second: Element) =>
  first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/**
 * A form that checks its fields before sending. Every field inside registers itself (`Field` does, and so every piece
 * built on it: text fields, selects, number, phone and tag fields…; through `FormContext`). On a submit attempt it
 * reveals every field's errors, even of fields never touched, and while any field's `rules` break it sends nothing: it
 * focuses the first broken field (in the page's order) instead. The browser's own checks (`required`, `type="email"`,
 * `min`, `max`, `minLength`, `maxLength`, `pattern`…) don't stop it with the browser's bubble (`noValidate`): they are
 * rules of each field, shown in its own error list with the same timing, in the library's words (see `Field`); a control outside any field that they find
 * invalid blocks the sending too, and the browser says why (its bubble, on that control).
 *
 * Nothing broken, it sends: through `onSubmit` (given the form's data; the page stays), through a function `action`
 * (React's form action: a Next.js server action), or, with neither, the browser's own way to its `action` address.
 * While `onSubmit`'s promise or the action runs, the form is busy (`aria-busy`): its submit buttons show the spinner,
 * its other buttons and every field are disabled (a `fieldset` around them), and the focus a button lost comes back
 * once it is done. `onResult` then hears how it ended. A form-level `error` shows in an error alert before the fields.
 *
 * It builds on Box: every base property reaches the `form` (a column, its items stretched, 16 apart, text from the
 * start; padded 16 wherever its variant draws a surface, filled or outlined, and not when transparent or with none)
 * and wins. Its part, `errorBox` (an `Alert` in the error color), takes the form's color style, corner, line,
 * size and glass, then its own.
 *
 * @example
 * <Form onSubmit={(data) => save(data)} onResult={(result) => result.status === "success" && notify("Saved.")} error={problem}>
 *   <TextField label="Name" name="name" value={name} onChange={(event) => setName(event.target.value)} rules={[{ test: (value) => value !== "", message: "Required." }]} />
 *   <Button type="submit">Save</Button>
 * </Form>
 * <Form action={updateProfile}>…</Form> // a Next.js server action
 * <Form variant="outlined" onSubmit={send}><TextField label="Email" name="email" type="email" required /></Form> // padded 16
 */
export function Form({ onSubmit, action, onResult, error, errorBox, children, ...base }: FormProperties) {
  // The fields registered now (one set for the form's life, changed in place).
  const [fields] = useState(() => new Set<FormField>());
  const register = (field: FormField) => {
    fields.add(field);
    return () => void fields.delete(field);
  };
  const [sending, setSending] = useState(false);
  const [acting, setActing] = useState(false);
  const pending = sending || acting;
  const revealAll = () => {
    for (const field of fields) field.reveal();
  };
  const report = async (run: () => unknown) => {
    let result: FormResult;
    try {
      result = { status: "success", value: await run() };
    } catch (problem) {
      result = { status: "error", error: problem };
    }
    onResult?.(result);
  };
  const submit = async (event: FormEvent<HTMLElement>) => {
    // The caller's own capturing handler stopped it.
    if (event.defaultPrevented) return;
    revealAll();
    const form = event.currentTarget as HTMLFormElement;
    const ofFields = [...fields]
      .filter((field) => field.broken)
      .map((field) => document.getElementById(field.id))
      .filter((element) => element !== null);
    // The browser's own checks, which it leaves to the form (`noValidate`): a control outside any field breaks too.
    const known = new Set([...fields].map((field) => field.id));
    const others = [...form.elements].filter((element) => {
      const control = element as HTMLInputElement;
      return !known.has(control.id) && control.willValidate && !control.validity.valid;
    }) as HTMLElement[];
    const broken = [...ofFields, ...others].sort(pageOrder);
    if (broken.length > 0) {
      event.preventDefault();
      const first = broken[0]!;
      // A field shows its own errors; a control outside any has the browser say what is wrong with it.
      if (known.has(first.id)) first.focus();
      else (first as HTMLInputElement).reportValidity();
      return;
    }
    if (!onSubmit) return;
    event.preventDefault();
    const data = new FormData(form, (event.nativeEvent as SubmitEvent).submitter);
    // Disabled while it runs, the focused button loses the focus: it gets it back after, unless it went elsewhere.
    const focused = document.activeElement as HTMLElement;
    setSending(true);
    await report(() => onSubmit(data, event as FormEvent<HTMLFormElement>));
    setSending(false);
    if (document.activeElement === document.body) focused.focus();
  };
  // A function action with a result hook runs inside it; otherwise React gets it as it is.
  const formAction = typeof action === "function" && onResult ? (data: FormData) => report(() => action(data)) : action;
  const alertLook = partProperties({ ...insideLook(base), color: undefined }, errorBox as PartProperties);
  return (
    <Box
      as="form"
      direction="top-to-bottom"
      align="stretch"
      textAlign="start"
      gap={16}
      {...surfacePadding(base.variant)}
      noValidate
      {...ownProperties(base, {
        action: formAction,
        ...(pending && { "aria-busy": true }),
        onSubmit: submit,
        onInvalidCapture: revealAll,
      })}
    >
      <Inside
        pending={pending}
        onActing={setActing}
        register={register}
        alert={
          error !== undefined && (
            <Alert color="error" {...alertLook}>
              {error}
            </Alert>
          )
        }
      >
        {children}
      </Inside>
    </Box>
  );
}
