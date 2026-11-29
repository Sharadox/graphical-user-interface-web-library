/**
 * Sets a piece's `aria-*` attributes apart from its other properties: the aria ones go to its real control (the input,
 * text area or button a screen reader reads), the rest to its box (looks, layout, classes).
 *
 * @example
 * const { aria, rest } = splitAria(properties);
 * <Box {...rest}><input {...controlAria(aria, control)} /></Box>
 */
export function splitAria<Properties extends object>(
  properties: Properties,
): { aria: Record<string, unknown>; rest: Properties } {
  const aria: Record<string, unknown> = {};
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) (key.startsWith("aria-") ? aria : rest)[key] = value;
  return { aria, rest: rest as Properties };
}

/**
 * The caller's aria attributes joined with a control's own: the control's own win (what makes it work: its role's
 * states, its links), but descriptions add up, the caller's first, then the control's (its hint, its error).
 *
 * @example
 * <input {...controlAria({ "aria-describedby": "note" }, { "aria-describedby": "email-hint" })} /> // "note email-hint"
 */
export function controlAria<Own extends object>(caller: Record<string, unknown>, own: Own): Own {
  const described = [caller["aria-describedby"], (own as Record<string, unknown>)["aria-describedby"]]
    .filter(Boolean)
    .join(" ");
  return { ...caller, ...own, ...(described && { "aria-describedby": described }) };
}
