// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { CodeBoxes } from "@sharadox/graphical-user-interface-web-library/code-boxes";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

const boxes = () => screen.getAllByRole("textbox") as HTMLInputElement[];
const hidden = () => document.querySelector<HTMLInputElement>('input[type="hidden"][name="code"]')!;

test("one box per digit, each moving on to the next, the whole code in one hidden field", () => {
  const complete = vi.fn();
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" onComplete={complete} autoFocus />);
  expect(boxes()).toHaveLength(6);
  expect(screen.getByRole("group", { name: "Code" })).toBeTruthy();
  expect(boxes()[0]!.getAttribute("aria-label")).toBe("Code, digit 1 of 6");
  expect(boxes()[0]!.getAttribute("autocomplete")).toBe("one-time-code");
  expect(boxes()[1]!.getAttribute("autocomplete")).toBe("off");
  expect(document.activeElement).toBe(boxes()[0]);
  for (const [index, digit] of ["1", "2", "3", "4", "5"].entries()) {
    fireEvent.change(boxes()[index]!, { target: { value: digit } });
    expect(document.activeElement).toBe(boxes()[index + 1]);
  }
  expect(complete).not.toHaveBeenCalled();
  fireEvent.change(boxes()[5]!, { target: { value: "6" } });
  expect(hidden().value).toBe("123456");
  expect(complete).toHaveBeenCalledWith("123456");
});

test("numbers only: pasting or autofilling the whole code fills every box, ignoring what isn't a digit", () => {
  const complete = vi.fn();
  render(
    <CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" onComplete={complete} characters="numbers" />,
  );
  expect(boxes().map((box) => box.inputMode)).toEqual(Array.from({ length: 6 }, () => "numeric"));
  fireEvent.paste(boxes()[0]!, { clipboardData: { getData: () => "Code: 123 456" } });
  expect(boxes().map(({ value }) => value)).toEqual(["1", "2", "3", "4", "5", "6"]);
  expect(complete).toHaveBeenCalledWith("123456");
  // Phones put a one-time code from a message into the first box all at once.
  fireEvent.change(boxes()[0]!, { target: { value: "987654" } });
  expect(hidden().value).toBe("987654");
});

