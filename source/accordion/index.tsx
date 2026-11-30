"use client";
import { useId, useState } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import {
  Box,
  defined,
  insideLook,
  insidePartProperties,
  isFilled,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import type { AccordionProperties } from "@sharadox/graphical-user-interface-web-library/accordion/type";
import styles from "./index.module.scss";

/**
 * An accordion: titles that open and close their content, smoothly (its height grows and shrinks). Each title is a
 * heading holding a button, which says whether its region is open; a closed region is inert. One item open at a time,
 * or several with `multiple`.
 *
 * It builds on Box: every base property reaches the whole accordion (a column) and wins. Its parts take its color,
 * color style, corner, line, size and glass, then their own: `item` (each item's box, outlined index by default),
 * `heading`, `summary` (the button that opens an item) and `contentBox`; on a filled accordion, or a filled item, those
 * drawn on the fill take the text on it (`inherit`).
 *
 * @example
 * <Accordion items={[{ value: "price", title: "How much is it?", content: <p>…</p> }]} />
 */
export function Accordion({
  items,
  multiple,
  open,
  defaultOpen = [],
  onChange,
  headingLevel = 3,
  item: itemBox,
  heading,
  summary,
  contentBox,
  ...base
}: AccordionProperties) {
  const id = useId();
  const [own, setOwn] = useState<readonly string[]>(defaultOpen);
  const current = open ?? own;
  // What is drawn on each item: on a filled accordion, or a filled item, the text on the fill.
  const onItem = isFilled(itemBox?.variant) ? { ...base, color: "inherit" } : insideLook(base);
  const toggle = (value: string) => {
    const next = current.includes(value)
      ? current.filter((entry) => entry !== value)
      : multiple
        ? [...current, value]
        : [value];
    if (open === undefined) setOwn(next);
    onChange?.(next);
  };
  return (
    <Box direction="top-to-bottom" align="stretch" gap={8} {...defined(base)}>
      {items.map((item, index) => {
        const expanded = current.includes(item.value);
        return (
          <Box
            key={item.value}
            variant="outlined"
            color="index"
            size="medium"
            direction="top-to-bottom"
            align="stretch"
            {...insidePartProperties(base, itemBox)}
          >
            <Box
              as={`h${headingLevel}`}
              {...partProperties(onItem, heading)}
              className={classNames(styles.heading, heading?.className)}
            >
              <Box
                justify="space-between"
                gap={16}
                textAlign="start"
                {...ownProperties(partProperties(onItem, summary), {
                  as: "button",
                  type: "button",
                  id: `${id}-${index}`,
                  "aria-expanded": expanded,
                  "aria-controls": `${id}-${index}-region`,
                  onClick: () => toggle(item.value),
                  className: classNames(styles.button, summary?.className),
                })}
              >
                <span>{item.title}</span>
                <Icon name="chevron-down" className={styles.chevron} />
              </Box>
            </Box>
            <div
              id={`${id}-${index}-region`}
              role="region"
              aria-labelledby={`${id}-${index}`}
              {...(expanded ? { "data-open": "" } : { inert: true })}
              className={styles.region}
            >
              <div className={styles.inner}>
                <Box
                  direction="top-to-bottom"
                  align="stretch"
                  textAlign="start"
                  {...partProperties(onItem, contentBox)}
                  className={classNames(styles.content, contentBox?.className)}
                >
                  {item.content}
                </Box>
              </div>
            </div>
          </Box>
        );
      })}
    </Box>
  );
}
