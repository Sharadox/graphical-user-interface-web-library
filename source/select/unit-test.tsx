import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Select } from "@sharadox/graphical-user-interface-web-library/select";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { checksRules } from "@sharadox/graphical-user-interface-web-library/test-fixture/checks-rules";

afterEach(cleanup);
// Closed: gone, or leaving the way it came (it goes when its animation ends).
const gone = (element: Element | null) => element === null || element.hasAttribute("data-leaving");
const MONTHS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
];

test("a combobox named by its label, showing the placeholder, in a field box with a chevron", () => {
  render(<Select label="Month" placeholder="Choose a month" options={MONTHS} name="month" />);
  const select = screen.getByRole("combobox", { name: "Month" });
  expect(select.textContent).toContain("Choose a month");
  expect(select.getAttribute("aria-expanded")).toBe("false");
  const field = select.closest("[data-field]")!;
  expect(field.getAttribute("data-color")).toBe("index");
  // Its chevron only shows what it does: it sits in the content, at the end (space-between), not in a section.
  expect(field.querySelector('[data-section="suffix"]')).toBeNull();
  expect(field.getAttribute("data-justify")).toBe("space-between");
  const content = field.querySelector('[data-section="content"]')!;
  expect(content.firstElementChild).toBe(select);
  expect(content.lastElementChild!.tagName.toLowerCase()).toBe("svg");
  expect((document.querySelector('input[name="month"]') as HTMLInputElement).value).toBe("");
});

