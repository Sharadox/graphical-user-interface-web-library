import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { SearchField } from "@sharadox/graphical-user-interface-web-library/search-field";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { ICON_PATHS } from "@sharadox/icon-web-library/icon-path";
import { checksRules } from "@sharadox/graphical-user-interface-web-library/test-fixture/checks-rules";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const box = (control: Element) => control.closest("[data-field]")!;
// Closed: gone, or leaving the way it came (it goes when its animation ends).
const gone = (element: Element | null) => element === null || element.hasAttribute("data-leaving");
const SUGGESTIONS = [
  { value: "faro", label: "Faro" },
  { value: "loule", label: "Loulé" },
];

test("a search input in a search landmark (a form), a search icon in its main section, outlined index and medium", () => {
  render(<SearchField label="Search" name="query" placeholder="Search the site" />);
  const input = screen.getByRole("searchbox", { name: "Search" }) as HTMLInputElement;
  expect(input.type).toBe("search");
  expect(input.name).toBe("query");
  expect(input.placeholder).toBe("Search the site");
  const landmark = screen.getByRole("search");
  expect(landmark.tagName).toBe("FORM");
  expect(landmark.contains(input)).toBe(true);
  const field = box(input);
  expect(field.getAttribute("data-variant")).toBe("outlined");
  expect(field.getAttribute("data-color")).toBe("index");
  expect(field.getAttribute("data-size")).toBe("medium");
  expect(field.getAttribute("data-state")).toBe("index");
  // Its icon only shows what the field is: in the main section, not a section of its own.
  expect(field.querySelector('[data-section="prefix"]')).toBeNull();
  const content = field.querySelector('[data-section="content"]')!;
  expect(content.firstElementChild!.tagName.toLowerCase()).toBe("svg");
  expect([...content.firstElementChild!.querySelectorAll("path")].map((path) => path.getAttribute("d"))).toContain(
    ICON_PATHS.search.rounded,
  );
  // Nothing to clear yet.
  expect(screen.queryByRole("button")).toBeNull();
});

test("typing shows a clear button in the suffix: square, transparent with no background, index, in the index state", () => {
  const change = vi.fn();
  const clear = vi.fn();
  render(<SearchField label="Search" onChange={change} onClear={clear} />);
  const input = screen.getByRole("searchbox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "faro" } });
  expect(change).toHaveBeenLastCalledWith("faro");
  const button = screen.getByRole("button", { name: "Clear Search" });
  expect(button.closest('[data-section="suffix"]')!.parentElement).toBe(box(input));
  expect(button.hasAttribute("data-square")).toBe(true);
  expect(button.getAttribute("data-variant")).toBe("transparent");
  expect(button.getAttribute("data-background")).toBe("none");
  expect(button.getAttribute("data-color")).toBe("index");
  expect(button.getAttribute("data-state")).toBe("index");
  expect(button.getAttribute("data-size")).toBe("medium");
  expect([...button.querySelectorAll("path")].map((path) => path.getAttribute("d"))).toContain(
    ICON_PATHS.close.rounded,
  );
  // A press keeps the focus in the input.
  expect(fireEvent.mouseDown(button)).toBe(false);
  fireEvent.click(button);
  expect(input.value).toBe("");
  expect(change).toHaveBeenLastCalledWith("");
  expect(clear).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(input);
  expect(screen.queryByRole("button")).toBeNull();
});

test("Escape clears; Enter searches (and keeps the form from sending); a submit searches too", () => {
  const search = vi.fn();
  const change = vi.fn();
  render(<SearchField label="Search" defaultValue="lagos" onSearch={search} onChange={change} />);
  const input = screen.getByRole("searchbox") as HTMLInputElement;
  expect(input.value).toBe("lagos");
  expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
  expect(search).toHaveBeenLastCalledWith("lagos");
  expect(fireEvent.submit(screen.getByRole("search"))).toBe(false);
  expect(search).toHaveBeenCalledTimes(2);
  fireEvent.keyDown(input, { key: "a" });
  expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(false);
  expect(input.value).toBe("");
  expect(change).toHaveBeenLastCalledWith("");
  // Empty, Escape is left to the page (a dialog around it closes).
  expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(true);
});

test("without onSearch, Enter and the form are left alone: the form sends itself (to its action)", () => {
  render(<SearchField label="Search" container={{ action: "/search" }} />);
  const input = screen.getByRole("searchbox");
  expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(true);
  const form = screen.getByRole("search");
  expect(form.getAttribute("action")).toBe("/search");
  form.addEventListener("submit", (event) => event.preventDefault());
  const submit = vi.fn();
  form.addEventListener("submit", submit);
  fireEvent.submit(form);
  expect(submit).toHaveBeenCalledOnce();
});

test("onDebouncedChange waits for the typing to settle; clearing and searching don't wait", () => {
  vi.useFakeTimers();
  const settled = vi.fn();
  const search = vi.fn();
  render(<SearchField label="Search" onDebouncedChange={settled} onSearch={search} />);
  const input = screen.getByRole("searchbox");
  fireEvent.change(input, { target: { value: "f" } });
  act(() => vi.advanceTimersByTime(200));
  fireEvent.change(input, { target: { value: "fa" } });
  act(() => vi.advanceTimersByTime(299));
  expect(settled).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(settled).toHaveBeenCalledExactlyOnceWith("fa");
  fireEvent.change(input, { target: { value: "far" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(settled).toHaveBeenLastCalledWith("far");
  expect(search).toHaveBeenLastCalledWith("far");
  act(() => vi.advanceTimersByTime(1000));
  expect(settled).toHaveBeenCalledTimes(2);
  fireEvent.keyDown(input, { key: "Escape" });
  expect(settled).toHaveBeenLastCalledWith("");
  // Its own delay, and nothing left waiting once it is gone.
  cleanup();
  const other = vi.fn();
  render(<SearchField label="Search" onDebouncedChange={other} debounceDelay={50} />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "x" } });
  act(() => vi.advanceTimersByTime(50));
  expect(other).toHaveBeenCalledExactlyOnceWith("x");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "xy" } });
  cleanup();
  act(() => vi.advanceTimersByTime(1000));
  expect(other).toHaveBeenCalledOnce();
});

