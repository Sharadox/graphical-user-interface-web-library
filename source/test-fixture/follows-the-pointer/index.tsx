import type { ReactElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { expect } from "vitest";
import type { BoxProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

export interface FollowsThePointerOptions {
  /** Whether a click on it does something, so it shows the hand cursor (`false` by default). */
  pressable?: boolean;
}

/**
 * Checks that a component's box takes the natural states: by default it is left to the pointer (`data-state="index"`:
 * the hover look while hovered, the pressed look while pressed), any state passed stays, and it is marked pressable
 * (the hand cursor) only when a click on it does something.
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
  expect(box.getAttribute("data-state")).toBe("index");
  expect(box.hasAttribute("data-pressable")).toBe(pressable);
  cleanup();
  const { container: set } = render(draw({ state: "enabled" }));
  expect(find(set).getAttribute("data-state")).toBe("enabled");
  cleanup();
}

/**
 * Checks that a part that is only layout (a card's body column) stays plain, so it never highlights with its piece.
 *
 * @example
 * staysPlain((part) => <Card title="T" body={part} />, (container) => container.firstElementChild!.firstElementChild!);
 */
export function staysPlain(draw: (base: BoxProperties) => ReactElement, find: (container: HTMLElement) => Element) {
  const { container } = render(draw({}));
  const box = find(container);
  expect(box.hasAttribute("data-interactive")).toBe(false);
  expect(box.hasAttribute("data-state")).toBe(false);
  cleanup();
}