test("a press on its chevron opens and closes it, like a press on its words", () => {
  render(<Select label="Month" options={MONTHS} />);
  const select = screen.getByRole("combobox", { name: "Month" });
  const chevron = select.closest("[data-field]")!.querySelector('[data-section="content"] > svg')!;
  fireEvent.click(chevron);
  expect(select.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(chevron);
  expect(select.getAttribute("aria-expanded")).toBe("false");
});

test("by default its field box and list are outlined, its options transparent, index and medium, in the interface's corner and line", () => {
  render(<Select label="Month" options={MONTHS} defaultValue="2" />);
  const select = screen.getByRole("combobox", { name: "Month" });
  expect(select.closest("[data-field]")!.getAttribute("data-state")).toBe("index");
  fireEvent.click(select);
  for (const box of [select.closest("[data-field]")!, screen.getByRole("listbox"), ...screen.getAllByRole("option")]) {
    expect(box.getAttribute("data-variant")).toBe(box.getAttribute("role") === "option" ? "transparent" : "outlined");
    expect(box.getAttribute("data-color")).toBe("index");
    expect(box.getAttribute("data-size")).toBe("medium");
    expect(box.hasAttribute("data-style-corner")).toBe(false);
    expect(box.hasAttribute("data-style-line")).toBe(false);
  }
});

test("opens on a click, chooses with a click, closes, and keeps the value for forms", () => {
  const change = vi.fn();
  render(<Select label="Month" options={MONTHS} name="month" onChange={change} />);
  const select = screen.getByRole("combobox", { name: "Month" });
  fireEvent.click(select);
  expect(select.getAttribute("aria-expanded")).toBe("true");
  const list = screen.getByRole("listbox", { name: "Month" });
  expect(list.getAttribute("data-variant")).toBe("outlined");
  fireEvent.pointerMove(screen.getByRole("option", { name: "March" }));
  fireEvent.click(screen.getByRole("option", { name: "March" }));
  expect(change).toHaveBeenLastCalledWith("3");
  expect(select.textContent).toContain("March");
  expect(gone(screen.queryByRole("listbox"))).toBe(true);
  expect((document.querySelector('input[name="month"]') as HTMLInputElement).value).toBe("3");
  fireEvent.click(select);
  expect(screen.getByRole("option", { name: "March" }).getAttribute("aria-selected")).toBe("true");
  fireEvent.click(select);
  expect(gone(screen.queryByRole("listbox"))).toBe(true);
});

test("the keyboard works as a native select's", () => {
  const change = vi.fn();
  render(<Select label="Month" options={MONTHS} defaultValue="2" onChange={change} />);
  const select = screen.getByRole("combobox", { name: "Month" });
  const active = () => document.getElementById(select.getAttribute("aria-activedescendant")!)!.textContent;
  fireEvent.keyDown(select, { key: "Tab" }); // closed: nothing
  fireEvent.keyDown(select, { key: "ArrowDown" });
  expect(active()).toBe("February");
  fireEvent.keyDown(select, { key: "ArrowDown" });
  expect(active()).toBe("March");
  fireEvent.keyDown(select, { key: "ArrowUp" });
  fireEvent.keyDown(select, { key: "ArrowUp" });
  fireEvent.keyDown(select, { key: "ArrowUp" });
  expect(active()).toBe("January");
  fireEvent.keyDown(select, { key: "End" });
  expect(active()).toBe("July");
  fireEvent.keyDown(select, { key: "ArrowDown" });
  expect(active()).toBe("July");
  fireEvent.keyDown(select, { key: "Home" });
  fireEvent.keyDown(select, { key: "j" });
  expect(active()).toBe("June");
  fireEvent.keyDown(select, { key: "x" }); // no option starts with x
  expect(active()).toBe("June");
  fireEvent.keyDown(select, { key: "Enter" });
  expect(change).toHaveBeenLastCalledWith("6");
  fireEvent.keyDown(select, { key: " " });
  fireEvent.keyDown(select, { key: "Escape" });
  expect(select.getAttribute("aria-expanded")).toBe("false");
  fireEvent.keyDown(select, { key: "Enter" });
  fireEvent.keyDown(select, { key: "ArrowDown" });
  fireEvent.keyDown(select, { key: "Tab" });
  expect(change).toHaveBeenLastCalledWith("7");
  fireEvent.keyDown(select, { key: "j" }); // closed: a letter chooses the next one starting with it
  expect(change).toHaveBeenLastCalledWith("1");
  fireEvent.keyDown(select, { key: "Shift" });
  expect(select.getAttribute("aria-expanded")).toBe("false");
});

test("a click outside closes it; controlled, disabled, an error and any look", () => {
  const { rerender } = render(<Select label="Month" options={MONTHS} value="7" onChange={() => {}} />);
  const select = screen.getByRole("combobox", { name: "Month" });
  expect(select.textContent).toContain("July");
  fireEvent.click(select);
  fireEvent.pointerDown(document.body);
  expect(gone(screen.queryByRole("listbox"))).toBe(true);
  rerender(<Select label="Month" options={MONTHS} value="7" disabled error="Pick one." color="blue" state="hover" />);
  expect((select as HTMLButtonElement).disabled).toBe(true);
  fireEvent.keyDown(select, { key: "ArrowDown" });
  expect(select.getAttribute("aria-expanded")).toBe("false");
  const field = select.closest("[data-field]")!;
  // With an error, the error color over the one passed.
  expect(field.getAttribute("data-color")).toBe("error");
  expect(field.getAttribute("data-state")).toBe("hover");
  expect(select.getAttribute("aria-invalid")).toBe("true");
});

test("controlled choices wait for the owner; a press inside keeps it open; an error colors it", () => {
  const change = vi.fn();
  render(<Select label="Month" options={MONTHS} value="1" onChange={change} error="Pick one." />);
  const select = screen.getByRole("combobox", { name: "Month" });
  expect(select.closest("[data-field]")!.getAttribute("data-color")).toBe("error");
  fireEvent.click(select);
  fireEvent.pointerDown(screen.getByRole("listbox"));
  // Its list opens in the error color too (a color given to the field, or to the list, wins).
  expect(screen.getByRole("listbox").getAttribute("data-color")).toBe("error");
  expect(screen.getByRole("listbox")).toBeDefined();
  fireEvent.click(screen.getByRole("option", { name: "July" }));
  expect(change).toHaveBeenLastCalledWith("7");
  expect(select.textContent).toContain("January");
});

test("disabled alone, and other keys while open change nothing", () => {
  const { rerender } = render(<Select label="Month" options={MONTHS} />);
  const select = screen.getByRole("combobox", { name: "Month" });
  fireEvent.click(select);
  fireEvent.keyDown(select, { key: "Shift" });
  expect(select.getAttribute("aria-expanded")).toBe("true");
  rerender(<Select label="Month" options={MONTHS} disabled />);
  expect(select.closest("[data-field]")!.getAttribute("data-state")).toBe("disabled");
});

test("takes glass, glow and an icon, and a prefix of its own", () => {
  render(<Select label="Month" options={MONTHS} glass={false} glow icon="calendar" prefix="#" />);
  const field = screen.getByRole("combobox").closest("[data-field]")!;
  expect(field.getAttribute("data-glass")).toBe("false");
  expect(field.nextElementSibling!.hasAttribute("data-glow")).toBe(true);
  expect(field.querySelector('[data-section="content"] > svg')).not.toBeNull();
  expect(field.querySelector('[data-section="prefix"]')!.textContent).toBe("#");
});

test("it builds on Box: every base property reaches its field box and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Select label="Month" options={MONTHS} {...(base as object)} />,
    (container) => container.querySelector("[data-field]")!,
    // Aria attributes go to its button, which a screen reader reads.
    { without: ["aria-describedby"] },
  );
});

