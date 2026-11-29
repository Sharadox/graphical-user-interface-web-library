import type { ReactElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { expect } from "vitest";
import type { BoxProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

export interface FollowsThePointerOptions {
  /** Whether a click on it does something, so it shows the hand cursor (`false` by default). */
  pressable?: boolean;
}

/**
 * Checks that a component's box takes the natural states: by default a pressable box is left to the pointer
 * (`data-state="index"`: the hover look while hovered, the pressed look while pressed) and any other is `enabled`, any
 * state passed stays, and it is marked pressable (the hand cursor) only when a click on it does something.
 *
 * @example
 * followsThePointer((base) => <Avatar name="Ana" {...base} />, (container) => container.firstElementChild!);
 */
export function followsThePointer(
  draw: (base: BoxProperties) => ReactElement,
  find: (container: HTMLElement) => Element,
  { pressable = false }: FollowsThePointerOptions = {},
) {
  const { container } = render(draw({}));
  const box = find(container);
  expect(box.getAttribute("data-interactive")).toBe("");
  expect(box.getAttribute("data-state")).toBe(pressable ? "index" : "enabled");
  expect(box.hasAttribute("data-pressable")).toBe(pressable);
  cleanup();
  const other = pressable ? "enabled" : "index";
  const { container: set } = render(draw({ state: other }));
  expect(find(set).getAttribute("data-state")).toBe(other);
  cleanup();
}
