"use client";
import { useId, useState, type KeyboardEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type { TabsProperties } from "@sharadox/graphical-user-interface-web-library/tabs/type";
import styles from "./index.module.scss";

const STEPS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

/**
 * Tabs: a row of transparent tab buttons (the chosen one active) over the chosen tab's panel. As the ARIA tabs pattern asks, the
 * row is one stop in the tab order; the arrow keys choose the next or previous tab (wrapping around) and Home and End
 * the first and last; the panel is named by its tab and can be reached with Tab.
 *
 * It builds on Box: every base property reaches the whole tabs box (a column) and wins. Its parts take its color,
 * color style, corner, line, size and glass, then their own: `list` (the tab list), `tab` (every tab: its variant,
 * its state until chosen, then active…) and `panel`.
 *
 * @example
 * <Tabs label="Account" tabs={[{ value: "profile", label: "Profile", content: <Profile /> }, …]} />
 */
export function Tabs({ label, tabs, value, defaultValue, onChange, list, tab, panel, ...base }: TabsProperties) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue ?? tabs[0]!.value);
  const chosen = value ?? own;
  const index = Math.max(
    0,
    tabs.findIndex((each) => each.value === chosen),
  );
  const choose = (next: number) => {
    const picked = tabs[next]!;
    if (value === undefined) setOwn(picked.value);
    onChange?.(picked.value);
  };
  const move = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : step === undefined
            ? undefined
            : (index + step + tabs.length) % tabs.length;
    if (next === undefined) return;
    event.preventDefault();
    choose(next);
    (event.currentTarget as HTMLElement)
      .closest('[role="tablist"]')!
      .querySelectorAll<HTMLElement>('[role="tab"]')
      [next]!.focus();
  };
  const tabProperties = insidePartProperties(base, tab);
  return (
    <Box direction="top-to-bottom" align="stretch" gap={16} {...defined(base)}>
      <Box
        gap={4}
        justify="start"
        wrap="wrap"
        {...insidePartProperties(base, list)}
        role="tablist"
        aria-label={label}
        className={classNames(
          list?.variant === undefined && styles.lined,
          // Its line runs straight whatever corner it is given; an outline of its own follows a corner passed.
          (list?.variant === undefined || list?.corner === undefined) && styles.straight,
          list?.padding === undefined && styles.padded,
          list?.className,
        )}
      >
        {tabs.map((each, at) => (
          <Button
            key={each.value}
            variant="transparent"
            color="index"
            size="medium"
            {...ownProperties(tabProperties, {
              // The chosen tab keeps the others' variant and shows the active state, still taking clicks.
              chosen: at === index,
              icon: each.icon ?? tab?.icon,
              id: `${id}-tab-${at}`,
              role: "tab",
              "aria-selected": at === index,
              "aria-controls": `${id}-panel`,
              tabIndex: at === index ? 0 : -1,
              onClick: () => choose(at),
              onKeyDown: move,
            })}
          >
            {each.label}
          </Button>
        ))}
      </Box>
      <Box
        direction="top-to-bottom"
        align="stretch"
        textAlign="start"
        {...insidePartProperties(base, panel)}
        key={index}
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${index}`}
        tabIndex={0}
        className={classNames(styles.panel, panel?.className)}
      >
        {tabs[index]!.content}
      </Box>
    </Box>
  );
}
