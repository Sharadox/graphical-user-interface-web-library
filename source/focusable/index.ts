/** What the Tab key can reach, before leaving out the disabled and the hidden. */
const FOCUSABLE = [
  "a[href]",
  "area[href]",
  "button",
  "input:not([type='hidden'])",
  "select",
  "textarea",
  "iframe",
  "summary",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable]:not([contenteditable='false'])",
].join(", ");

/** What a disabled `fieldset` disables (some browsers' `:disabled` misses it). */
const FORM_CONTROL = "button, input, select, textarea";

/**
 * The elements inside a container that the Tab key reaches, in the page's order: links with an address, controls that
 * aren't disabled (by themselves or by a disabled `fieldset`), anything with a tab index of 0 or more, editable text;
 * none inside something `hidden` or `inert`. For moving the focus into a panel as it opens, or keeping it inside one.
 *
 * @example
 * const [first] = focusableElements(panel);
 * first?.focus();
 */
export function focusableElements(container: Element): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (each) =>
      !each.matches(":disabled") &&
      !each.closest("[hidden], [inert]") &&
      !(each.matches(FORM_CONTROL) && each.closest("fieldset[disabled]")),
  );
}
