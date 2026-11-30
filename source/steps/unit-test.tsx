import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Steps } from "@sharadox/graphical-user-interface-web-library/steps";
import type { StepsProperties } from "@sharadox/graphical-user-interface-web-library/steps/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

const STEPS = [
  { label: "Account", description: "Your name and email" },
  { label: "Address" },
  { label: "Payment" },
  { label: "Review" },
];
const draw = (properties: Partial<StepsProperties> = {}) => (
  <Steps label="Checkout" doneLabel="Done" steps={STEPS} current={1} {...properties} />
);
const items = () => screen.getAllByRole("listitem");

test("an ordered list named by its label; each step done, current or upcoming; the current one marked as the step", () => {
  render(draw({ current: 2 }));
  const list = screen.getByRole("list", { name: "Checkout" });
  expect(list.tagName).toBe("OL");
  // A column on phones, a row from 640 pixels wide.
  expect(list.getAttribute("data-orientation")).toBe("vertical");
  expect(list.getAttribute("data-orientation-640")).toBe("horizontal");
  expect(list.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(list.getAttribute("data-direction-640")).toBe("left-to-right");
  expect(items()[0]!.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(items()[0]!.getAttribute("data-direction-640")).toBe("left-to-right");
  expect(items().map((each) => each.getAttribute("data-status"))).toEqual(["done", "done", "current", "upcoming"]);
  expect(items().map((each) => each.getAttribute("aria-current"))).toEqual([null, null, "step", null]);
  const markers = [...list.querySelectorAll("[data-part='marker']")];
  // Done: a check named for screen readers; current: active, with its number; upcoming: enabled, with its number.
  expect(markers[0]!.querySelector("svg")!.getAttribute("aria-label")).toBe("Done");
  expect(markers[2]!.textContent).toBe("3");
  expect(markers[2]!.getAttribute("data-state")).toBe("active");
  expect(markers[3]!.textContent).toBe("4");
  expect(markers[3]!.getAttribute("data-state")).toBe("enabled");
  expect(markers.map((each) => each.getAttribute("data-variant"))).toEqual(Array(4).fill("outlined"));
  expect(screen.getByText("Your name and email")).toBeDefined();
  // A connector after every step but the last, hidden from screen readers.
  const connectors = list.querySelectorAll("[data-part='connector']");
  expect(connectors).toHaveLength(3);
  expect(connectors[0]!.getAttribute("aria-hidden")).toBe("true");
  expect(items()[3]!.querySelector("[data-part='connector']")).toBeNull();
  // Not clickable: no buttons.
  expect(screen.queryAllByRole("button")).toHaveLength(0);
});

test("vertical: a column, its connectors running down", () => {
  render(draw({ orientation: "vertical" }));
  const list = screen.getByRole("list");
  expect(list.getAttribute("data-orientation")).toBe("vertical");
  expect(list.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(items()[0]!.getAttribute("data-direction")).toBe("top-to-bottom");
});

test("clickable: done steps are buttons going back to them; the current and upcoming ones are not", () => {
  const go = vi.fn();
  render(draw({ current: 2, onStepClick: go }));
  const buttons = screen.getAllByRole("button");
  expect(buttons).toHaveLength(2);
  expect(buttons[0]!.getAttribute("data-variant")).toBe("transparent");
  fireEvent.click(buttons[1]!);
  expect(go).toHaveBeenCalledWith(1);
});

test("it builds on Box: every base property reaches the list and wins over its defaults", () => {
  buildsOnBox(
    (base) => draw(base as Partial<StepsProperties>),
    (container) => container.firstElementChild!,
  );
});

test("its parts build on Box, taking its look first; on a fill they take the text on it", () => {
  const find = (selector: string) => (container: HTMLElement) => container.querySelectorAll(selector)[1]!;
  buildsOnBox((step) => draw({ step }), find("[data-part='step']"));
  buildsOnBox((marker) => draw({ marker }), find("[data-part='marker']"));
  buildsOnBox((labelBox) => draw({ labelBox }), find("[data-part='label']"));
  buildsOnBox(
    (descriptionBox) => draw({ descriptionBox }),
    (container) => container.querySelector("[data-part='description']")!,
  );
  buildsOnBox((connector) => draw({ connector }), find("[data-part='connector']"));
  buildsOnBox((stepContent) => draw({ stepContent }), find("[data-part='content']"));
  buildsOnBox(
    (stepButton) => draw({ current: 3, onStepClick: () => {}, stepButton }),
    (container) => container.querySelectorAll("button")[1]!,
    { without: ["as"] },
  );
  render(draw({ variant: "filled", color: "red", current: 2 }));
  for (const part of screen.getByRole("list").querySelectorAll("[data-part='marker'], li"))
    expect(part.getAttribute("data-color")).toBe("inherit");
});

test("the list, its steps and markers are enabled; a step's button follows the pointer", () => {
  followsThePointer(
    (base) => draw(base as Partial<StepsProperties>),
    (container) => container.firstElementChild!,
  );
  followsThePointer(
    (marker) => draw({ marker }),
    (container) => container.querySelector("[data-part='marker']")!,
  );
  followsThePointer(
    (stepButton) => draw({ onStepClick: () => {}, stepButton }),
    (container) => container.querySelector("button")!,
    { pressable: true },
  );
});

const sheet = () =>
  compile(join(process.cwd(), "source/steps/index.module.scss"), { loadPaths: [join(process.cwd(), "source")] }).css;

test("connectors follow the line style in the border color, across (at the marker's middle) or down (under it); markers never shrink", () => {
  const css = sheet();
  expect(css).toMatch(
    /\.steps\[data-orientation=horizontal\] \.connector \{[^}]*margin-block-start: calc\(\(var\(--current-minimum-size\) - var\(--line-thickness\)\) \/ 2\);[^}]*border-block-start: var\(--line-thickness\) var\(--line-style\) var\(--current-border-color\)/,
  );
  expect(css).toMatch(
    /\.steps\[data-orientation=vertical\] \.connector \{[^}]*margin-inline-start: calc\(var\(--current-minimum-size\) \/ 2\);[^}]*border-inline-start: var\(--line-thickness\) var\(--line-style\) var\(--current-border-color\)/,
  );
  expect(css).toMatch(/\.marker\) \{[^}]*flex: none/);
});

