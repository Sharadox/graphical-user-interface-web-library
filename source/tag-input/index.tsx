"use client";
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type MouseEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Badge } from "@sharadox/graphical-user-interface-web-library/badge";
import {
  Box,
  defined,
  insidePartProperties,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import type { BoxOutline, BoxSize, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import { matches } from "@sharadox/graphical-user-interface-web-library/combobox";
import { controlAria, splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { Field, fieldParts } from "@sharadox/graphical-user-interface-web-library/field";
import { floatingVariant } from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { Listbox } from "@sharadox/graphical-user-interface-web-library/listbox";
import { responsiveMap } from "@sharadox/graphical-user-interface-web-library/responsive";
import { SIZES, sizeDown } from "@sharadox/graphical-user-interface-web-library/size";
import type { TagInputProperties } from "@sharadox/graphical-user-interface-web-library/tag-input/type";
import styles from "./index.module.scss";

/**
 * Whether a tag draws its outline in a field of a size: not in the smallest, where it is the field's size (16) and
 * fits inside the field's border only without its own, so the field stays 16 pixels tall.
 */
const tagOutline = (size: BoxSize): BoxOutline => (size === SIZES[0] ? "none" : "index");

/** What parts the tags of a paste: commas, semicolons, tabs and lines. */
const PASTE_SEPARATOR = /[,;\t\r\n]/;

/** Whether two tags are the same but for case and accents ("Olhão" and "olhao"). */
const same = (first: string, second: string) => first.localeCompare(second, undefined, { sensitivity: "base" }) === 0;

/**
 * A tag input: its tags (`Badge`s, a list) and an input after them, wrapping onto more lines in its field box's main
 * section (padded like every field's, as far apart as any section's elements: the field's `gap` when given).
 * Enter or a comma adds what was typed (trimmed); a paste with commas, semicolons, tabs or lines adds every piece;
 * Backspace in the empty input removes the last tag. Each tag has a remove button in its suffix (a real action),
 * each its own tab stop; from the start of the input, the arrow toward the start (and Up) goes to the last tag, the
 * arrows (following the reading direction), Home and End move between the tags and back to the input, and Backspace or
 * Delete removes the tag the focus is on. A tag the same as one it has (ignoring case and accents, unless
 * `allowDuplicates`), one `validate` refuses and one past `maxTags` are rejected (`onReject(tag, reason)`). With
 * `suggestions`, the input is a combobox: those matching what is typed and not added yet open in a `Listbox` under the
 * field (Up and Down move in it, Enter or a click adds one, Escape, a press outside or leaving the field close it).
 * With a `name`, each tag goes in a hidden field of that name. Its `rules` check its tags (see `Field`).
 *
 * It builds on Box: every base property goes to its outlined index field box and wins over its defaults; every
 * `aria-*` goes to the input. Its parts, each with every base property after the field box's color, color style,
 * corner, line, size and glass: `container`, `labelBox`, `hintBox`, `errorBox`, `tagBox` (every tag: outlined, one
 * size down from the field's per breakpoint, 48 holding 32, 32 holding 24, 24 holding 16, and 16 holding 16 drawn
 * without their outline, so the field stays 16 pixels tall; on a filled field the text on its fill), `removeButton`
 * (its tag's look first, its size and outline too: square, transparent with no background, in the index state),
 * `listbox` and `option`.
 *
 * @example
 * <TagInput label="Skills" name="skill" maxTags={5} suggestions={skills} onReject={(tag, reason) => say(reason)} />
 * <TagInput label="Tags" rules={[{ test: (tags) => tags.length >= 2, message: "Two tags at least." }]} />
 */
export function TagInput(properties: TagInputProperties) {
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
    name,
    placeholder,
    disabled,
    maxTags = Infinity,
    allowDuplicates,
    validate,
    onReject,
    suggestions,
    empty,
    removeLabel = (tag: string) => `Remove ${tag}`,
    container,
    labelBox,
    hintBox,
    errorBox,
    tagBox,
    removeButton,
    listbox,
    option,
    ...given
  } = properties;
  // Aria attributes go to the input, which a screen reader reads; everything else to the field box.
  const { aria, rest: base } = splitAria(given);
  const [own, setOwn] = useState<readonly string[]>(defaultValue ?? []);
  const tags = value ?? own;
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLSpanElement>(null);
  // Where the focus goes once the tags are drawn again: a tag's remove button, or the input past the last.
  const focusNext = useRef<number>(undefined);
  const fresh = (suggestion: string) => allowDuplicates || !tags.some((tag) => same(tag, suggestion));
  const shown = (suggestions ?? []).filter((each) => matches(each, typed) && fresh(each));
  const listed = open && suggestions !== undefined && (shown.length > 0 || empty !== undefined);

  const focusAt = (index: number) => {
    const buttons = list.current!.querySelectorAll<HTMLElement>("[data-remove]");
    (buttons[index] ?? input.current!).focus();
  };
  useEffect(() => {
    if (focusNext.current === undefined) return;
    focusAt(focusNext.current);
    focusNext.current = undefined;
  });
  useEffect(() => {
    if (!listed) return;
    const outside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [listed]);

  const write = (next: string[]) => {
    if (value === undefined) setOwn(next);
    onChange?.(next);
  };
  /** Adds every candidate it takes, rejecting the others, and tells the change once. */
  const add = (candidates: readonly string[]) => {
    const next = [...tags];
    for (const candidate of candidates) {
      const tag = candidate.trim();
      if (tag === "") continue;
      const reason =
        next.length >= maxTags
          ? "maximum"
          : !allowDuplicates && next.some((each) => same(each, tag))
            ? "duplicate"
            : validate && !validate(tag, next)
              ? "invalid"
              : undefined;
      if (reason) onReject?.(tag, reason);
      else next.push(tag);
    }
    if (next.length !== tags.length) write(next);
  };
  const remove = (index: number) => write(tags.filter((_, each) => each !== index));
  const choose = (index: number) => {
    add([shown[index]!]);
    setTyped("");
    setOpen(false);
  };

  /** The arrow toward the start of the reading direction, and the one toward its end. */
  const arrows = () =>
    getComputedStyle(root.current!).direction === "rtl" ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];

  const inputKey = (event: KeyboardEvent<HTMLInputElement>) => {
    const { key } = event;
    const [toStart] = arrows();
    const atStart = event.currentTarget.selectionStart === 0 && event.currentTarget.selectionEnd === 0;
    if ((key === "ArrowDown" || key === "ArrowUp") && suggestions !== undefined) {
      event.preventDefault();
      if (!listed) {
        setActive(-1);
        setOpen(true);
        return;
      }
      setActive(key === "ArrowDown" ? Math.min(shown.length - 1, active + 1) : Math.max(0, active - 1));
    } else if ((key === toStart || key === "ArrowUp") && atStart && tags.length > 0) {
      event.preventDefault();
      focusAt(tags.length - 1);
    } else if (key === "Backspace" && typed === "" && tags.length > 0) {
      event.preventDefault();
      remove(tags.length - 1);
    } else if (key === "Enter") {
      if (listed && active >= 0) {
        event.preventDefault();
        choose(active);
      } else if (typed.trim() !== "") {
        event.preventDefault();
        add([typed]);
        setTyped("");
        setOpen(false);
      }
    } else if (key === "Escape" && listed) {
      event.preventDefault();
      setOpen(false);
    }
  };

  const tagKey = (event: KeyboardEvent<HTMLElement>, index: number) => {
    const [toStart, toEnd] = arrows();
    const moves: Record<string, () => void> = {
      [toStart!]: () => focusAt(Math.max(0, index - 1)),
      ArrowUp: () => focusAt(Math.max(0, index - 1)),
      [toEnd!]: () => focusAt(index + 1),
      ArrowDown: () => focusAt(index + 1),
      Home: () => focusAt(0),
      End: () => focusAt(tags.length),
      Backspace: () => {
        focusNext.current = Math.max(0, index - 1);
        remove(index);
      },
      Delete: () => {
        focusNext.current = index;
        remove(index);
      },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  };

  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text");
    if (!PASTE_SEPARATOR.test(pasted)) return;
    event.preventDefault();
    add((typed + pasted).split(PASTE_SEPARATOR));
    setTyped("");
  };

  const listId = (control: string) => `${control}-suggestions`;

  return (
    <Field
      {...container}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      rules={rules}
      validityMessages={validityMessages}
      value={tags}
      id={id}
      {...fieldParts(base, { labelBox, hintBox, errorBox })}
    >
      {(control) => {
        // Index by default, the error's color while the error list shows.
        const invalid = control["aria-invalid"] === true;
        const color = invalid ? "error" : "index";
        // While it has errors, the error color over any color passed; fixed, the passed one comes back.
        const look = invalid ? { ...base, color: "error" } : base;
        // Each tag is outlined, a size down from the field's (16 at the least, then without its outline, so it fits
        // inside the field's border); on a filled field, the text on its fill. Its remove button goes without its
        // outline with it.
        const fieldSize = base.size ?? 32;
        const tagLook = insidePartProperties(
          { color, ...defined(look), size: responsiveMap(fieldSize, sizeDown) },
          { outline: responsiveMap(fieldSize, tagOutline), ...defined(tagBox ?? {}) },
        );
        return (
          <div ref={root} className={styles.anchor}>
            {name && tags.map((tag, index) => <input key={index} type="hidden" name={name} value={tag} />)}
            <Box
              field
              variant="outlined"
              color={color}
              size={32}
              state={disabled ? "disabled" : undefined}
              {...ownProperties(defined(look), {
                // A press anywhere but on a tag or a button goes to the input (the tags' list isn't a control).
                onClick: (event: MouseEvent<HTMLElement>) => {
                  if ((event.target as Element).closest("button, [role='listitem']")) return;
                  // The box would press the first control it holds: the list.
                  event.preventDefault();
                  input.current!.focus();
                },
                className: classNames(styles.field, base.className),
              })}
            >
              <span ref={list} role="list" aria-labelledby={`${control.id}-label`} className={styles.tags}>
                {tags.map((tag, index) => (
                  <Badge
                    key={`${index}-${tag}`}
                    {...ownProperties(tagLook, {
                      role: "listitem",
                      suffix: (
                        <Button
                          variant="transparent"
                          background="none"
                          state="index"
                          square
                          icon="close"
                          {...(ownProperties(
                            insidePartProperties(tagLook, {
                              outline: tagLook.outline,
                              ...defined((removeButton ?? {}) as PartProperties),
                            }),
                            {
                              "aria-label": removeLabel(tag),
                              disabled: Boolean(disabled || removeButton?.disabled),
                              "data-remove": "",
                              onClick: () => {
                                focusNext.current = tags.length - 1;
                                remove(index);
                              },
                              onKeyDown: (event: KeyboardEvent<HTMLElement>) => tagKey(event, index),
                            },
                          ) as Partial<ButtonProperties>)}
                        />
                      ),
                    })}
                  >
                    {tag}
                  </Badge>
                ))}
              </span>
              <input
                {...controlAria(aria, control)}
                ref={input}
                type="text"
                placeholder={placeholder}
                disabled={disabled}
                value={typed}
                enterKeyHint="enter"
                {...(suggestions !== undefined && {
                  role: "combobox",
                  autoComplete: "off",
                  "aria-autocomplete": "list" as const,
                  "aria-expanded": listed,
                  "aria-controls": listId(control.id),
                  ...(listed && active >= 0 && { "aria-activedescendant": `${listId(control.id)}-${active}` }),
                })}
                onChange={(event) => {
                  const pieces = event.target.value.split(",");
                  const last = pieces.pop()!;
                  add(pieces);
                  setTyped(pieces.length > 0 ? last.trimStart() : last);
                  setActive(-1);
                  setOpen(true);
                }}
                onPaste={paste}
                onKeyDown={inputKey}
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
                options={shown.map((each) => ({ value: each, label: each }))}
                chosen=""
                active={active}
                onActive={setActive}
                onChoose={choose}
                empty={empty}
              />
            )}
          </div>
        );
      }}
    </Field>
  );
}
