import type { FormEvent, ReactNode } from "react";
import type { AlertProperties } from "@sharadox/graphical-user-interface-web-library/alert/type";
import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** How sending a form ended: what `onSubmit` or the action gave back, or what it threw. */
export type FormResult = { status: "success"; value: unknown } | { status: "error"; error: unknown };

/**
 * A form builds on Box: every base property reaches the `form` element and wins over its defaults; its own properties
 * say how it sends, and its `errorBox` part takes an alert's.
 */
export interface FormProperties extends Omit<BaseProperties, "onSubmit"> {
  /**
   * Sends it in the page: given the form's data (the submit button pressed included) once no rule breaks. While its
   * promise runs, the form is busy. What it gives back (or throws) is the result.
   */
  onSubmit?: (data: FormData, event: FormEvent<HTMLFormElement>) => unknown;
  /**
   * Where the browser sends it (an address), or a function React runs as the form's action (a Next.js server action):
   * busy while it runs, never run while a rule breaks.
   */
  action?: string | ((data: FormData) => unknown);
  /**
   * Told how sending ended (`onSubmit`'s, or a function action's, value or error). With a function action, it wraps the
   * action, which then works only once the page runs (an action handed on as it is also works before).
   */
  onResult?: (result: FormResult) => void;
  /** What went wrong with the whole form, in an error alert before its fields. */
  error?: ReactNode;
  /** The error alert (in the error color by default): every alert property, after the form's look. */
  errorBox?: Omit<AlertProperties, "children">;
  children?: ReactNode;
}
