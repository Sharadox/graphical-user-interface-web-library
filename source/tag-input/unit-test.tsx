import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { TagInput } from "@sharadox/graphical-user-interface-web-library/tag-input";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { checksRules } from "@sharadox/graphical-user-interface-web-library/test-fixture/checks-rules";

afterEach(cleanup);
const box = (control: Element) => control.closest("[data-field]")!;
/** The tags' list (named by the field's label), apart from the error list. */
const tagList = () => document.querySelector<HTMLElement>("[role=list][aria-labelledby]")!;
const tags = () =>
  [...tagList().querySelectorAll("[role=listitem]")].map((each) => each.firstElementChild!.textContent);
const hidden = (name: string) =>
  [...document.querySelectorAll<HTMLInputElement>(`input[type="hidden"][name="${name}"]`)].map((each) => each.value);
// Closed: gone, or leaving the way it came (it goes when its animation ends).
const gone = (element: Element | null) => element === null || element.hasAttribute("data-leaving");

test("its tags are badges a size down (24) in a list before the input, in an outlined index 32 field box; hidden inputs for forms", () => {
  render(<TagInput label="Tags" name="tag" defaultValue={["faro", "lagos"]} placeholder="Add a tag" />);
  const input = screen.getByRole("textbox", { name: "Tags" }) as HTMLInputElement;
  expect(input.placeholder).toBe("Add a tag");
  expect(input.name).toBe("");
  const field = box(input);
  expect(field.getAttribute("data-variant")).toBe("outlined");
  expect(field.getAttribute("data-color")).toBe("index");
  expect(field.getAttribute("data-size")).toBe("32");
  expect(tagList().getAttribute("aria-labelledby")).toBe(`${input.id}-label`);
  expect(tags()).toEqual(["faro", "lagos"]);
  const badge = tagList().querySelector("[role=listitem]")!;
  expect(badge.hasAttribute("data-badge")).toBe(true);
  expect(badge.getAttribute("data-size")).toBe("24");
  expect(badge.getAttribute("data-outline")).toBe("index");
  expect(badge.getAttribute("data-variant")).toBe("outlined");
  // Its remove button, a real action, is in the badge's suffix: square, transparent with no background, its tag's size.
  const remove = screen.getByRole("button", { name: "Remove faro" });
  expect(remove.closest('[data-section="suffix"]')!.parentElement).toBe(badge);
  expect(remove.hasAttribute("data-square")).toBe(true);
  expect(remove.getAttribute("data-variant")).toBe("transparent");
  expect(remove.getAttribute("data-background")).toBe("none");
  expect(remove.getAttribute("data-size")).toBe("24");
  expect(remove.getAttribute("data-outline")).toBe("index");
  expect(remove.getAttribute("data-state")).toBe("index");
  // Each its own tab stop (the arrows reach them from the input too).
  expect(remove.hasAttribute("tabindex")).toBe(false);
  expect(remove.tabIndex).toBe(0);
  expect(hidden("tag")).toEqual(["faro", "lagos"]);
});