test("aria attributes go to its button, the description joined with its hint's; its own combobox ones stay", () => {
  render(
    <Select label="Month" options={MONTHS} hint="Help." aria-describedby="note" aria-required="true" aria-expanded />,
  );
  const button = screen.getByRole("combobox", { name: "Month" });
  expect(button.getAttribute("aria-describedby")!.split(" ")).toEqual(["note", expect.stringMatching(/-hint$/)]);
  expect(button.getAttribute("aria-required")).toBe("true");
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(button.closest("[data-field]")!.hasAttribute("aria-describedby")).toBe(false);
});

test("its list builds on Box: the field's look first, then its own, which win", () => {
  const open = (container: HTMLElement) => {
    fireEvent.click(container.querySelector('[role="combobox"]')!);
    return container.querySelector('[role="listbox"]')!;
  };
  buildsOnBox((base) => <Select label="Month" options={MONTHS} listbox={base} />, open, { floating: true });
  const { container } = render(
    <Select label="Month" options={MONTHS} color="blue" corner="circle" listbox={{ corner: "square" }} />,
  );
  const list = open(container);
  expect(list.getAttribute("data-color")).toBe("blue");
  expect(list.getAttribute("data-style-corner")).toBe("square");
  expect(list.getAttribute("role")).toBe("listbox");
});

