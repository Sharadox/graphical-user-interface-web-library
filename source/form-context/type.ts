/**
 * A field as its form knows it: its control's id (to focus it), whether its value breaks any of its rules now (shown
 * or not), and what shows its errors.
 */
export interface FormField {
  id: string;
  broken: boolean;
  reveal: () => void;
}

/** What a `Form` hands what is inside it: whether it is sending, and where its fields register. */
export interface FormContextValue {
  /** Sending: its submit buttons are busy, its other buttons and its fields disabled. */
  pending: boolean;
  /** Registers a field (`Field` does it itself); returns what unregisters it. */
  register: (field: FormField) => () => void;
}
