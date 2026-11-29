import type { CheckboxProperties } from "@sharadox/graphical-user-interface-web-library/checkbox/type";

/** What a radio group tells the checkboxes inside it: their shared name, the choice, and the group's looks. */
export interface RadioGroupContextValue {
  name: string;
  /** The value chosen, or `null` when none is. */
  chosen: string | null;
  /** Chooses a value, or with `null` none (the chosen radio pressed again). */
  choose: (value: string | null) => void;
  disabled?: boolean;
  /** Properties for every checkbox inside (the group's look, then its `checkbox` part); each can change them. */
  look: Partial<CheckboxProperties>;
}
