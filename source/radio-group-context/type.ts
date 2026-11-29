import type { InteractiveLook } from "@sharadox/graphical-user-interface-web-library/box/type";

/** What a radio group tells the checkboxes inside it: their shared name, the choice, and the group's looks. */
export interface RadioGroupContextValue {
  name: string;
  /** The value chosen, if any. */
  chosen: string | undefined;
  choose: (value: string) => void;
  disabled?: boolean;
  /** Looks for every checkbox inside, each of which can change them for itself. */
  look: InteractiveLook;
}