test("Enter or a comma adds a tag (trimmed); Enter on nothing is left to the form", () => {
  const change = vi.fn();
  render(<TagInput label="Tags" onChange={change} />);
  const input = screen.getByRole("textbox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "  faro " } });
  expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
  expect(change).toHaveBeenLastCalledWith(["faro"]);
  expect(input.value).toBe("");
  fireEvent.change(input, { target: { value: "lagos," } });
  expect(tags()).toEqual(["faro", "lagos"]);
  expect(input.value).toBe("");
  // What follows the last comma stays to be typed on.
  fireEvent.change(input, { target: { value: "olhão, sag" } });
  expect(tags()).toEqual(["faro", "lagos", "olhão"]);
  expect(input.value).toBe("sag");
  fireEvent.change(input, { target: { value: "   " } });
  expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(true);
  expect(tags()).toHaveLength(3);
});

test("Backspace on an empty input removes the last tag; with words, it is left to the input", () => {
  const change = vi.fn();
  render(<TagInput label="Tags" defaultValue={["a", "b"]} onChange={change} />);
  const input = screen.getByRole("textbox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "x" } });
  expect(fireEvent.keyDown(input, { key: "Backspace" })).toBe(true);
  expect(tags()).toEqual(["a", "b"]);
  fireEvent.change(input, { target: { value: "" } });
  expect(fireEvent.keyDown(input, { key: "Backspace" })).toBe(false);
  expect(change).toHaveBeenLastCalledWith(["a"]);
  fireEvent.keyDown(input, { key: "Backspace" });
  fireEvent.keyDown(input, { key: "Backspace" });
  expect(tags()).toEqual([]);
});

test("a paste with commas, semicolons, tabs or lines adds every piece; a plain paste is left to the input", () => {
  render(<TagInput label="Tags" />);
  const input = screen.getByRole("textbox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "fa" } });
  const pasted = (text: string) => fireEvent.paste(input, { clipboardData: { getData: () => text } });
  expect(pasted("ro; lagos\nolhão\t, ")).toBe(false);
  expect(tags()).toEqual(["faro", "lagos", "olhão"]);
  expect(input.value).toBe("");
  expect(pasted("tavira")).toBe(true);
  expect(tags()).toHaveLength(3);
});

test("duplicates (ignoring case and accents), a tag the validation refuses and one past the most are rejected, saying why", () => {
  const reject = vi.fn();
  render(
    <TagInput label="Tags" defaultValue={["Olhão"]} maxTags={2} validate={(tag) => tag.length > 1} onReject={reject} />,
  );
  const input = screen.getByRole("textbox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "olhao," } });
  expect(reject).toHaveBeenLastCalledWith("olhao", "duplicate");
  fireEvent.change(input, { target: { value: "x," } });
  expect(reject).toHaveBeenLastCalledWith("x", "invalid");
  fireEvent.change(input, { target: { value: "faro,lagos," } });
  expect(reject).toHaveBeenLastCalledWith("lagos", "maximum");
  expect(tags()).toEqual(["Olhão", "faro"]);
  cleanup();
  render(<TagInput label="Tags" defaultValue={["a"]} allowDuplicates />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "A," } });
  expect(tags()).toEqual(["a", "A"]);
});

test("a tag's remove button removes it and puts the focus back in the input", () => {
  const change = vi.fn();
  render(<TagInput label="Tags" defaultValue={["a", "b"]} onChange={change} removeLabel={(tag) => `Remover ${tag}`} />);
  fireEvent.click(screen.getByRole("button", { name: "Remover a" }));
  expect(change).toHaveBeenLastCalledWith(["b"]);
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
});

test("the arrows move between the tags and the input; Backspace and Delete on a tag remove it", () => {
  render(<TagInput label="Tags" defaultValue={["a", "b", "c"]} />);
  const input = screen.getByRole("textbox") as HTMLInputElement;
  const button = (tag: string) => screen.getByRole("button", { name: `Remove ${tag}` });
  input.focus();
  // With words before the caret, the arrows stay in the input.
  fireEvent.change(input, { target: { value: "x" } });
  input.setSelectionRange(1, 1);
  expect(fireEvent.keyDown(input, { key: "ArrowLeft" })).toBe(true);
  expect(document.activeElement).toBe(input);
  input.setSelectionRange(0, 0);
  fireEvent.keyDown(input, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(button("c"));
  fireEvent.keyDown(button("c"), { key: "ArrowLeft" });
  fireEvent.keyDown(button("b"), { key: "ArrowUp" });
  expect(document.activeElement).toBe(button("a"));
  // At the first, it stays.
  fireEvent.keyDown(button("a"), { key: "ArrowLeft" });
  expect(document.activeElement).toBe(button("a"));
  fireEvent.keyDown(button("a"), { key: "End" });
  expect(document.activeElement).toBe(input);
  fireEvent.keyDown(input, { key: "Home" });
  expect(document.activeElement).toBe(input);
  input.setSelectionRange(0, 0);
  fireEvent.keyDown(input, { key: "ArrowUp" });
  fireEvent.keyDown(button("c"), { key: "Home" });
  expect(document.activeElement).toBe(button("a"));
  fireEvent.keyDown(button("a"), { key: "ArrowRight" });
  fireEvent.keyDown(button("b"), { key: "ArrowDown" });
  fireEvent.keyDown(button("c"), { key: "ArrowRight" });
  expect(document.activeElement).toBe(input);
  // Delete goes to the next; Backspace to the one before, or the next at the first.
  input.setSelectionRange(0, 0);
  fireEvent.keyDown(input, { key: "ArrowLeft" });
  fireEvent.keyDown(button("c"), { key: "ArrowLeft" });
  fireEvent.keyDown(button("b"), { key: "Delete" });
  expect(tags()).toEqual(["a", "c"]);
  expect(document.activeElement).toBe(button("c"));
  fireEvent.keyDown(button("c"), { key: "Backspace" });
  expect(document.activeElement).toBe(button("a"));
  fireEvent.keyDown(button("a"), { key: "Backspace" });
  expect(tags()).toEqual([]);
  expect(document.activeElement).toBe(input);
  // Other keys do nothing.
  expect(fireEvent.keyDown(input, { key: "x" })).toBe(true);
});

test("right to left, the arrows follow the reading direction", () => {
  render(
    <div dir="rtl" style={{ direction: "rtl" }}>
      <TagInput label="Tags" defaultValue={["a", "b"]} />
    </div>,
  );
  const input = screen.getByRole("textbox") as HTMLInputElement;
  input.focus();
  input.setSelectionRange(0, 0);
  fireEvent.keyDown(input, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(input);
  fireEvent.keyDown(input, { key: "ArrowRight" });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove b" }));
  fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove a" }));
  fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove b" }));
});

test("suggestions that match what is typed open under it (a combobox), leaving out the tags it has; Enter or a click adds one", () => {
  render(
    <TagInput label="Tags" defaultValue={["Faro"]} suggestions={["Faro", "Lagos", "Loulé", "Olhão"]} empty="None." />,
  );
  const input = screen.getByRole("combobox", { name: "Tags" }) as HTMLInputElement;
  expect(input.getAttribute("aria-autocomplete")).toBe("list");
  expect(input.getAttribute("aria-expanded")).toBe("false");
  fireEvent.change(input, { target: { value: "lo" } });
  expect(input.getAttribute("aria-expanded")).toBe("true");
  const list = screen.getByRole("listbox");
  expect(list.getAttribute("data-state")).toBe("active");
  expect(list.getAttribute("data-variant")).toBe("outlined");
  expect(screen.getAllByRole("option").map((each) => each.textContent)).toEqual(["Loulé"]);
  fireEvent.change(input, { target: { value: "" } });
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(screen.getAllByRole("option").map((each) => each.textContent)).toEqual(["Lagos", "Loulé", "Olhão"]);
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "ArrowUp" });
  fireEvent.keyDown(input, { key: "ArrowUp" });
  fireEvent.keyDown(input, { key: "ArrowDown" });
  const lit = () => document.getElementById(input.getAttribute("aria-activedescendant")!)!.textContent;
  expect(lit()).toBe("Loulé");
  fireEvent.keyDown(input, { key: "Enter" });
  expect(tags()).toEqual(["Faro", "Loulé"]);
  expect(gone(screen.queryByRole("listbox"))).toBe(true);
  fireEvent.change(input, { target: { value: "o" } });
  fireEvent.click(screen.getByRole("option", { name: "Olhão" }));
  expect(tags()).toEqual(["Faro", "Loulé", "Olhão"]);
  // Nothing matches: it says so; Escape closes, a press outside and leaving too.
  fireEvent.change(input, { target: { value: "zz" } });
  expect(screen.getByText("None.")).toBeDefined();
  fireEvent.keyDown(input, { key: "Escape" });
  expect(input.getAttribute("aria-expanded")).toBe("false");
  expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(true);
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.pointerDown(input);
  expect(input.getAttribute("aria-expanded")).toBe("true");
  fireEvent.pointerDown(document.body);
  expect(input.getAttribute("aria-expanded")).toBe("false");
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.blur(input);
  expect(input.getAttribute("aria-expanded")).toBe("false");
  // Enter on the words typed, with the list open and nothing lit, adds them.
  fireEvent.change(input, { target: { value: "Tavira" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(tags()).toEqual(["Faro", "Loulé", "Olhão", "Tavira"]);
});

test("controlled: it shows the tags it is given", () => {
  const change = vi.fn();
  const { rerender } = render(<TagInput label="Tags" value={["a"]} onChange={change} />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "b," } });
  expect(change).toHaveBeenLastCalledWith(["a", "b"]);
  expect(tags()).toEqual(["a"]);
  rerender(<TagInput label="Tags" value={["a", "b"]} onChange={change} />);
  expect(tags()).toEqual(["a", "b"]);
});

test("disabled: nothing can be added or removed; an error turns it to the error color", () => {
  render(<TagInput label="Tags" defaultValue={["a"]} disabled error="Wrong." />);
  const input = screen.getByRole("textbox") as HTMLInputElement;
  expect(input.disabled).toBe(true);
  expect(box(input).getAttribute("data-state")).toBe("disabled");
  expect(box(input).getAttribute("data-color")).toBe("error");
  expect((screen.getByRole("button", { name: "Remove a" }) as HTMLButtonElement).disabled).toBe(true);
  expect(tagList().querySelector("[role=listitem]")!.getAttribute("data-color")).toBe("error");
});

test("its tags and remove buttons take the field's look, then their own; on a filled field, the text on its fill", () => {
  render(
    <TagInput
      label="Tags"
      defaultValue={["a"]}
      color="green"
      tagBox={{ variant: "filled" }}
      removeButton={{ corner: "square" }}
    />,
  );
  const badge = screen.getByRole("listitem");
  expect(badge.getAttribute("data-color")).toBe("green");
  expect(badge.getAttribute("data-variant")).toBe("filled");
  const remove = screen.getByRole("button");
  // On the filled tag, the text on its fill.
  expect(remove.getAttribute("data-color")).toBe("inherit");
  expect(remove.getAttribute("data-style-corner")).toBe("square");
  cleanup();
  render(<TagInput label="Tags" defaultValue={["a"]} variant="filled" color="green" />);
  expect(screen.getByRole("listitem").getAttribute("data-color")).toBe("inherit");
});

test("it builds on Box: its field box, container, label, hint, error, tags and remove buttons", () => {
  buildsOnBox(
    (base) => <TagInput label="Tags" {...(base as object)} />,
    (container) => container.querySelector("[data-field]")!,
    { without: ["aria-describedby"] },
  );
  buildsOnBox(
    (base) => <TagInput label="Tags" container={base} />,
    (container) => container.firstElementChild!,
  );
  buildsOnBox(
    (base) => <TagInput label="Tags" labelBox={base} />,
    (container) => container.querySelector('[id$="-label"]')!,
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => <TagInput label="Tags" hint="Help." hintBox={base} />,
    (container) => container.querySelector('[id$="-hint"]')!,
  );
  buildsOnBox(
    (base) => <TagInput label="Tags" error="Wrong." errorBox={base} />,
    (container) => container.querySelector('[id$="-error"]')!,
    // Shown, the field has errors: the error color wins over any.
    { without: ["color"] },
  );
  buildsOnBox(
    (base) => <TagInput label="Tags" defaultValue={["a"]} tagBox={base} />,
    (container) => container.querySelector('[role="listitem"]')!,
    // Its suffix is its remove button.
    { without: ["suffix"] },
  );
  buildsOnBox(
    (base) => <TagInput label="Tags" defaultValue={["a"]} removeButton={base as object} />,
    (container) => container.querySelector('[role="listitem"] button')!,
    { without: ["as"] },
  );
});

test("aria attributes go to the input; the list and options take their parts", () => {
  render(
    <TagInput
      label="Tags"
      hint="Help."
      aria-describedby="note"
      suggestions={["a"]}
      listbox={{ corner: "square" }}
      option={{ "data-kind": "suggestion" }}
    />,
  );
  const input = screen.getByRole("combobox");
  expect(input.getAttribute("aria-describedby")!.split(" ")).toEqual(["note", expect.stringMatching(/-hint$/)]);
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(screen.getByRole("listbox").getAttribute("data-style-corner")).toBe("square");
  expect(screen.getByRole("option").getAttribute("data-kind")).toBe("suggestion");
});

test("with an error, its suggestions open in the error color", () => {
  render(<TagInput label="Tags" error="Wrong." suggestions={["a"]} />);
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
  expect(screen.getByRole("listbox").getAttribute("data-color")).toBe("error");
});

test("a press on the field box but on a tag goes to the input; other keys on a tag do nothing", () => {
  const press = vi.fn();
  render(<TagInput label="Tags" defaultValue={["a"]} onClick={press} />);
  const input = screen.getByRole("textbox");
  fireEvent.click(screen.getByRole("listitem"));
  expect(document.activeElement).not.toBe(input);
  fireEvent.click(box(input));
  expect(press).toHaveBeenCalledTimes(2);
  expect(document.activeElement).toBe(input);
  const remove = screen.getByRole("button", { name: "Remove a" });
  remove.focus();
  expect(fireEvent.keyDown(remove, { key: "x" })).toBe(true);
  expect(document.activeElement).toBe(remove);
});

test("its rules check its tags once one was added and it was left, live from then on", () => {
  checksRules<readonly string[]>(
    (value, rules, color) => <TagInput label="Tags" value={value} rules={rules} onChange={() => {}} color={color} />,
    {
      values: [[], ["faro"], ["faro", "lagos"]],
      right: (value) => value.length !== 1,
    },
  );
  render(<TagInput label="Tags" rules={[{ test: (value) => value.length >= 2, message: "Two tags at least." }]} />);
  const input = screen.getByRole("textbox", { name: "Tags" });
  fireEvent.change(input, { target: { value: "faro," } });
  fireEvent.blur(input);
  expect(screen.getByText("Two tags at least.").tagName).toBe("LI");
  expect(box(input).getAttribute("data-color")).toBe("error");
});

test("its tags are a size down from the field's (16 at the least: drawn without their outline), at every breakpoint", () => {
  // 48 holds 32, 32 holds 24, 24 holds 16; 16 holds 16 drawn without their outline, so the field stays 16 pixels tall.
  render(<TagInput label="Tags" defaultValue={["faro"]} size={{ base: 16, 640: 24, 960: 32, 1280: 48 }} />);
  const badge = tagList().querySelector("[role=listitem]")!;
  const sizes = (element: Element) =>
    ["", "-640", "-960", "-1280"].map((width) => [
      element.getAttribute(`data-size${width}`),
      element.getAttribute(`data-outline${width}`),
    ]);
  const expected = [
    ["16", "none"],
    ["16", "index"],
    ["24", "index"],
    ["32", "index"],
  ];
  expect(sizes(badge)).toEqual(expected);
  // The remove button takes its tag's size, and goes without its outline with it.
  expect(sizes(screen.getByRole("button", { name: "Remove faro" }))).toEqual(expected);
  cleanup();
  for (const [field, tag] of [
    [16, "16"],
    [24, "16"],
    [32, "24"],
    [48, "32"],
  ] as const) {
    render(<TagInput label="Tags" defaultValue={["faro"]} size={field} />);
    expect(tagList().querySelector("[role=listitem]")!.getAttribute("data-size")).toBe(tag);
    expect(tagList().querySelector("[role=listitem]")!.getAttribute("data-outline")).toBe(
      field === 16 ? "none" : "index",
    );
    cleanup();
  }
  // A size or an outline given to the tags wins.
  render(<TagInput label="Tags" defaultValue={["faro"]} size={16} tagBox={{ size: 48, outline: "index" }} />);
  expect(tagList().querySelector("[role=listitem]")!.getAttribute("data-size")).toBe("48");
  expect(tagList().querySelector("[role=listitem]")!.getAttribute("data-outline")).toBe("index");
  expect(screen.getByRole("button", { name: "Remove faro" }).getAttribute("data-size")).toBe("48");
});

import { join } from "node:path";
import { compile } from "sass";

test("its tags and input are spaced like every field's content: the section's padding and element gap", () => {
  const sheet = compile(join(process.cwd(), "source/tag-input/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  const content = /\.field\) > :where\(\[data-section=content\]\) \{([^}]*)\}/.exec(sheet)![1]!;
  expect(content).toMatch(/gap: var\(--section-element-gap\)/);
  expect(content).not.toMatch(/padding/);
  expect(sheet).not.toMatch(/scale-4\b/);
});