test("across, a connector takes only the room between its step and the next: words go under the marker when they don't fit beside it, steps onto a new row when the row can't hold them", () => {
  render(draw());
  // Lined up at the top, so every connector runs from its marker's middle whatever the words under it.
  expect(items()[0]!.getAttribute("data-align")).toBe("start");
  const css = sheet();
  // No step narrower than its marker or its longest word (with its connector): the row wraps instead of overlapping.
  expect(css).toMatch(/\.steps\[data-orientation=horizontal\] \{[^}]*flex-wrap: wrap/);
  expect(css).toMatch(
    /\.steps\[data-orientation=horizontal\] > \.step \{[^}]*flex: 1 1 0;[^}]*min-inline-size: min-content/,
  );
  // What a step shows flows like words: the marker, then its words beside it or, once they don't fit, under it.
  expect(css).toMatch(/\.steps\[data-orientation=horizontal\] \.content,[^{]*\{[^}]*display: block/);
  expect(css).toMatch(/\.steps\[data-orientation=horizontal\] \.text \{[^}]*display: inline-flex/);
  expect(css).toMatch(/\.content\) \{[^}]*flex: 0 1 auto;[^}]*min-inline-size: 0/);
  // Down, a column without wrapping.
  expect(css).toMatch(/\.steps\[data-orientation=vertical\] \{[^}]*flex-wrap: nowrap/);
});

test("its orientation can change per breakpoint, mobile first", () => {
  render(draw({ orientation: { base: "vertical", 640: "horizontal" } }));
  const list = screen.getByRole("list");
  expect(list.getAttribute("data-orientation")).toBe("vertical");
  expect(list.getAttribute("data-orientation-640")).toBe("horizontal");
  expect(list.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(list.getAttribute("data-direction-640")).toBe("left-to-right");
  expect(items()[0]!.getAttribute("data-direction-640")).toBe("left-to-right");
  const css = sheet();
  for (const width of [640, 960, 1280]) {
    expect(css).toMatch(
      new RegExp(`min-width: ${width}px\\)[^@]*\\.steps\\[data-orientation-${width}=horizontal\\] \\{`),
    );
    expect(css).toMatch(
      new RegExp(`min-width: ${width}px\\)[^@]*\\.steps\\[data-orientation-${width}=vertical\\] \\{`),
    );
  }
});

test("its connectors are never curved, whatever corner they are given: only outlines follow the corner style", () => {
  const sheet = compile(join(process.cwd(), "source/steps/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  // A plain class, beating the box's own (zero-weight) corners whichever style sheet loads last.
  expect(sheet).toMatch(/\n\.connector \{[^}]*border-radius: 0;/);
});

test("one orientation for every width when given one", () => {
  render(draw({ orientation: "horizontal" }));
  const list = screen.getByRole("list");
  expect(list.getAttribute("data-orientation")).toBe("horizontal");
  expect(list.hasAttribute("data-orientation-640")).toBe(false);
});
