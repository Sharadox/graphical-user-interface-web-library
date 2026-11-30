"use client";
import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import styles from "./index.module.scss";
import type {
  CodeBoxesProperties,
  CodeCharacters,
} from "@sharadox/graphical-user-interface-web-library/code-boxes/type";

/** What a code keeps of what was typed or pasted, one character (a code point, so an emoji too) per box. */
const KEPT: Record<CodeCharacters, (typed: string) => string[]> = {
  // Anything but spaces and line breaks, which a code never has (a pasted "123 456" is six characters).
  any: (typed) => Array.from(typed.replace(/\s/g, "")),
  numbers: (typed) => Array.from(typed.replace(/\D/g, "")),
};

/**
 * A one-time code typed into one box per character (any character by default: letters, digits, symbols; with
 * `characters="numbers"` digits only, and the phone's number keyboard): each character moves on to the next box, and
 * one typed on a filled box replaces its character and moves on too. Backspace clears the box it is on (on an empty
 * box, the one before, going back to it); Delete removes the next box's character like a text editor (the ones after
 * it move back one box, the focus stays). The arrows move back and forth, and pasting the
 * code (or the phone filling it in from a message) fills every box at once. The whole code is in one hidden field for
 * forms; `onComplete` fires once every box has its character. It builds on Box: every base property works on the group
 * (a row of its boxes spread over its width, `gap` 8) and wins over its defaults; its part `digit` (each digit's
 * box, exactly square at the size's 16, 32 or 48 pixels: a large outlined index field box by default; the group is large too) takes the group's color, color style, corner, line, size and glass, then its own. An
 * invalid code's boxes are always in the error color.
 *
 * @example
 * <CodeBoxes label="Code" digitLabel="digit" ofLabel="of" onComplete={submit} autoFocus digit={{ variant: "filled" }} />
 */
export function CodeBoxes({
  label,
  digitLabel,
  ofLabel,
  name,
  length = 6,
  characters = "any",
  onComplete,
  invalid,
  disabled,
  describedBy,
  autoFocus,
  digit: digitBox,
  className,
  ...base
}: CodeBoxesProperties) {
  // Large by default: the group and, through it, each digit.
  const look = { size: "large", ...defined(base) };
  const part = insidePartProperties(look, digitBox);
  const [digits, setDigits] = useState<string[]>(() => Array.from({ length }, () => ""));
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const focus = (index: number) => boxes.current[Math.max(0, Math.min(length - 1, index))]?.focus();

  /** Puts the characters kept of `typed` from box `from` on, then moves to the next empty box. */
  const fill = (from: number, typed: string[]) => {
    const next = [...digits];
    let at = from;
    for (const digit of typed.slice(0, length - from)) next[at++] = digit;
    setDigits(next);
    focus(at);
    // Complete once every box has its character (counted by box: an emoji is two code units).
    if (next.every((each) => each !== "")) onComplete?.(next.join(""));
  };

  const change = (index: number, value: string) => {
    const typed = KEPT[characters](value);
    if (typed.length === 0) return;
    // One new character typed beside an old one (the caret before or after it): keep the new one.
    const old = digits[index];
    fill(index, typed.length === 2 && old ? [typed[typed.lastIndexOf(old) === 0 ? 1 : 0]!] : typed);
  };

  /** Empties box `index`. */
  const clear = (index: number) => setDigits(digits.map((digit, at) => (at === index ? "" : digit)));

  const keyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    const typed = !event.ctrlKey && !event.metaKey && !event.altKey && Array.from(event.key).length === 1;
    if (typed && digits[index]) {
      // A character on a filled box: it replaces the box's character and moves on (one the code can't take, nothing).
      event.preventDefault();
      const kept = KEPT[characters](event.key);
      if (kept.length > 0) fill(index, kept);
    } else if (event.key === "Delete") {
      // Like a text editor: the next box's character goes, the ones after it move back, the focus stays.
      event.preventDefault();
      if (index < length - 1) setDigits([...digits.slice(0, index + 1), ...digits.slice(index + 2), ""]);
    } else if (event.key === "Backspace" && digits[index]) {
      // A filled box: clear it, wherever it is, and stay on it.
      event.preventDefault();
      clear(index);
    } else if (event.key === "Backspace") {
      // An empty box: clear the one before and go back to it.
      event.preventDefault();
      clear(Math.max(0, index - 1));
      focus(index - 1);
    } else if (event.key === "ArrowLeft") focus(index - 1);
    else if (event.key === "ArrowRight") focus(index + 1);
  };

  const paste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    fill(index, KEPT[characters](event.clipboardData.getData("text")));
  };

  return (
    <Box
      gap={8}
      justify="space-between"
      {...look}
      role="group"
      aria-label={label}
      className={classNames(styles.boxes, className)}
    >
      {name && <input type="hidden" name={name} value={digits.join("")} />}
      {digits.map((digit, index) => (
        <Box
          key={index}
          square
          variant="outlined"
          color="index"
          {...(disabled && { state: "disabled" as const })}
          {...part}
          field
          {...(invalid && { color: "error" })}
          className={classNames(styles.cell, part.className)}
        >
          <input
            ref={(element) => {
              boxes.current[index] = element;
            }}
            className={styles.box}
            value={digit}
            onChange={(event) => change(index, event.target.value)}
            onKeyDown={(event) => keyDown(index, event)}
            onPaste={(event) => paste(index, event)}
            onFocus={(event) => event.target.select()}
            inputMode={characters === "numbers" ? "numeric" : "text"}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={`${label}, ${digitLabel} ${index + 1} ${ofLabel} ${length}`}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            disabled={disabled}
            autoFocus={autoFocus && index === 0}
          />
        </Box>
      ))}
    </Box>
  );
}
