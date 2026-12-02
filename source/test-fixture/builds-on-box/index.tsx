import type { ReactElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { expect } from "vitest";
import type { BoxProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** Every base property a box takes, each set to something no component uses by default. */
export const BASE_PROPERTIES = {
  variant: { base: "transparent", 960: "filled" },
  background: { base: "none", 960: "index" },
  backgroundColor: { base: "green", 960: "inherit" },
  color: "red",
  colorStyle: "black",
  corner: "square",
  line: "dashed",
  outline: { base: "none", 960: "index" },
  size: { base: 16, 640: 48 },
  direction: "right-to-left",
  justify: "end",
  align: "baseline",
  textAlign: "right",
  wrap: "wrap",
  gap: 24,
  padding: 12,
  glass: false,
  glow: { horizontal: "left", vertical: "top", boundary: "inside", cursor: true },
  indicator: { count: 7, horizontal: "left", vertical: "top" },
  className: "passed-class",
  "data-passed": "yes",
  "aria-describedby": "passed-description",
} satisfies BoxProperties;

/** The attributes the base properties above become on the box that takes them, each with the property it comes from. */
export const BASE_ATTRIBUTES: ReadonlyArray<[string, string, keyof typeof BASE_PROPERTIES]> = [
  ["data-variant", "transparent", "variant"],
  ["data-variant-960", "filled", "variant"],
  ["data-background", "none", "background"],
  ["data-background-960", "index", "background"],
  ["data-background-color", "green", "backgroundColor"],
  ["data-background-color-960", "inherit", "backgroundColor"],
  ["data-color", "red", "color"],
  ["data-style-color", "black", "colorStyle"],
  ["data-style-corner", "square", "corner"],
  ["data-style-line", "dashed", "line"],
  ["data-size", "16", "size"],
  ["data-size-640", "48", "size"],
  ["data-outline", "none", "outline"],
  ["data-outline-960", "index", "outline"],
  ["data-direction", "right-to-left", "direction"],
  ["data-justify", "end", "justify"],
  ["data-align", "baseline", "align"],
  ["data-text-align", "right", "textAlign"],
  ["data-wrap", "wrap", "wrap"],
  ["data-gap", "24", "gap"],
  ["data-padding", "12", "padding"],
  ["data-glass", "false", "glass"],
  ["data-glow-boundary", "inside", "glow"],
  ["data-passed", "yes", "data-passed"],
  ["aria-describedby", "passed-description", "aria-describedby"],
];

export interface BuildsOnBoxOptions {
  /** Base properties this box can't take (`prefix` on a box that holds no content of its own, say), with why. */
  without?: ReadonlyArray<keyof typeof BASE_PROPERTIES | "as" | "prefix" | "suffix" | "icon">;
  /** The tag to try `as` with (`section` by default). */
  as?: string;
  /**
   * A floating piece (a dialog, a list, a tip's bubble, a notification, the bar): where it is filled (at 960 above) it
   * fills in its own color, ignoring the background color passed, which still tints it where it isn't.
   */
  floating?: boolean;
}

/**
 * Checks that a component (or one of its parts) builds on Box: every base property passed to `draw` reaches the box
 * `find` picks out, as the very attributes Box gives it, winning over the component's own defaults; `as` changes its
 * tag; sections and an icon land in it.
 *
 * @example
 * buildsOnBox((base) => <Avatar name="Ana" {...base} />, (container) => container.querySelector("[data-square]")!);
 */
export function buildsOnBox(
  draw: (base: BoxProperties) => ReactElement,
  find: (container: HTMLElement) => Element,
  { without = [], as = "section", floating = false }: BuildsOnBoxOptions = {},
) {
  const skipped = new Set<string>(without);
  const base = Object.fromEntries(Object.entries(BASE_PROPERTIES).filter(([key]) => !skipped.has(key)));
  const expected = Object.fromEntries(
    BASE_ATTRIBUTES.filter(([, , property]) => !skipped.has(property)).map(([name, value]) => [name, value]),
  );
  if (floating && !skipped.has("backgroundColor")) expected["data-background-color-960"] = BASE_PROPERTIES.color;
  const sections = {
    ...(!skipped.has("prefix") && { prefix: <b data-passed-section="prefix">P</b> }),
    ...(!skipped.has("suffix") && { suffix: <b data-passed-section="suffix">S</b> }),
    ...(!skipped.has("icon") && { icon: "check" }),
  } as BoxProperties;
  const { container } = render(draw({ ...base, ...sections }));
  const box = find(container);
  const attributes = Object.fromEntries([...box.attributes].map((attribute) => [attribute.name, attribute.value]));
  expect(attributes).toEqual(expect.objectContaining(expected));
  if (!skipped.has("className")) expect(box.classList).toContain("passed-class");
  if (!skipped.has("glow"))
    expect(box.querySelector(":scope > [data-glow]")?.hasAttribute("data-glow-cursor")).toBe(true);
  if (!skipped.has("indicator")) {
    const indicator = box.querySelector(':scope > [data-indicator][data-indicator-horizontal="left"]');
    expect(indicator?.textContent).toBe("7");
  }
  for (const name of ["prefix", "suffix"] as const)
    if (!skipped.has(name))
      expect(box.querySelector(`:scope > [data-section="${name}"] > [data-passed-section="${name}"]`)).not.toBeNull();
  if (!skipped.has("icon")) expect(box.querySelector(':scope > [data-section="content"] svg')).not.toBeNull();
  cleanup();
  if (skipped.has("as")) return;
  const { container: again } = render(draw({ as } as BoxProperties));
  expect(find(again).tagName).toBe(as.toUpperCase());
  cleanup();
}