test("numbers only: letters are ignored, and backspace and arrows move between boxes", () => {
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" characters="numbers" />);
  fireEvent.change(boxes()[0]!, { target: { value: "a" } });
  expect(boxes()[0]!.value).toBe("");
  fireEvent.change(boxes()[0]!, { target: { value: "4" } });
  fireEvent.change(boxes()[1]!, { target: { value: "2" } });
  boxes()[2]!.focus();
  fireEvent.keyDown(boxes()[2]!, { key: "Backspace" });
  expect(document.activeElement).toBe(boxes()[1]);
  expect(boxes()[1]!.value).toBe("");
  fireEvent.keyDown(boxes()[1]!, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(boxes()[0]);
  fireEvent.keyDown(boxes()[0]!, { key: "ArrowRight" });
  expect(document.activeElement).toBe(boxes()[1]);
  fireEvent.keyDown(boxes()[0]!, { key: "ArrowLeft" });
  fireEvent.keyDown(boxes()[5]!, { key: "ArrowRight" });
  // Backspace on the filled first box clears it; again, on the empty first box, stays there.
  fireEvent.keyDown(boxes()[0]!, { key: "Backspace" });
  expect(boxes()[0]!.value).toBe("");
  fireEvent.keyDown(boxes()[0]!, { key: "Backspace" });
  expect(document.activeElement).toBe(boxes()[0]);
  fireEvent.keyDown(boxes()[1]!, { key: "x" });
  fireEvent.change(boxes()[0]!, { target: { value: "4" } });
  // Typing over a filled box replaces its digit.
  fireEvent.change(boxes()[0]!, { target: { value: "47" } });
  expect(boxes()[0]!.value).toBe("7");
  expect(hidden().value).toBe("7");
});

test("marks the boxes invalid and points them at the error", () => {
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" length={4} invalid describedBy="error" />);
  expect(boxes()).toHaveLength(4);
  expect(boxes().every((box) => box.getAttribute("aria-invalid") === "true")).toBe(true);
  expect(boxes()[0]!.getAttribute("aria-describedby")).toBe("error");
});

test("reads each box's position in the visitor's language", () => {
  render(<CodeBoxes label="Código" digitLabel="algarismo" ofLabel="de" name="code" />);
  expect(boxes()[2]!.getAttribute("aria-label")).toBe("Código, algarismo 3 de 6");
});

test("without a name there is no hidden field; disabled boxes can't be typed in", () => {
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" disabled />);
  expect(document.querySelector('input[type="hidden"]')).toBeNull();
  expect((screen.getAllByRole("textbox")[0] as HTMLInputElement).disabled).toBe(true);
});

test("Backspace on a filled box clears that box and stays on it", () => {
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" />);
  fireEvent.paste(boxes()[0]!, { clipboardData: { getData: () => "123456" } });
  boxes()[2]!.focus();
  fireEvent.keyDown(boxes()[2]!, { key: "Backspace" });
  expect(boxes()[2]!.value).toBe("");
  expect(document.activeElement).toBe(boxes()[2]);
  expect(hidden().value).toBe("12456");
});

test("Delete removes the next box's character, like a text editor: the ones after it move back, the focus stays", () => {
  const complete = vi.fn();
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" onComplete={complete} />);
  fireEvent.paste(boxes()[0]!, { clipboardData: { getData: () => "123456" } });
  complete.mockClear();
  boxes()[2]!.focus();
  const event = new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true });
  act(() => void boxes()[2]!.dispatchEvent(event));
  expect(event.defaultPrevented).toBe(true);
  expect(boxes().map(({ value }) => value)).toEqual(["1", "2", "3", "5", "6", ""]);
  expect(document.activeElement).toBe(boxes()[2]);
  // On an empty box too: what follows moves back.
  fireEvent.keyDown(boxes()[5]!, { key: "Backspace" });
  fireEvent.keyDown(boxes()[0]!, { key: "Backspace" });
  fireEvent.keyDown(boxes()[0]!, { key: "Delete" });
  expect(boxes().map(({ value }) => value)).toEqual(["", "3", "5", "", "", ""]);
  // The last box has nothing after it: nothing changes.
  fireEvent.paste(boxes()[0]!, { clipboardData: { getData: () => "123456" } });
  complete.mockClear();
  boxes()[5]!.focus();
  fireEvent.keyDown(boxes()[5]!, { key: "Delete" });
  expect(hidden().value).toBe("123456");
  expect(document.activeElement).toBe(boxes()[5]);
  expect(complete).not.toHaveBeenCalled();
});

test("a character typed on a filled box replaces it and moves on, the same character too", () => {
  const complete = vi.fn();
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" onComplete={complete} />);
  fireEvent.paste(boxes()[0]!, { clipboardData: { getData: () => "123456" } });
  boxes()[2]!.focus();
  const event = new KeyboardEvent("keydown", { key: "9", bubbles: true, cancelable: true });
  act(() => void boxes()[2]!.dispatchEvent(event));
  expect(event.defaultPrevented).toBe(true);
  expect(boxes().map(({ value }) => value)).toEqual(["1", "2", "9", "4", "5", "6"]);
  expect(document.activeElement).toBe(boxes()[3]);
  expect(complete).toHaveBeenLastCalledWith("129456");
  fireEvent.keyDown(boxes()[3]!, { key: "4" });
  expect(hidden().value).toBe("129456");
  expect(document.activeElement).toBe(boxes()[4]);
  // A space is never part of a code: nothing changes, nothing moves.
  fireEvent.keyDown(boxes()[4]!, { key: " " });
  expect(hidden().value).toBe("129456");
  // Shortcuts and named keys are left alone.
  const paste = new KeyboardEvent("keydown", { key: "v", ctrlKey: true, bubbles: true, cancelable: true });
  boxes()[4]!.dispatchEvent(paste);
  expect(paste.defaultPrevented).toBe(false);
  for (const modifier of ["metaKey", "altKey"]) {
    const shortcut = new KeyboardEvent("keydown", { key: "v", [modifier]: true, bubbles: true, cancelable: true });
    boxes()[4]!.dispatchEvent(shortcut);
    expect(shortcut.defaultPrevented).toBe(false);
  }
  const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
  boxes()[4]!.dispatchEvent(tab);
  expect(tab.defaultPrevented).toBe(false);
  // An empty box takes what is typed the usual way.
  fireEvent.keyDown(boxes()[4]!, { key: "Backspace" });
  const typed = new KeyboardEvent("keydown", { key: "8", bubbles: true, cancelable: true });
  boxes()[4]!.dispatchEvent(typed);
  expect(typed.defaultPrevented).toBe(false);
});

