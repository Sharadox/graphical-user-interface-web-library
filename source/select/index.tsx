"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, partProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { controlAria, splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { Field } from "@sharadox/graphical-user-interface-web-library/field";
import { floatingVariant } from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { Listbox } from "@sharadox/graphical-user-interface-web-library/listbox";
import type { SelectProperties } from "@sharadox/graphical-user-interface-web-library/select/type";
import styles from "./index.module.scss";

/**
 * A select drawn by the interface, never the browser: a field box showing the choice, its chevron at the end of the
 * content (only a sign of what it does, so not a section of its own: those hold controls), opening a `Listbox` under it. It works as a native select does (the select-only combobox of the ARIA practices):
 * the arrows, Home and End move, Enter, Space or Tab choose, Escape closes, a letter jumps to the next option
 * starting with it (and chooses it while closed), and a click outside closes. With a `name`, the value goes in a
 * hidden field for forms. Its `rules` check the chosen value (see `Field`).
 *
 * It builds on Box: every base property reaches its field box (but every `aria-*`, which goes to its button, an
 * `aria-describedby` joining the hint's and the error's) (a `div` by default; `className` too) and wins over
 * its defaults (outlined, index or the error color, its content spaced between: the choice, then the chevron). Its parts: `listbox`, the options list's own
 * properties (a `Listbox`), and `option`, every option's; each takes the look of the box it sits in first: the list its
 * field's variant too (a filled red select opens a filled red list; an inline one, or a transparent one with no
 * background, an outlined list), active on the background color's see-through tint with opaque transparency (its alphas mirrored: 15% becomes 85%; `opaqueTransparency={false}` turns it off) like every floating panel, and in the error color while there is an error. The field box
 * looks pressed (`active`) while its list is open.
 *
 * @example
 * <Select label="Month" name="month" placeholder="Choose a month" options={[{ value: "1", label: "January" }]} listbox={{ corner: "square" }} />
 */
export function Select(properties: SelectProperties) {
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
    disabled,
    id,
    className,
    listbox,
    option,
    children,
    ...given
  } = properties;
  // Aria attributes go to the button, which a screen reader reads; everything else to the field box.
  const { aria, rest: base } = splitAria(given);
  const [own, setOwn] = useState(defaultValue ?? "");
  const chosen = value ?? own;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const chosenIndex = options.findIndex((each) => each.value === chosen);

  const choose = (index: number) => {
    const picked = options[index]!;
    if (value === undefined) setOwn(picked.value);
    onChange?.(picked.value);
    setOpen(false);
  };
  const show = () => {
    setActive(Math.max(0, chosenIndex));
    setOpen(true);
  };
  /** The next option after `from` whose label starts with `letter`, from the top again at the end. */
  const startingWith = (letter: string, from: number) => {
    for (let step = 1; step <= options.length; step++) {
      const index = (from + step) % options.length;
      if (options[index]!.label.toLowerCase().startsWith(letter)) return index;
    }
    return -1;
  };
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const keyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const { key } = event;
    if (key.length === 1 && key !== " ") {
      const index = startingWith(key.toLowerCase(), open ? active : chosenIndex);
      if (index < 0) return;
      if (open) setActive(index);
      else choose(index);
      return;
    }
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
        event.preventDefault();
        show();
      }
      return;
    }
    const moves: Record<string, number> = {
      ArrowDown: Math.min(options.length - 1, active + 1),
      ArrowUp: Math.max(0, active - 1),
      Home: 0,
      End: options.length - 1,
    };
    if (key in moves) {
      event.preventDefault();
      setActive(moves[key]!);
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      choose(active);
    } else if (key === "Tab") choose(active);
    else if (key === "Escape") {
      event.preventDefault();
      setOpen(false);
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
              className={classNames(styles.field, className)}
            >
              <button
                {...controlAria(aria, control)}
                type="button"
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={`${control.id}-list`}
                aria-activedescendant={open ? `${control.id}-list-${active}` : undefined}
                disabled={disabled}
                onClick={() => (open ? setOpen(false) : show())}
                onKeyDown={keyDown}
                className={styles.button}
              >
                <span className={classNames(styles.value, chosenIndex < 0 && styles.placeholder)}>
                  {chosenIndex < 0 ? placeholder : options[chosenIndex]!.label}
                </span>
              </button>
              {children}
              <Icon name="chevron-down" className={classNames(styles.chevron, open && styles.open)} />
            </Box>
            <Listbox
              // Its field's look (variant, color, corner, line, size, glass; outlined for a field without a box, the error color with an error), active on the background color's tint like every floating panel; its own win.
              variant={floatingVariant(base)}
              {...partProperties(defined(look), listbox)}
              option={{ ...listbox?.option, ...option }}
              open={open}
              id={`${control.id}-list`}
              labelledBy={`${control.id}-label`}
              options={options}
              chosen={chosen}
              active={active}
              onActive={setActive}
              onChoose={choose}
            />
          </div>
        );
      }}
    </Field>
  );
}
