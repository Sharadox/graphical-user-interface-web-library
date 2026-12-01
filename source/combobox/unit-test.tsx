import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { flushSync } from "react-dom";
import { afterEach, expect, test, vi } from "vitest";
import { Combobox, matches } from "@sharadox/graphical-user-interface-web-library/combobox";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { checksRules } from "@sharadox/graphical-user-interface-web-library/test-fixture/checks-rules";

afterEach(cleanup);
// Closed: gone, or leaving the way it came (it goes when its animation ends).
const gone = (element: Element | null) => element === null || element.hasAttribute("data-leaving");
const CITIES = [
  { value: "faro", label: "Faro" },
  { value: "loule", label: "Loulé" },
  { value: "lagos", label: "Lagos" },
  { value: "olhao", label: "Olhão" },
];

test("matches ignore case and accents, anywhere in the words", () => {
  expect(matches("Loulé", "loule")).toBe(true);
  expect(matches("Olhão", "HAO")).toBe(true);
  expect(matches("Faro", "x")).toBe(false);
  expect(matches("Faro", "")).toBe(true);
});

test("its chevron only shows what it does: in the content, at the end (space-between), and a press on it opens the list", () => {
  render(<Combobox label="City" options={CITIES} />);
  const input = screen.getByRole("combobox", { name: "City" });
  const field = input.closest("[data-field]")!;
  expect(field.querySelector('[data-section="suffix"]')).toBeNull();
  expect(field.getAttribute("data-justify")).toBe("space-between");
  const content = field.querySelector('[data-section="content"]')!;
  expect(content.firstElementChild).toBe(input);
  const chevron = content.lastElementChild!;
  expect(chevron.tagName.toLowerCase()).toBe("svg");
  fireEvent.click(chevron);
  expect(document.activeElement).toBe(input);
  expect(input.getAttribute("aria-expanded")).toBe("true");
});

test("by default its field box and list are outlined, its options transparent, index and medium, in the interface's corner and line", () => {
  render(<Combobox label="City" options={CITIES} defaultValue="faro" />);
  const input = screen.getByRole("combobox", { name: "City" });
  expect(input.closest("[data-field]")!.getAttribute("data-state")).toBe("index");
  fireEvent.focus(input);
  for (const box of [input.closest("[data-field]")!, screen.getByRole("listbox"), ...screen.getAllByRole("option")]) {
    expect(box.getAttribute("data-variant")).toBe(box.getAttribute("role") === "option" ? "transparent" : "outlined");
    expect(box.getAttribute("data-color")).toBe("index");
    expect(box.getAttribute("data-size")).toBe("medium");
    expect(box.hasAttribute("data-style-corner")).toBe(false);
    expect(box.hasAttribute("data-style-line")).toBe(false);
  }
});

test("typing filters the options, a click chooses and fills the input", () => {
  const change = vi.fn();
  render(<Combobox label="City" options={CITIES} name="city" onChange={change} placeholder="Type a city" />);
  const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
  expect(input.getAttribute("aria-autocomplete")).toBe("list");
  expect(input.placeholder).toBe("Type a city");
  fireEvent.change(input, { target: { value: "l" } });
  expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Loulé", "Lagos", "Olhão"]);
  fireEvent.click(screen.getByRole("option", { name: "Olhão" }));
  expect(change).toHaveBeenLastCalledWith("olhao");
  expect(input.value).toBe("Olhão");
  expect((document.querySelector('input[name="city"]') as HTMLInputElement).value).toBe("olhao");
  expect(gone(screen.queryByRole("listbox"))).toBe(true);
});

test("the keyboard moves, chooses and closes; nothing found says so", () => {
  const change = vi.fn();
  render(<Combobox label="City" options={CITIES} onChange={change} empty="No city found." />);
  const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(input.getAttribute("aria-expanded")).toBe("true");
  const active = () => document.getElementById(input.getAttribute("aria-activedescendant")!)!.textContent;
  expect(active()).toBe("Faro");
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "ArrowUp" });
  fireEvent.keyDown(input, { key: "ArrowUp" });
  expect(active()).toBe("Faro");
  fireEvent.keyDown(input, { key: "End" });
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(active()).toBe("Olhão");
  fireEvent.keyDown(input, { key: "Home" });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(change).toHaveBeenLastCalledWith("faro");
  fireEvent.keyDown(input, { key: "a" });
  fireEvent.change(input, { target: { value: "zzz" } });
  expect(screen.getByText("No city found.")).toBeDefined();
  fireEvent.keyDown(input, { key: "Enter" }); // nothing to choose
  expect(change).toHaveBeenCalledOnce();
  fireEvent.keyDown(input, { key: "Escape" });
  expect(input.getAttribute("aria-expanded")).toBe("false");
  expect(input.value).toBe("Faro");
});