test("numbers only: a letter typed on a filled box changes nothing", () => {
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" characters="numbers" />);
  fireEvent.paste(boxes()[0]!, { clipboardData: { getData: () => "123456" } });
  boxes()[1]!.focus();
  fireEvent.keyDown(boxes()[1]!, { key: "x" });
  expect(hidden().value).toBe("123456");
  expect(document.activeElement).toBe(boxes()[1]);
});

test("a character typed on a filled box where the caret sits before its character keeps the new one", () => {
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" />);
  fireEvent.change(boxes()[0]!, { target: { value: "3" } });
  fireEvent.change(boxes()[0]!, { target: { value: "93" } });
  expect(boxes()[0]!.value).toBe("9");
  fireEvent.change(boxes()[0]!, { target: { value: "99" } });
  expect(boxes()[0]!.value).toBe("9");
});

test("a box typed into after one is cleared fills just that box", () => {
  const complete = vi.fn();
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" onComplete={complete} />);
  fireEvent.paste(boxes()[0]!, { clipboardData: { getData: () => "123456" } });
  fireEvent.keyDown(boxes()[2]!, { key: "Backspace" });
  fireEvent.change(boxes()[2]!, { target: { value: "9" } });
  expect(boxes().map(({ value }) => value)).toEqual(["1", "2", "9", "4", "5", "6"]);
  expect(complete).toHaveBeenLastCalledWith("129456");
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("its digit boxes take its color, color style, corner, line, size and glass; their own looks and state", () => {
  render(
    <CodeBoxes
      label="Code"
      digitLabel="Digit"
      ofLabel="of"
      color="red"
      colorStyle="black"
      corner="circle"
      line="dashed"
      size="large"
      glass={false}
      digit={{ variant: "filled", state: "hover", glow: true }}
    />,
  );
  const box = boxes()[0]!.closest("[data-field]")!;
  expect(looks(box)).toEqual(
    expect.objectContaining({
      "data-color": "red",
      "data-style-color": "black",
      "data-style-corner": "circle",
      "data-style-line": "dashed",
      "data-size": "large",
      "data-glass": "false",
    }),
  );
  expect(box.getAttribute("data-variant")).toBe("filled");
  expect(box.getAttribute("data-state")).toBe("hover");
});

test("invalid boxes are in the error color, whatever color is passed", () => {
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" invalid color="red" digit={{ color: "blue" }} />);
  expect(boxes()[0]!.closest("[data-field]")!.getAttribute("data-color")).toBe("error");
});

test("it builds on Box: every base property reaches its group and wins over its defaults", () => {
  buildsOnBox(
    (base) => <CodeBoxes label="Code" digitLabel="digit" ofLabel="of" {...base} />,
    (container) => container.querySelector("[role=group]")!,
  );
});

test("each digit box is a part: every base property reaches it, over its defaults", () => {
  buildsOnBox(
    (base) => <CodeBoxes label="Code" digitLabel="digit" ofLabel="of" digit={base} />,
    (container) => container.querySelector("input")!.closest("[data-field]")!,
  );
});

test("a property passed as undefined keeps its default", () => {
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" gap={undefined} />);
  expect(screen.getByRole("group").getAttribute("data-gap")).toBe("8");
});

test("the group is enabled by default and each digit (a field, pressable) follows the pointer", () => {
  followsThePointer(
    (base) => <CodeBoxes label="Code" digitLabel="digit" ofLabel="of" {...base} />,
    (container) => container.querySelector("[role=group]")!,
  );
  followsThePointer(
    (digit) => <CodeBoxes label="Code" digitLabel="digit" ofLabel="of" digit={digit} />,
    (container) => container.querySelector("input")!.closest("[data-field]")!,
    { pressable: true },
  );
});

test("each digit is its box's size's text size (16 pixels on large)", () => {
  expect(fontSizes(compiledStyle("code-boxes"), ".box")).toEqual(["var(--current-font-size)"]);
});

import { join } from "node:path";
import { compile } from "sass";

test("each input fills its box to the edge: no padding of its own to beat the box's filling", () => {
  const sheet = compile(join(process.cwd(), "source/code-boxes/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.box\) \{/);
  expect(sheet).not.toMatch(/\.box\) \{[^}]*padding/);
});

test("each digit box is exactly square, the size's 16, 32 or 48 pixels (large by default), spread over the width", () => {
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" />);
  const box = boxes()[0]!.closest("[data-field]")!;
  expect(box.hasAttribute("data-square")).toBe(true);
  expect(box.getAttribute("data-variant")).toBe("outlined");
  expect(box.getAttribute("data-color")).toBe("index");
  expect(box.getAttribute("data-size")).toBe("large");
  expect(screen.getByRole("group").getAttribute("data-size")).toBe("large");
  expect(screen.getByRole("group").getAttribute("data-justify")).toBe("space-between");
  const sheet = compile(join(process.cwd(), "source/code-boxes/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  const cell = /\.cell \{([^}]*)\}/.exec(sheet)![1]!;
  expect(cell).toMatch(/flex: none/);
  expect(cell).toMatch(/inline-size: var\(--current-minimum-size\)/);
  expect(cell).toMatch(/block-size: var\(--current-minimum-size\)/);
  expect(cell).not.toMatch(/min-inline-size/);
  // The input fills the square; nothing of its own makes it taller.
  expect(sheet).not.toMatch(/\.box\) \{[^}]*min-block-size/);
});

test("by default any character goes in a box, one per box; pasting fills them all, leaving out only spaces", () => {
  const complete = vi.fn();
  render(<CodeBoxes label="Code" digitLabel="digit" ofLabel="of" name="code" onComplete={complete} />);
  expect(boxes().map((box) => box.inputMode)).toEqual(Array.from({ length: 6 }, () => "text"));
  for (const [index, character] of ["a", "Z", "#", "é", "😀", "7"].entries())
    fireEvent.change(boxes()[index]!, { target: { value: character } });
  expect(boxes().map(({ value }) => value)).toEqual(["a", "Z", "#", "é", "😀", "7"]);
  expect(complete).toHaveBeenLastCalledWith("aZ#é😀7");
  // A character typed over another keeps the new one, a symbol of two code units too.
  fireEvent.change(boxes()[4]!, { target: { value: "😀😎" } });
  expect(boxes()[4]!.value).toBe("😎");
  fireEvent.change(boxes()[0]!, { target: { value: " " } });
  expect(boxes()[0]!.value).toBe("a");
  fireEvent.paste(boxes()[0]!, { clipboardData: { getData: () => "AB-1 2\n3$" } });
  expect(boxes().map(({ value }) => value)).toEqual(["A", "B", "-", "1", "2", "3"]);
  expect(hidden().value).toBe("AB-123");
  expect(complete).toHaveBeenLastCalledWith("AB-123");
});

test("a filled group's digits take the text on its fill", () => {
  render(<CodeBoxes label="Code" digitLabel="Digit" ofLabel="of" variant="filled" color="red" />);
  for (const box of boxes()) expect(box.closest("[data-color]")!.getAttribute("data-color")).toBe("inherit");
});
