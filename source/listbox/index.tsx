import { useEffect, useRef, type AnimationEvent, type PointerEvent } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import type { ListboxProperties } from "@sharadox/graphical-user-interface-web-library/listbox/type";
import styles from "./index.module.scss";

/**
 * The list a select or a combobox opens, under its field (coming in with a fade and leaving the same way): an
 * outlined glass panel of options, the chosen one with a check, the keyboard's one lit (`aria-activedescendant` points
 * at it, and it scrolls into view). The pointer moves the light; a click chooses. Focus stays on the field.
 *
 * It builds on Box: every base property reaches the list (a `ul` by default) and wins over its defaults. Its part:
 * `option`, every option's own properties (an `li` box by default), taking the list's look first.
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
  onAnimationEnd: ended,
  children,
  ...base
}: ListboxProperties) {
  const list = useRef<HTMLUListElement>(null);
  const { present, leaving, onAnimationEnd } = usePresence(open);
  useEffect(() => {
    list.current?.querySelector("[data-active]")?.scrollIntoView?.({ block: "nearest" });
  }, [active, present]);
  if (!present) return null;
  const option = partProperties(base, optionPart);
  return (
    <Box
      as="ul"
      variant="outlined"
      color="foreground"
      direction="top-to-bottom"
      align="stretch"
      padding={4}
      {...base}
      ref={list}
      id={id}
      role="listbox"
      aria-labelledby={labelledBy}
      tabIndex={-1}
      {...(leaving && { "data-leaving": "" })}
      onAnimationEnd={(event: AnimationEvent<HTMLElement>) => {
        ended?.(event);
        onAnimationEnd(event);
      }}
      className={classNames(styles.list, className)}
    >
      {options.length === 0 && empty !== undefined && <li className={styles.empty}>{empty}</li>}
      {options.map((each, index) => (
        <Box
          key={each.value}
          as="li"
          justify="space-between"
          gap={8}
          {...option}
          id={`${id}-${index}`}
          role="option"
          aria-selected={each.value === chosen}
          {...(index === active && { "data-active": "" })}
          onPointerMove={() => onActive(index)}
          // Pressing an option keeps the focus on the field.
          onPointerDown={(event: PointerEvent) => event.preventDefault()}
          onClick={() => onChoose(index)}
          className={classNames(styles.option, option.className)}
        >
          {each.label}
          {each.value === chosen && <Icon name="check" />}
        </Box>
      ))}
      {children}
    </Box>
  );
}
