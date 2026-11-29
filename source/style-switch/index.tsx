"use client";
import { useStyle } from "@sharadox/style-web-library/use-style";
import { Choice } from "@sharadox/graphical-user-interface-web-library/choice";
import type { StyleSwitchProperties } from "@sharadox/graphical-user-interface-web-library/style-switch/type";
import { defined } from "@sharadox/graphical-user-interface-web-library/box";

/**
 * A switch for one style group (color, corner, line…): a `Choice` of its options, the chosen one active. The choice
 * applies to the whole page at once and is remembered. Medium by default, like the buttons of the header it sits in.
 * It builds on its choice (and so on Box): every choice property works and reaches it.
 *
 * @example
 * <StyleSwitch configuration={STYLES} group="color" label="Color" labels={{ system: "Inherit", white: "White", black: "Black" }} />
 */
export function StyleSwitch({ configuration, group, labels = {}, ...base }: StyleSwitchProperties) {
  const { choice, choices, choose } = useStyle(configuration, group);
  return (
    <Choice
      size="medium"
      {...defined(base)}
      options={choices.map((entry) => ({ value: entry.name, label: labels[entry.name] ?? entry.name }))}
      value={choice}
      onChange={choose}
    />
  );
}