test("focus opens it, a click outside closes it; controlled, disabled and any look", () => {
  const { rerender } = render(<Combobox label="City" options={CITIES} value="lagos" onChange={() => {}} />);
  const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
  expect(input.value).toBe("Lagos");
  fireEvent.focus(input);
  expect(screen.getAllByRole("option")).toHaveLength(4);
  fireEvent.pointerDown(document.body);
  expect(gone(screen.queryByRole("listbox"))).toBe(true);
  rerender(
    <Combobox
      label="City"
      options={CITIES}
      value="lagos"
      onChange={() => {}}
      disabled
      color="red"
      state="active"
      error="No."
    />,
  );
  expect(input.disabled).toBe(true);
  fireEvent.focus(input);
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(gone(screen.queryByRole("listbox"))).toBe(true);
  const field = input.closest("[data-field]")!;
  // With an error, the error color over the one passed.
  expect(field.getAttribute("data-color")).toBe("error");
  expect(field.getAttribute("data-state")).toBe("active");
});

test("controlled choices wait for the owner; a press inside keeps it open; an error colors it", () => {
  const change = vi.fn();
  render(<Combobox label="City" options={CITIES} value="faro" onChange={change} error="No." />);
  const input = screen.getByRole("combobox", { name: "City" }) as HTMLInputElement;
  expect(input.closest("[data-field]")!.getAttribute("data-color")).toBe("error");
  fireEvent.keyDown(input, { key: "Enter" }); // closed: nothing
  fireEvent.keyDown(input, { key: "ArrowUp" });
  fireEvent.pointerDown(screen.getByRole("listbox"));
  // Its list opens in the error color too (a color given to the field, or to the list, wins).
  expect(screen.getByRole("listbox").getAttribute("data-color")).toBe("error");
  expect(screen.getByRole("listbox")).toBeDefined();
  fireEvent.click(screen.getByRole("option", { name: "Lagos" }));
  expect(change).toHaveBeenLastCalledWith("lagos");
  fireEvent.change(input, { target: { value: "q" } });
  expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  expect(screen.getAllByRole("listbox")[0]!.children).toHaveLength(0);
});

test("disabled alone, and other keys while open change nothing", () => {
  const { rerender } = render(<Combobox label="City" options={CITIES} />);
  const input = screen.getByRole("combobox", { name: "City" });
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "Shift" });
  expect(input.getAttribute("aria-expanded")).toBe("true");
  rerender(<Combobox label="City" options={CITIES} disabled />);
  expect(input.closest("[data-field]")!.getAttribute("data-state")).toBe("disabled");
});

test("takes glass, glow and an icon, and a prefix of its own", () => {
  render(<Combobox label="Month" options={CITIES} glass={false} glow icon="calendar" prefix="#" />);
  const field = screen.getByRole("combobox").closest("[data-field]")!;
  expect(field.getAttribute("data-glass")).toBe("false");
  expect(field.nextElementSibling!.hasAttribute("data-glow")).toBe(true);
  expect(field.querySelector('[data-section="content"] > svg')).not.toBeNull();
  expect(field.querySelector('[data-section="prefix"]')!.textContent).toBe("#");
});

test("it builds on Box: every base property reaches its field box and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Combobox label="City" options={CITIES} {...(base as object)} />,
    (container) => container.querySelector("[data-field]")!,
    // Aria attributes go to its input, which a screen reader reads.
    { without: ["aria-describedby"] },
  );
});

test("aria attributes go to its input, the description joined with its hint's; its own combobox ones stay", () => {
  render(
    <Combobox label="City" options={CITIES} hint="Help." aria-describedby="note" aria-required="true" aria-expanded />,
  );
  const input = screen.getByRole("combobox", { name: "City" });
  expect(input.getAttribute("aria-describedby")!.split(" ")).toEqual(["note", expect.stringMatching(/-hint$/)]);
  expect(input.getAttribute("aria-required")).toBe("true");
  expect(input.getAttribute("aria-expanded")).toBe("false");
  expect(input.closest("[data-field]")!.hasAttribute("aria-describedby")).toBe(false);
});

// Focusing the input opens the list.
const open = (container: HTMLElement, part: string) => {
  fireEvent.focus(container.querySelector('[role="combobox"]')!);
  return container.querySelector(`[role="${part}"]`)!;
};

