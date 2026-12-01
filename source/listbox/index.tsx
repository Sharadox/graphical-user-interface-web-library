import { useEffect, useRef, type PointerEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, insidePartProperties, ownProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { floatingBackgroundColor } from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import type { ListboxProperties } from "@sharadox/graphical-user-interface-web-library/listbox/type";
import styles from "./index.module.scss";

/**
 * The list a select or a combobox opens, under its field (its parent element), in the browser's top layer so no
 * ancestor that scrolls or clips can cut it (above the field when there is no room below; exactly as wide as it, long
 * options wrapping and growing taller; coming in with a fade and leaving the same way): an outlined panel, active and
 * on the `background` color's see-through tint with opaque transparency (its alphas mirrored: 15% becomes 85%; `opaqueTransparency={false}` turns it off) like every floating panel (a filled one in its own fill; a `state`,
 * `background` or `backgroundColor` passed wins),
 * of transparent options 4px apart (a `gap` passed wins), the chosen one active (in the others' variant, over their state, no check mark),
 * the keyboard's one lit (`aria-activedescendant` points at it, and it scrolls into view). The pointer moves the
 * light; a click chooses. Focus stays on the field.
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
  // In the top layer while it is on the page (leaving too), by its field, exactly as wide.
  useTopLayer(list, present, { matchWidth: true });
  useEffect(() => {
    list.current?.querySelector("[data-active]")?.scrollIntoView?.({ block: "nearest" });
  }, [active, present]);
  if (!present) return null;
  // On a filled list, its options take the text on its fill (outlined in the list's own color, they wouldn't show).
  const option = insidePartProperties(base, optionPart);
  return (
    <Box
      as="ul"
      variant="outlined"
      color="index"
      size="medium"
      state="active"
      direction="top-to-bottom"
      align="stretch"
      padding={4}
      opaqueTransparency
      {...ownProperties(base, {
        // A background color passed tints it, unless it is filled: then its fill is its own color's.
        backgroundColor: floatingBackgroundColor({
          variant: base.variant ?? "outlined",
          color: base.color,
          backgroundColor: base.backgroundColor,
        }),
        id,
        role: "listbox",
        popover: "manual",
        "aria-labelledby": labelledBy,
        tabIndex: -1,
        ...(leaving && { "data-leaving": "" }),
        onAnimationEnd,
        className: classNames(styles.list, className),
      })}
      ref={list}
    >
      {options.length === 0 && empty !== undefined && <li className={styles.empty}>{empty}</li>}
      {options.map((each, index) => (
        <Box
          key={each.value}
          as="li"
          variant="transparent"
          color="index"
          size="medium"
          justify="space-between"
          gap={8}
          {...ownProperties(option, {
            id: `${id}-${index}`,
            role: "option",
            "aria-selected": each.value === chosen,
            // The chosen option keeps the others' variant and shows the active state, which says it is chosen.
            ...(each.value === chosen && { state: "active" as const }),
            ...(index === active && { "data-active": "" }),
            onPointerMove: () => onActive(index),
            // Pressing an option keeps the focus on the field.
            onPointerDown: (event: PointerEvent) => event.preventDefault(),
            onClick: () => onChoose(index),
            className: classNames(styles.option, option.className),
          })}
        >
          {each.content ?? each.label}
        </Box>
      ))}
      {children}
    </Box>
  );
}
