import type { StyleConfiguration } from "@sharadox/style-web-library/definition/type";
import type { ChoiceProperties } from "@sharadox/graphical-user-interface-web-library/choice/type";

/**
 * A style switch builds on its choice (and so on Box): every choice property but what the style library decides (its
 * options, the chosen one, the change), and its own.
 */
export interface StyleSwitchProperties extends Omit<ChoiceProperties, "options" | "value" | "onChange"> {
  /** The styles (`interfaceStyles(INTERFACE)`). */
  configuration: StyleConfiguration;
  /** The group it switches: `color`, `corner`, `line`. */
  group: string;
  /** Each choice's words (`system` is the device's: "Inherit"); a choice without one shows its name. */
  labels?: Readonly<Record<string, string>>;
}
