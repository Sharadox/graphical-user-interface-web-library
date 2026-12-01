"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { Box, defined, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { controlAria, splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { Field } from "@sharadox/graphical-user-interface-web-library/field";
import { floatingVariant } from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { Listbox } from "@sharadox/graphical-user-interface-web-library/listbox";
import type { ComboboxProperties } from "@sharadox/graphical-user-interface-web-library/combobox/type";
import styles from "./index.module.scss";

/** Lower case without accents, so "Loulé" is found by "loule". */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/**
 * Whether an option's words contain what was typed, ignoring case and accents.
 *
 * @example
 * matches("Loulé", "loule"); // true
 */
export function matches(label: string, typed: string): boolean {
  return plain(label).includes(plain(typed));
}

/**
 * A combobox: a text field that filters its options as you type (ignoring case and accents) and opens a `Listbox`
 * of the ones that match. The arrows, Home and End move, Enter chooses, Escape closes and puts back the chosen
 * option's words, and a click outside closes. With a `name`, the chosen value goes in a hidden field for forms. Its
 * `rules` check the chosen value, once something was typed and it was left (see `Field`).
 *
 * It builds on Box: every base property reaches its field box (but every `aria-*`, which goes to its input, an
 * `aria-describedby` joining the hint's and the error's) (a `div` by default; `className` too) and wins over
 * its defaults (outlined, index or the error color, its content spaced between: the input, then the chevron, which
 * only shows what it does, so it is no section of its own). Its parts: `listbox`, the options list's own
 * properties (a `Listbox`), and `option`, every option's; each takes the look of the box it sits in first: the list its
 * field's variant too (a filled red combobox opens a filled red list; an inline one, or a transparent one with no
 * background, an outlined list), active on the background color's see-through tint with opaque transparency (its alphas mirrored: 15% becomes 85%; `opaqueTransparency={false}` turns it off) like every floating panel, and in the error color while there is an error. The field box
 * looks pressed (`active`) while its list is open.
 *
 * @example
 * <Combobox label="City" name="city" options={cities} empty="No city found." option={{ corner: "square" }} />
 */
export function Combobox(properties: ComboboxProperties) {
  const {
    label,
    hideLabel,
    hint,
    error,
    rules,
    options,
    value,
    defaultValue,
    onChange,
    name,
    placeholder,
    empty,
    disabled,
    id,
    className,
    listbox,
    option,
    children,
    ...given
  } = properties;
  // Aria attributes go to the input, which a screen reader reads; everything else to the field box.
  const { aria, rest: base } = splitAria(given);
  const [own, setOwn] = useState(defaultValue ?? "");
  const chosen = value ?? own;
  const words = (chosenValue: string) => options.find((each) => each.value === chosenValue)?.label ?? "";
  const [typed, setTyped] = useState(() => words(chosen));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  // Until something new is typed, every option shows; then only those that match.
  const shown = typed === words(chosen) ? options : options.filter((each) => matches(each.label, typed));

  const show = () => {
    if (disabled) return;
    setActive(0);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setTyped(words(chosen));
  };
  const choose = (index: number) => {
    const picked = shown[index]!;
    if (value === undefined) setOwn(picked.value);
    onChange?.(picked.value);
    setTyped(picked.label);
    setOpen(false);
  };
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  });

  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const { key } = event;
    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault();
        show();
      }
      return;
    }
    const moves: Record<string, number> = {
      ArrowDown: Math.min(shown.length - 1, active + 1),
      ArrowUp: Math.max(0, active - 1),
      Home: 0,
      End: shown.length - 1,
    };
    if (key in moves) {
      event.preventDefault();
      setActive(moves[key]!);
    } else if (key === "Enter") {
      event.preventDefault();
      if (shown.length > 0) choose(active);
    } else if (key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  return (
    <Field label={label} hideLabel={hideLabel} hint={hint} error={error} rules={rules} value={chosen} id={id}>
      {(control) => {
        // Index by default, the error's color while the error list shows.
        const invalid = control["aria-invalid"] === true;
        // While it has errors, the error color over any color passed; fixed, the passed one comes back.
        const look = invalid ? { ...base, color: "error" } : base;
        return (
          <div ref={root} className={styles.anchor}>
            {name && <input type="hidden" name={name} value={chosen} />}
            <Box
              field
              variant="outlined"
              color={invalid ? "error" : "index"}
              size="medium"
              // Pressed while its list is open.
              state={disabled ? "disabled" : open ? "active" : undefined}
              // Its chevron only shows what it does, so it sits in the content, at the end.
              justify="space-between"
              {...defined(look)}
              className={className}
            >
              <input
                {...controlAria(aria, control)}
                type="text"
                role="combobox"
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={open}
                aria-controls={`${control.id}-list`}
                aria-activedescendant={open && shown.length > 0 ? `${control.id}-list-${active}` : undefined}
                placeholder={placeholder}
                value={typed}
                disabled={disabled}
                onFocus={show}
                onChange={(event) => {
                  setTyped(event.target.value);
                  setActive(0);
                  setOpen(true);
                }}
                onKeyDown={keyDown}
                className={styles.input}
              />
              {children}
              <Icon name="chevron-down" className={styles.chevron} />
            </Box>
            <Listbox
              // Its field's look (variant, color, corner, line, size, glass; outlined for a field without a box, the error color with an error), active on the background color's tint like every floating panel; its own win.
              variant={floatingVariant(base)}
              {...partProperties(defined(look), listbox)}
              option={{ ...listbox?.option, ...option }}
              open={open}
              id={`${control.id}-list`}
              labelledBy={`${control.id}-label`}
              options={shown}
              chosen={chosen}
              active={active}
              onActive={setActive}
              onChoose={choose}
              empty={empty}
            />
          </div>
        );
      }}
    </Field>
  );
}
