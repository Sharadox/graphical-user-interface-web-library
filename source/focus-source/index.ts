let pointer = false;

// Listened to once for the whole page, first (capture), so every focus that follows knows what moved it.
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", () => (pointer = true), true);
  document.addEventListener("keydown", () => (pointer = false), true);
}

/**
 * Whether the last thing the visitor did was press a pointer (a mouse, a finger, a pen) rather than a key: what a
 * focus that happens now came from. A text field's input matches `:focus-visible` even after a click, so a field asks
 * this to show its focus ring only for the keyboard. On the server it says the keyboard.
 *
 * @example
 * element.toggleAttribute("data-pointer-focus", focusedByPointer());
 */
export function focusedByPointer(): boolean {
  return pointer;
}