test("its list follows its field's look by default (a filled red select opens a filled red list), its own winning", () => {
  const { rerender } = render(<Select label="Month" options={MONTHS} variant="filled" color="red" defaultValue="2" />);
  const select = screen.getByRole("combobox", { name: "Month" });
  const field = select.closest("[data-field]")!;
  expect(field.getAttribute("data-state")).toBe("index");
  fireEvent.click(select);
  // While its list is open, the field looks pressed; the list is active, like every floating panel, in its own fill (filled).
  expect(field.getAttribute("data-state")).toBe("active");
  const list = screen.getByRole("listbox");
  expect(list.getAttribute("data-variant")).toBe("filled");
  expect(list.getAttribute("data-color")).toBe("red");
  expect(list.getAttribute("data-state")).toBe("active");
  expect(list.getAttribute("data-background")).toBeNull();
  expect(list.getAttribute("data-background-color")).toBeNull();
  // Its options keep their transparent look, in the text on the list's fill, so they show on it.
  for (const option of screen.getAllByRole("option")) {
    expect(option.getAttribute("data-variant")).toBe("transparent");
    expect(option.getAttribute("data-color")).toBe("inherit");
  }
  rerender(
    <Select
      label="Month"
      options={MONTHS}
      variant="filled"
      color="red"
      listbox={{ variant: "transparent", color: "blue", state: "enabled", background: "index" }}
      option={{ color: "green" }}
    />,
  );
  expect(list.getAttribute("data-variant")).toBe("transparent");
  expect(list.getAttribute("data-color")).toBe("blue");
  expect(list.getAttribute("data-state")).toBe("enabled");
  expect(list.getAttribute("data-background-color")).toBe("background");
  expect(list.getAttribute("data-background")).toBe("index");
  expect(screen.getAllByRole("option")[0]!.getAttribute("data-color")).toBe("green");
  // A state given to the field stays, open or not; closed, the field is left to the pointer again.
  rerender(<Select label="Month" options={MONTHS} state="hover" />);
  expect(field.getAttribute("data-state")).toBe("hover");
  rerender(<Select label="Month" options={MONTHS} />);
  expect(field.getAttribute("data-state")).toBe("active");
  fireEvent.click(select);
  expect(field.getAttribute("data-state")).toBe("index");
});

test("each option builds on Box: the list's look first, then its own, which win", () => {
  const open = (container: HTMLElement) => {
    fireEvent.click(container.querySelector('[role="combobox"]')!);
    return container.querySelector('[role="option"]')!;
  };
  buildsOnBox((base) => <Select label="Month" options={MONTHS} option={base} />, open);
  const { container } = render(
    <Select label="Month" options={MONTHS} color="blue" listbox={{ corner: "circle", option: { line: "dotted" } }} />,
  );
  const option = open(container);
  expect(option.getAttribute("data-color")).toBe("blue");
  expect(option.getAttribute("data-style-corner")).toBe("circle");
  expect(option.getAttribute("data-style-line")).toBe("dotted");
});

test("a property passed as undefined keeps its default: an error keeps its color", () => {
  const { container } = render(
    <Select label="Size" options={[{ value: "a", label: "A" }]} error="Wrong." color={undefined} />,
  );
  expect(container.querySelector("[data-field]")!.getAttribute("data-color")).toBe("error");
});

import { join } from "node:path";
import { compile } from "sass";

test("its button fills the field box to its edge: no padding of its own to beat the box's filling", () => {
  const sheet = compile(join(process.cwd(), "source/select/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.button\) \{/);
  expect(sheet).not.toMatch(/\.button\) \{[^}]*padding/);
});

test("an inline field, or a transparent one with no background, opens an outlined list: never bare text", () => {
  const { rerender } = render(<Select label="Month" options={MONTHS} variant="inline" />);
  fireEvent.click(screen.getByRole("combobox", { name: "Month" }));
  const list = screen.getByRole("listbox");
  expect(list.getAttribute("data-variant")).toBe("outlined");
  rerender(<Select label="Month" options={MONTHS} variant="transparent" background="none" />);
  expect(list.getAttribute("data-variant")).toBe("outlined");
  rerender(<Select label="Month" options={MONTHS} variant="transparent" />);
  expect(list.getAttribute("data-variant")).toBe("transparent");
  // The list's own variant still wins.
  rerender(<Select label="Month" options={MONTHS} variant="inline" listbox={{ variant: "filled" }} />);
  expect(list.getAttribute("data-variant")).toBe("filled");
});

test("its rules check the chosen value once one was chosen and it was left, live from then on", () => {
  checksRules(
    (value, rules, color) => (
      <Select label="Month" options={MONTHS} value={value} rules={rules} onChange={() => {}} color={color} />
    ),
    {
      values: ["", "2", "1"],
      right: (value) => value !== "2",
    },
  );
});