test("controlled: it shows the value it is given", () => {
  const change = vi.fn();
  const { rerender } = render(<SearchField label="Search" value="a" onChange={change} />);
  const input = screen.getByRole("searchbox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "ab" } });
  expect(change).toHaveBeenLastCalledWith("ab");
  expect(input.value).toBe("a");
  rerender(<SearchField label="Search" value="ab" onChange={change} />);
  expect(input.value).toBe("ab");
});

test("suggestions open under it as a list (a combobox); the arrows move, Enter chooses and searches, Escape closes", () => {
  const search = vi.fn();
  const suggestion = vi.fn();
  render(<SearchField label="Search" suggestions={SUGGESTIONS} onSearch={search} onSuggestion={suggestion} />);
  const input = screen.getByRole("combobox", { name: "Search" }) as HTMLInputElement;
  expect(input.type).toBe("search");
  expect(input.getAttribute("aria-autocomplete")).toBe("list");
  expect(input.getAttribute("aria-expanded")).toBe("false");
  fireEvent.change(input, { target: { value: "l" } });
  expect(input.getAttribute("aria-expanded")).toBe("true");
  const list = screen.getByRole("listbox");
  expect(input.getAttribute("aria-controls")).toBe(list.id);
  expect(list.getAttribute("data-variant")).toBe("outlined");
  expect(list.getAttribute("data-state")).toBe("active");
  expect(list.getAttribute("data-background-color")).toBe("background");
  // Nothing lit until the arrows move: Enter searches what was typed.
  expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "ArrowDown" });
  const lit = () => document.getElementById(input.getAttribute("aria-activedescendant")!)!.textContent;
  expect(lit()).toBe("Loulé");
  fireEvent.keyDown(input, { key: "ArrowUp" });
  fireEvent.keyDown(input, { key: "ArrowUp" });
  expect(lit()).toBe("Faro");
  fireEvent.keyDown(input, { key: "ArrowDown" });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(input.value).toBe("Loulé");
  expect(search).toHaveBeenLastCalledWith("Loulé");
  expect(suggestion).toHaveBeenLastCalledWith({ value: "loule", label: "Loulé" });
  expect(gone(screen.queryByRole("listbox"))).toBe(true);
  // The arrows open it again; Escape closes it first, then clears.
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(input.getAttribute("aria-expanded")).toBe("true");
  fireEvent.keyDown(input, { key: "Escape" });
  expect(input.getAttribute("aria-expanded")).toBe("false");
  expect(input.value).toBe("Loulé");
  fireEvent.keyDown(input, { key: "Escape" });
  expect(input.value).toBe("");
  // Enter with nothing lit searches the words typed.
  fireEvent.change(input, { target: { value: "fa" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(search).toHaveBeenLastCalledWith("fa");
});

test("a click on a suggestion chooses it; a click outside or leaving the field closes the list", () => {
  const search = vi.fn();
  render(<SearchField label="Search" suggestions={SUGGESTIONS} onSearch={search} />);
  const input = screen.getByRole("combobox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "f" } });
  fireEvent.click(screen.getByRole("option", { name: "Faro" }));
  expect(search).toHaveBeenLastCalledWith("Faro");
  fireEvent.change(input, { target: { value: "fa" } });
  fireEvent.pointerDown(input);
  expect(input.getAttribute("aria-expanded")).toBe("true");
  fireEvent.pointerDown(document.body);
  expect(input.getAttribute("aria-expanded")).toBe("false");
  fireEvent.keyDown(input, { key: "ArrowUp" });
  expect(input.getAttribute("aria-expanded")).toBe("true");
  fireEvent.blur(input);
  expect(input.getAttribute("aria-expanded")).toBe("false");
  // Other keys leave it closed; an empty list never opens.
  fireEvent.keyDown(input, { key: "x" });
  expect(input.getAttribute("aria-expanded")).toBe("false");
  cleanup();
  render(<SearchField label="Search" suggestions={[]} />);
  const empty = screen.getByRole("combobox");
  fireEvent.change(empty, { target: { value: "f" } });
  expect(screen.queryByRole("listbox")).toBeNull();
});

test("disabled: no clear button, and an error turns it to the error color", () => {
  render(<SearchField label="Search" defaultValue="x" disabled error="Too short." />);
  const input = screen.getByRole("searchbox") as HTMLInputElement;
  expect(input.disabled).toBe(true);
  expect(box(input).getAttribute("data-state")).toBe("disabled");
  expect(box(input).getAttribute("data-color")).toBe("error");
  expect(screen.queryByRole("button")).toBeNull();
});

test("the clear button takes the field's look, then its own; on a filled field, the text on its fill", () => {
  render(
    <SearchField
      label="Search"
      defaultValue="x"
      color="green"
      size="large"
      suffix="!"
      clearLabel="Limpar a Pesquisa"
      clearButton={{ corner: "square" }}
    />,
  );
  const button = screen.getByRole("button", { name: "Limpar a Pesquisa" });
  expect(button.getAttribute("data-color")).toBe("green");
  expect(button.getAttribute("data-size")).toBe("large");
  expect(button.getAttribute("data-style-corner")).toBe("square");
  expect(button.closest('[data-section="suffix"]')!.textContent).toBe("!");
  cleanup();
  render(<SearchField label="Search" defaultValue="x" variant="filled" color="green" />);
  expect(screen.getByRole("button").getAttribute("data-color")).toBe("inherit");
});

test("it builds on Box: its field box, its container (the landmark), label, hint, error and clear button", () => {
  buildsOnBox(
    (base) => <SearchField label="Search" {...(base as object)} />,
    (container) => container.querySelector("[data-field]")!,
    { without: ["aria-describedby"] },
  );
  buildsOnBox(
    (base) => <SearchField label="Search" container={base} />,
    (container) => container.firstElementChild!,
  );
  buildsOnBox(
    (base) => <SearchField label="Search" labelBox={base} />,
    (container) => container.querySelector('[id$="-label"]')!,
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => <SearchField label="Search" hint="Help." hintBox={base} />,
    (container) => container.querySelector('[id$="-hint"]')!,
  );
  buildsOnBox(
    (base) => <SearchField label="Search" error="Wrong." errorBox={base} />,
    (container) => container.querySelector('[id$="-error"]')!,
    // Shown, the field has errors: the error color wins over any.
    { without: ["color"] },
  );
  buildsOnBox(
    (base) => <SearchField label="Search" defaultValue="x" clearButton={base as object} />,
    (container) => container.querySelector("button")!,
    // A button is its own tag.
    { without: ["as"] },
  );
});

test("aria attributes go to the input; the list and options take their parts", () => {
  render(
    <SearchField
      label="Search"
      hint="Help."
      aria-describedby="note"
      suggestions={SUGGESTIONS}
      listbox={{ corner: "square" }}
      option={{ "data-kind": "suggestion" }}
    />,
  );
  const input = screen.getByRole("combobox");
  expect(input.getAttribute("aria-describedby")!.split(" ")).toEqual(["note", expect.stringMatching(/-hint$/)]);
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(screen.getByRole("listbox").getAttribute("data-style-corner")).toBe("square");
  expect(screen.getAllByRole("option")[0]!.getAttribute("data-kind")).toBe("suggestion");
});

test("with an error, its suggestions open in the error color", () => {
  render(<SearchField label="Search" error="Wrong." suggestions={SUGGESTIONS} />);
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
  expect(screen.getByRole("listbox").getAttribute("data-color")).toBe("error");
});

test("the landmark's own submit handler runs first; prevented, nothing is searched", () => {
  const search = vi.fn();
  const submitted = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
  const { rerender } = render(<SearchField label="Search" onSearch={search} container={{ onSubmit: submitted }} />);
  fireEvent.submit(screen.getByRole("search"));
  expect(submitted).toHaveBeenCalledOnce();
  expect(search).not.toHaveBeenCalled();
  rerender(<SearchField label="Search" onSearch={search} container={{ onSubmit: () => {} }} />);
  fireEvent.submit(screen.getByRole("search"));
  expect(search).toHaveBeenCalledOnce();
});

test("its rules show under it once something was typed and it was left, live from then on", () => {
  checksRules(
    (value, rules, color) => (
      <SearchField label="Search" value={value} rules={rules} onChange={() => {}} color={color} />
    ),
    {
      values: ["", "a", "ab"],
      right: (value) => value.length !== 1,
    },
  );
  render(<SearchField label="Search" rules={[{ test: (value) => value.length > 2, message: "Three letters." }]} />);
  const input = screen.getByRole("searchbox", { name: "Search" });
  fireEvent.change(input, { target: { value: "ab" } });
  fireEvent.blur(input);
  expect(screen.getByText("Three letters.").tagName).toBe("LI");
  expect(box(input).getAttribute("data-color")).toBe("error");
});
