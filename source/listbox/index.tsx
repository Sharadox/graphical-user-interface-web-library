import { useEffect, useRef, type PointerEvent } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, ownProperties, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import type { ListboxProperties } from "@sharadox/graphical-user-interface-web-library/listbox/type";
import styles from "./index.module.scss";

/**
 * The list a select or a combobox opens, under its field (its parent element), in the browser's top layer so no
 * ancestor that scrolls or clips can cut it (above the field when there is no room below; at least as wide as it;
 * coming in with a fade and leaving the same way): an
 * outlined glass panel of options, the chosen one active (in the others' variant, over their state) with a check, the keyboard's one lit (`aria-activedescendant` points
 * at it, and it scrolls into view). The pointer moves the light; a click chooses. Focus stays on the field.
 *
 * It builds on Box: every base property reaches the list (a `ul` by default) and wins over its defaults. Its part:
 * `option`, every option's own properties (an `li` box by default), taking the list's look first (on a filled list,
 * the text on its fill: `color="inherit"`).
 *
 * @example
 * <Listbox open={open} id={listId} labelledBy={labelId} options={options} chosen={value} active={active} onActive={setActive} onChoose={choose} option={{ corner: "square" }} />
 */
export function Listbox({
  open,
  id,
  labelledBy,
  options,
  chosen,
  active,
  onActive,
  onChoose,
  empty,
  option: optionPart,
  className,
  children,
  ...base
}: ListboxProperties) {
  const list = useRef<HTMLUListElement>(null);
  const { present, leaving, onAnimationEnd } = usePresence(open);
  // In the top layer while it is on the page (leaving too), by its field, at least as wide.
  useTopLayer(list, present, { matchWidth: true });
  useEffect(() => {
    list.current?.querySelector("[data-active]")?.scrollIntoView?.({ block: "nearest" });
  }, [active, present]);
  if (!present) return null;
  // On a filled list, its options take the text on its fill (outlined in the list's own color, they wouldn't show).
  const option = partProperties(base.variant === "filled" ? { ...base, color: "inherit" } : base, optionPart);
  return (
    <Box
      as="ul"
      variant="outlined"
      color="index"
      size="medium"
      direction="top-to-bottom"
      align="stretch"
      padding={4}
      {...ownProperties(base, {
        id,
        role: "listbox",
        popover: "manual",
        "aria-labelledby": labelledBy,
        tabIndex: -1,
        ...(leaving && { "data-leaving": "" }),
        onAnimationEnd,
        className: classNames(styles.list, base.variant === undefined && styles.frosted, className),
      })}
      ref={list}
    >
      {options.length === 0 && empty !== undefined && <li className={styles.empty}>{empty}</li>}
      {options.map((each, index) => (
        <Box
          key={each.value}
          as="li"
          variant="outlined"
          color="index"
          size="medium"
          justify="space-between"
          gap={8}
          {...ownProperties(option, {
            id: `${id}-${index}`,
            role: "option",
            "aria-selected": each.value === chosen,
            // The chosen option keeps the others' variant and shows the active state (and its check).
            ...(each.value === chosen && { state: "active" as const }),
            ...(index === active && { "data-active": "" }),
            onPointerMove: () => onActive(index),
            // Pressing an option keeps the focus on the field.
            onPointerDown: (event: PointerEvent) => event.preventDefault(),
            onClick: () => onChoose(index),
            className: classNames(styles.option, option.className),
          })}
        >
          {each.label}
          {each.value === chosen && <Icon name="check" />}
        </Box>
      ))}
      {children}
    </Box>
  );
}