test("its list builds on Box: the field's look first, then its own, which win", () => {
  buildsOnBox(
    (base) => <Combobox label="City" options={CITIES} listbox={base} />,
    (container) => open(container, "listbox"),
    { floating: true },
  );
  const { container } = render(
    <Combobox label="City" options={CITIES} color="blue" corner="circle" listbox={{ corner: "square" }} />,
  );
  const list = open(container, "listbox");
  expect(list.getAttribute("data-color")).toBe("blue");
  expect(list.getAttribute("data-style-corner")).toBe("square");
});

test("its list follows its field's look by default (a filled red one opens a filled red list), its own winning", () => {
  const { rerender } = render(<Combobox label="City" options={CITIES} variant="filled" color="red" />);
  const input = screen.getByRole("combobox", { name: "City" });
  const field = input.closest("[data-field]")!;
  expect(field.getAttribute("data-state")).toBe("index");
  fireEvent.focus(input);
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
    <Combobox
      label="City"
      options={CITIES}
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
  rerender(<Combobox label="City" options={CITIES} state="hover" />);
  expect(field.getAttribute("data-state")).toBe("hover");
  rerender(<Combobox label="City" options={CITIES} />);
  expect(field.getAttribute("data-state")).toBe("active");
  fireEvent.pointerDown(document.body);
  expect(field.getAttribute("data-state")).toBe("index");
});

test("each option builds on Box: the list's look first, then its own, which win", () => {
  buildsOnBox(
    (base) => <Combobox label="City" options={CITIES} option={base} />,
    (container) => open(container, "option"),
  );
  const { container } = render(
    <Combobox label="City" options={CITIES} color="blue" listbox={{ corner: "circle", option: { line: "dotted" } }} />,
  );
  const option = open(container, "option");
  expect(option.getAttribute("data-color")).toBe("blue");
  expect(option.getAttribute("data-style-corner")).toBe("circle");
  expect(option.getAttribute("data-style-line")).toBe("dotted");
});

test("a property passed as undefined keeps its default: an error keeps its color", () => {
  const { container } = render(
    <Combobox label="Size" options={[{ value: "a", label: "A" }]} error="Wrong." color={undefined} />,
  );
  expect(container.querySelector("[data-field]")!.getAttribute("data-color")).toBe("error");
});

import { join } from "node:path";
import { compile } from "sass";

test("its input fills the field box to its edge: no padding of its own to beat the box's filling", () => {
  const sheet = compile(join(process.cwd(), "source/combobox/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.input\) \{/);
  expect(sheet).not.toMatch(/\.input\) \{[^}]*padding/);
});

test("an inline field, or a transparent one with no background, opens an outlined list: never bare text", () => {
  const { rerender } = render(<Combobox label="City" options={CITIES} variant="inline" />);
  fireEvent.focus(screen.getByRole("combobox", { name: "City" }));
  const list = screen.getByRole("listbox");
  expect(list.getAttribute("data-variant")).toBe("outlined");
  rerender(<Combobox label="City" options={CITIES} variant="transparent" background="none" />);
  expect(list.getAttribute("data-variant")).toBe("outlined");
  rerender(<Combobox label="City" options={CITIES} variant="transparent" />);
  expect(list.getAttribute("data-variant")).toBe("transparent");
  // The list's own variant still wins.
  rerender(<Combobox label="City" options={CITIES} variant="inline" listbox={{ variant: "filled" }} />);
  expect(list.getAttribute("data-variant")).toBe("filled");
});

test("its rules check the chosen value once one was chosen and it was left, live from then on", () => {
  checksRules(
    (value, rules, color) => (
      <Combobox label="City" options={CITIES} value={value} rules={rules} onChange={() => {}} color={color} />
    ),
    { values: ["", CITIES[1]!.value, CITIES[0]!.value], right: (value) => value !== CITIES[1]!.value },
  );
});

test("text replaced at once keeps what was put in: typing renders nothing before the input takes it", () => {
  render(<Combobox label="City" options={CITIES} defaultValue="faro" rules={[]} />);
  const input = screen.getByRole<HTMLInputElement>("combobox", { name: "City" });
  fireEvent.focus(input);
  // A browser runs the pending renders between the listeners of an event (a paste, a fill right after a focus): a
  // render then, before the input's own change, would put the old words back and lose the change.
  input.addEventListener("input", () => flushSync(() => {}), { capture: true });
  fireEvent.input(input, { target: { value: "Lag" } });
  expect(input.value).toBe("Lag");
  expect(screen.getAllByRole("option").map((each) => each.textContent)).toEqual(["Lagos"]);
});
