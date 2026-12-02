"use client";
import { useEffect, useRef, useState, type SubmitEvent, type KeyboardEvent, type MouseEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import {
  Box,
  defined,
  insidePartProperties,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import { controlAria, splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { Field, fieldParts } from "@sharadox/graphical-user-interface-web-library/field";
import { floatingVariant } from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { Listbox } from "@sharadox/graphical-user-interface-web-library/listbox";
import type { SearchFieldProperties } from "@sharadox/graphical-user-interface-web-library/search-field/type";
import styles from "./index.module.scss";

/**
 * A search field: a search input (`type="search"`) in a search landmark (a `form` with `role="search"`), a search
 * icon at the start of its main section (it only shows what the field is), and, once something is typed, a clear
 * button in its suffix (a real action: a section of its own). Escape clears (or first closes the suggestions), Enter
 * searches (`onSearch`; without it the form sends itself to its `action`). `onChange` follows every keystroke and
 * `onDebouncedChange` waits for the typing to pause (`debounceDelay`, 300 ms by default). With `suggestions`, the
 * input becomes a combobox that opens them in a `Listbox` under the field as it is typed into: the arrows move (nothing
 * is lit at first, so Enter searches the words typed), Enter or a click chooses one (its label fills the field and is
 * searched for), Escape, a click outside or leaving the field closes them. Its `rules` check the words (see `Field`).
 *
 * It builds on Box: every base property goes to its outlined index field box and wins over its defaults (an `icon`
 * given replaces the search icon; a `suffix` sits before the clear button); every `aria-*` goes to the input. Its
 * parts, each with every base property after the field box's color, color style, corner, line, size and glass:
 * `container` (the landmark), `labelBox`, `hintBox`, `errorBox`, `clearButton` (a square transparent `Button` with no
 * background, index, in the index state; the error's color with an error; on a filled field the text on its fill),
 * `listbox` and `option`.
 *
 * @example
 * <SearchField label="Search" hideLabel name="query" onSearch={search} onDebouncedChange={suggest} suggestions={found} />
 */
export function SearchField(properties: SearchFieldProperties) {
  const {
    label,
    hideLabel,
    hint,
    error,
    rules,
    validityMessages,
    id,
    value,
    defaultValue,
    onChange,
    onDebouncedChange,
    debounceDelay = 300,
    onSearch,
    onClear,
    onSuggestion,
    suggestions,
    name,
    placeholder,
    disabled,
    clearLabel = "Clear Search",
    container,
    labelBox,
    hintBox,
    errorBox,
    clearButton,
    listbox,
    option,
    ...given
  } = properties;
  // Aria attributes go to the input, which a screen reader reads; everything else to the field box.
  const { aria, rest: base } = splitAria(given);
  const [own, setOwn] = useState(defaultValue ?? "");
  const text = value ?? own;
  const [open, setOpen] = useState(false);
  // The suggestion the keyboard is on; none at first, so Enter searches what was typed.
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const offered = suggestions ?? [];
  const listed = open && offered.length > 0;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!listed) return;
    const outside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [listed]);

  /** The words change: at once for `onChange`, after the pause for `onDebouncedChange` (or at once with `now`). */
  const write = (next: string, now = false) => {
    if (value === undefined) setOwn(next);
    onChange?.(next);
    clearTimeout(timer.current);
    if (now) onDebouncedChange?.(next);
    else timer.current = setTimeout(() => onDebouncedChange?.(next), debounceDelay);
  };
  /** Searches for the words, telling `onDebouncedChange` first if it was still waiting. */
  const search = (words: string) => {
    clearTimeout(timer.current);
    onDebouncedChange?.(words);
    setOpen(false);
    onSearch?.(words);
  };
  const clear = () => {
    write("", true);
    setOpen(false);
    onClear?.();
  };
  const choose = (index: number) => {
    const picked = offered[index]!;
    write(picked.label, true);
    onSuggestion?.(picked);
    search(picked.label);
  };

  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const { key } = event;
    if ((key === "ArrowDown" || key === "ArrowUp") && suggestions !== undefined) {
      event.preventDefault();
      if (!listed) {
        setActive(-1);
        setOpen(true);
        return;
      }
      setActive(key === "ArrowDown" ? Math.min(offered.length - 1, active + 1) : Math.max(0, active - 1));
    } else if (key === "Enter") {
      if (listed && active >= 0) {
        event.preventDefault();
        choose(active);
      } else if (onSearch) {
        event.preventDefault();
        search(text);
      }
    } else if (key === "Escape") {
      if (listed) {
        event.preventDefault();
        setOpen(false);
      } else if (text !== "") {
        event.preventDefault();
        clear();
      }
    }
  };

  // The caller's own runs first; prevented, it searches nothing.
  const submit = (event: SubmitEvent<HTMLElement>) => {
    container?.onSubmit?.(event);
    if (!onSearch || event.defaultPrevented) return;
    event.preventDefault();
    search(text);
  };
  const listId = (control: string) => `${control}-suggestions`;

  return (
    <Field
      as="form"
      role="search"
      {...container}
      onSubmit={submit}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      rules={rules}
      validityMessages={validityMessages}
      value={text}
      id={id}
      {...fieldParts(base, { labelBox, hintBox, errorBox })}
    >
      {(control) => {
        // Index by default, the error's color while the error list shows.
        const invalid = control["aria-invalid"] === true;
        const color = invalid ? "error" : "index";
        // While it has errors, the error color over any color passed; fixed, the passed one comes back.
        const look = invalid ? { ...base, color: "error" } : base;
        return (
          <div ref={root} className={styles.anchor}>
            <Box
              field
              variant="outlined"
              color={color}
              size={32}
              state={disabled ? "disabled" : undefined}
              // A search icon only shows what the field is: in the main section, at its start.
              icon="search"
              {...defined(look)}
              {...(text !== "" &&
                !disabled && {
                  suffix: (
                    <>
                      {base.suffix}
                      <Button
                        variant="transparent"
                        background="none"
                        color={color}
                        size={32}
                        state="index"
                        square
                        icon="close"
                        {...(ownProperties(insidePartProperties(look, clearButton as PartProperties), {
                          "aria-label": clearLabel,
                          "aria-controls": control.id,
                          // Pressed, it leaves the focus in the input, where the typing goes on.
                          onMouseDown: (event: MouseEvent) => event.preventDefault(),
                          onClick: () => {
                            clear();
                            input.current!.focus();
                          },
                        }) as Partial<ButtonProperties>)}
                      />
                    </>
                  ),
                })}
              className={classNames(styles.field, base.className)}
            >
              <input
                {...controlAria(aria, control)}
                ref={input}
                type="search"
                name={name}
                placeholder={placeholder}
                disabled={disabled}
                value={text}
                enterKeyHint="search"
                {...(suggestions !== undefined && {
                  role: "combobox",
                  autoComplete: "off",
                  "aria-autocomplete": "list" as const,
                  "aria-expanded": listed,
                  "aria-controls": listId(control.id),
                  ...(listed && active >= 0 && { "aria-activedescendant": `${listId(control.id)}-${active}` }),
                })}
                onChange={(event) => {
                  write(event.target.value);
                  setActive(-1);
                  setOpen(true);
                }}
                onKeyDown={keyDown}
                onBlur={() => setOpen(false)}
                className={styles.input}
              />
            </Box>
            {suggestions !== undefined && (
              <Listbox
                // The field's look (outlined for a field without a box, the error color with an error), active on the
                // background color's tint like every floating panel; its own win.
                variant={floatingVariant(base)}
                {...partProperties(defined(look), listbox)}
                option={{ ...listbox?.option, ...option }}
                open={listed}
                id={listId(control.id)}
                labelledBy={`${control.id}-label`}
                options={offered}
                chosen=""
                active={active}
                onActive={setActive}
                onChoose={choose}
              />
            )}
          </div>
        );
      }}
    </Field>
  );
}
