/**
 * The background a box was given (`background="opaque"`…): Box's own `data-background` attribute, or, where Box
 * doesn't know the property yet, the attribute it passes through.
 *
 * @example
 * expect(background(screen.getByRole("listbox"))).toBe("opaque");
 */
export function background(element: Element): string | null {
  return element.getAttribute("data-background") ?? element.getAttribute("background");
}

/**
 * A `background` property to spread on a piece, whether or not its type lists it yet (Box takes any attribute).
 *
 * @example
 * <Select label="Month" options={months} {...backgroundProperty("none")} />
 */
export function backgroundProperty(value: string): object {
  return { background: value };
}
