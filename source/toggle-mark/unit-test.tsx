import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToggleMark } from "@sharadox/graphical-user-interface-web-library/toggle-mark";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

afterEach(cleanup);

test("it builds on Box: every base property reaches its mark and wins over its defaults", () => {
  buildsOnBox(
    (base) => <ToggleMark type="checkbox" label="A" checked={false} onChange={() => {}} {...(base as object)} />,
    (container) => container.querySelector("[data-square]")!,
    // Aria attributes go to the native input: the mark is hidden from screen readers.
    { without: ["aria-describedby"] },
  );
});

test("its container and label are parts, each with every base property", () => {
  buildsOnBox(
    (base) => <ToggleMark type="checkbox" label="A" checked={false} onChange={() => {}} container={base} />,
    (container) => container.firstElementChild!,
    // It stays the <label> around the input: a click on the words checks it.
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => <ToggleMark type="radio" label="A" checked={false} onChange={() => {}} labelBox={base} />,
    (container) => container.querySelector("label")!.children[1]!,
  );
});

test("the input's own attributes reach the input, its parts take the mark's color, and checked it keeps its variant", () => {
  const focus = vi.fn();
  render(
    <ToggleMark
      type="checkbox"
      label="Terms"
      checked
      onChange={() => {}}
      id="terms"
      name="terms"
      value="yes"
      required
      tabIndex={3}
      onFocus={focus}
      variant="transparent"
      color="red"
      labelBox={{ color: "blue" }}
    />,
  );
  const input = screen.getByRole("checkbox", { name: "Terms" }) as HTMLInputElement;
  expect([input.id, input.name, input.value, input.required, input.tabIndex]).toEqual([
    "terms",
    "terms",
    "yes",
    true,
    3,
  ]);
  fireEvent.focus(input);
  expect(focus).toHaveBeenCalledOnce();
  const mark = input.parentElement!.querySelector("[data-square]")!;
  expect(mark.getAttribute("data-variant")).toBe("transparent");
  expect(input.closest("label")!.getAttribute("data-color")).toBe("red");
  expect(screen.getByText("Terms").getAttribute("data-color")).toBe("blue");
});

test("a click outside the mark's rounded corner misses it: the invisible input takes the mark's corner", () => {
  render(
    <ToggleMark
      type="checkbox"
      label="A"
      checked={false}
      onChange={() => {}}
      corner={{ base: "circle", 960: "square" }}
    />,
  );
  const wrapper = screen.getByRole("checkbox").parentElement!;
  expect(wrapper.getAttribute("data-style-corner")).toBe("circle");
  expect(wrapper.getAttribute("data-style-corner-960")).toBe("square");
  cleanup();
  render(<ToggleMark type="checkbox" label="A" checked={false} onChange={() => {}} />);
  expect(screen.getByRole("checkbox").parentElement!.hasAttribute("data-style-corner")).toBe(false);
  const sheet = compile(join(process.cwd(), "source/toggle-mark/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.native\) \{[^}]*border-radius: var\(--corner-radius\);/);
  // A native radio's own drawing ignores the corners in its hit area: none, so the curve holds.
  expect(sheet).toMatch(/\.native\) \{[^}]*appearance: none;/);
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(
    <ToggleMark type="checkbox" label="A" checked={false} onChange={() => {}} color={undefined} />,
  );
  expect(container.querySelector('[aria-hidden="true"][data-color]')!.getAttribute("data-color")).toBe("index");
});

test("a checked radio pressed again (a click, or Space, which presses it) asks to be unchecked; a checkbox only toggles", () => {
  const change = vi.fn();
  render(<ToggleMark type="radio" label="A" checked onChange={change} />);
  fireEvent.click(screen.getByRole("radio"));
  expect(change).toHaveBeenCalledExactlyOnceWith(false);
  cleanup();
  const unchecked = vi.fn();
  render(<ToggleMark type="radio" label="A" checked={false} onChange={unchecked} />);
  fireEvent.click(screen.getByRole("radio"));
  expect(unchecked).toHaveBeenCalledExactlyOnceWith(true);
  cleanup();
  const box = vi.fn();
  render(<ToggleMark type="checkbox" label="A" checked onChange={box} />);
  fireEvent.click(screen.getByRole("checkbox"));
  expect(box).toHaveBeenCalledExactlyOnceWith(false);
});
