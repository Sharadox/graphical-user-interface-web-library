import type { ReactElement } from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { expect } from "vitest";
import type { FieldRule } from "@sharadox/graphical-user-interface-web-library/field/type";

/** The rule every check uses: a value is right when `right` says so. */
export interface ChecksRulesOptions<Value> {
  /** The value it starts with, one that breaks the rule, and one that passes it. */
  values: [start: Value, wrong: Value, right: Value];
  /** Whether a value passes. */
  right: (value: Value) => boolean;
}

/**
 * Checks that a piece built on Field checks its `rules` on its value: nothing at first, then, once the value changed
 * and the field was left, the broken rule's message in the error list (an item of a `ul` describing the control, which
 * is invalid and in the error color, its field box too), gone once the value passes.
 *
 * @example
 * checksRules((value, rules) => <TextField label="Name" value={value} rules={rules} onChange={() => {}} />, {
 *   values: ["", "a", "Ana"],
 *   right: (value) => value.length > 1,
 * });
 */
export function checksRules<Value>(
  draw: (value: Value, rules: FieldRule<Value>[]) => ReactElement,
  { values: [start, wrong, right], right: passes }: ChecksRulesOptions<Value>,
) {
  const rules: FieldRule<Value>[] = [{ test: passes, message: "Not right." }];
  const { container, rerender } = render(draw(start, rules));
  const control = () => document.getElementById(container.querySelector("label")!.htmlFor)!;
  const errorBox = () => container.querySelector('[id$="-error"]');
  const fieldBox = () => control().closest("[data-field]")!;
  fireEvent.blur(control(), { relatedTarget: document.body });
  expect(errorBox()).toBeNull();
  rerender(draw(wrong, rules));
  expect(errorBox()).toBeNull();
  fireEvent.blur(control(), { relatedTarget: document.body });
  expect(errorBox()!.tagName).toBe("UL");
  expect([...errorBox()!.querySelectorAll("li")].map((item) => item.textContent)).toEqual(["Not right."]);
  expect(control().getAttribute("aria-invalid")).toBe("true");
  expect(control().getAttribute("aria-describedby")).toContain(errorBox()!.id);
  expect(fieldBox().getAttribute("data-color")).toBe("error");
  rerender(draw(right, rules));
  expect(errorBox()).toBeNull();
  expect(control().hasAttribute("aria-invalid")).toBe(false);
  expect(fieldBox().getAttribute("data-color")).toBe("index");
  cleanup();
}
