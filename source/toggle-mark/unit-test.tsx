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

test("the pointer reaches the mark itself, so it turns when hovered and pressed, and with its whole label", () => {
  render(<ToggleMark type="checkbox" label="A" checked={false} onChange={() => {}} />);
  const mark = screen.getByRole("checkbox").parentElement!.querySelector("[data-square]")!;
  // It follows the pressable label around it: hovering or pressing the words turns the mark too.
  expect(mark.hasAttribute("data-follow-pressable")).toBe(true);
  expect(screen.getByRole("checkbox").closest("label")!.hasAttribute("data-pressable")).toBe(true);
  const sheet = compile(join(process.cwd(), "source/toggle-mark/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  // The invisible input takes no pointer (the label still checks it; the keyboard and forms still reach it), and
  // nothing around the mark does either: only the mark, whose hit area follows its corner, so a click outside its
  // curve misses it (and the label, rounded alike).
  expect(sheet).toMatch(/\.control\) \{[^}]*pointer-events: none;/);
  expect(sheet).toMatch(/\.mark\) \{[^}]*pointer-events: auto;/);
  expect(sheet).toMatch(/\.native\) \{[^}]*pointer-events: none;/);
  expect(sheet).not.toMatch(/\.native\) \{[^}]*z-index/);
  // The keyboard's focus ring circles the mark, outside it, in the focus color.
  expect(sheet).toMatch(
    /\.native:focus-visible \+ \.mark\) \{\s*outline: var\(--focus-thickness\) solid var\(--focus-color\);/,
  );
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

test("checked, its mark is active by default (its variant kept); unchecked it follows the pointer; a state passed wins", () => {
  const mark = (checked: boolean, state?: "hover") => {
    const { container } = render(
      <ToggleMark type="checkbox" label="Terms" checked={checked} onChange={() => {}} variant="filled" state={state} />,
    );
    const found = container.querySelector("[data-square]")!;
    const shown = [found.getAttribute("data-state"), found.getAttribute("data-variant")];
    cleanup();
    return shown;
  };
  expect(mark(true)).toEqual(["active", "filled"]);
  expect(mark(false)).toEqual(["index", "filled"]);
  expect(mark(true, "hover")).toEqual(["hover", "filled"]);
  const { container } = render(<ToggleMark type="radio" label="One" checked disabled onChange={() => {}} />);
  expect(container.querySelector("[data-square]")!.getAttribute("data-state")).toBe("disabled");
});

test("given the index state (left to the pointer), it still follows the pointer unchecked and is active once checked", () => {
  const mark = (type: "checkbox" | "radio", checked: boolean, disabled = false) => {
    const { container } = render(
      <ToggleMark type={type} label="One" checked={checked} disabled={disabled} onChange={() => {}} state="index" />,
    );
    const state = container.querySelector("[data-square]")!.getAttribute("data-state");
    cleanup();
    return state;
  };
  expect(mark("radio", true)).toBe("active");
  expect(mark("radio", false)).toBe("index");
  expect(mark("checkbox", true)).toBe("active");
  expect(mark("checkbox", false)).toBe("index");
  expect(mark("radio", true, true)).toBe("disabled");
});
