import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Field, fieldErrors } from "@sharadox/graphical-user-interface-web-library/field";
import type { FieldProperties, FieldRule } from "@sharadox/graphical-user-interface-web-library/field/type";
import { FormContext } from "@sharadox/graphical-user-interface-web-library/form-context";
import { InterfaceWords, defineInterfaceWords } from "@sharadox/graphical-user-interface-web-library/interface-words";
import type { FormField } from "@sharadox/graphical-user-interface-web-library/form-context/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

const errorBox = () => document.querySelector<HTMLElement>('[id$="-error"]')!;

test("a label for the control, and its hint and error describing it", () => {
  render(
    <Field label="Email" hint="We never share it." error="Enter an email.">
      {(control) => <input {...control} />}
    </Field>,
  );
  const input = screen.getByRole("textbox", { name: "Email" });
  expect(input.getAttribute("aria-invalid")).toBe("true");
  const described = input
    .getAttribute("aria-describedby")!
    .split(" ")
    .map((id) => document.getElementById(id)!.textContent);
  expect(described).toEqual(["We never share it.", "Enter an email."]);
  // While it has errors, the whole field is in the error color: its box, label, hint and error list.
  expect(errorBox().getAttribute("data-color")).toBe("error");
  expect(screen.getByText("We never share it.").getAttribute("data-color")).toBe("error");
  expect(screen.getByText("Email").closest("label")!.getAttribute("data-color")).toBe("error");
  expect(input.closest("[data-color]")!.getAttribute("data-color")).toBe("error");
});

test("without hint or error, nothing describes the control and it is valid", () => {
  const { container } = render(
    <Field label="Name" className="custom" id="given">
      {(control) => <input {...control} />}
    </Field>,
  );
  const input = screen.getByRole("textbox", { name: "Name" });
  expect(input.id).toBe("given");
  expect(input.hasAttribute("aria-describedby")).toBe(false);
  expect(input.hasAttribute("aria-invalid")).toBe(false);
  expect(container.firstElementChild!.className).toContain("custom");
});

test("a label can be visually hidden and still name the control", () => {
  render(
    <Field label="Search" hideLabel>
      {(control) => <input {...control} />}
    </Field>,
  );
  expect(screen.getByRole("textbox", { name: "Search" })).toBeDefined();
  expect(screen.getByText("Search").getAttribute("data-hidden")).toBe("");
});

test("it builds on Box: every base property reaches the box around the label, control and messages, and wins", () => {
  buildsOnBox(
    (base) => (
      <Field label="Name" {...base}>
        {(control) => <input {...control} />}
      </Field>
    ),
    (container) => container.firstElementChild!,
  );
});

test("its label, hint and error are parts, each with every base property", () => {
  buildsOnBox(
    (base) => (
      <Field label="Name" labelBox={base}>
        {(control) => <input {...control} />}
      </Field>
    ),
    (container) => container.querySelector('[id$="-label"]')!,
    // It stays a <label>: clicking it focuses the control.
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => (
      <Field label="Name" hint="Help." hintBox={base}>
        {(control) => <input {...control} />}
      </Field>
    ),
    (container) => container.querySelector('[id$="-hint"]')!,
  );
  buildsOnBox(
    (base) => (
      <Field label="Name" error="Wrong." errorBox={base}>
        {(control) => <input {...control} />}
      </Field>
    ),
    (container) => container.querySelector('[id$="-error"]')!,
    // While it shows, the field has errors: the error color wins over any (see below).
    { without: ["color"] },
  );
});

test("its parts take the field's color, corner and size, then their own, which win", () => {
  render(
    <Field label="Name" hint="Help." color="red" corner="circle" size={48} hintBox={{ color: "blue" }}>
      {(control) => <input {...control} />}
    </Field>,
  );
  const label = screen.getByText("Name").closest("label")!;
  expect(label.getAttribute("data-color")).toBe("red");
  expect(label.getAttribute("data-style-corner")).toBe("circle");
  expect(label.getAttribute("data-size")).toBe("48");
  const hint = screen.getByText("Help.").closest('[id$="-hint"]')!;
  expect(hint.getAttribute("data-color")).toBe("blue");
  expect(hint.getAttribute("data-size")).toBe("48");
});

test("while it has errors, the error color wins over any color passed, to the field or its parts; fixed, they come back", () => {
  render(
    <Field label="Name" error="Wrong." color="red" errorBox={{ corner: "circle" }}>
      {(control) => <input {...control} />}
    </Field>,
  );
  expect(errorBox().getAttribute("data-color")).toBe("error");
  cleanup();
  render(
    <Field label="Name" error="Wrong." errorBox={{ color: "blue" }}>
      {(control) => <input {...control} />}
    </Field>,
  );
  expect(errorBox().getAttribute("data-color")).toBe("error");
  cleanup();
  const draw = (error?: string) => (
    <Field
      label="Name"
      hint="Help."
      error={error}
      color="red"
      labelBox={{ color: "blue" }}
      hintBox={{ color: "green" }}
    >
      {(control) => <input {...control} />}
    </Field>
  );
  const { container, rerender } = render(draw("Wrong."));
  const colors = () =>
    [container.firstElementChild!, screen.getByText("Name").closest("label")!, screen.getByText("Help.")].map(
      (element) => element.getAttribute("data-color"),
    );
  expect(colors()).toEqual(["error", "error", "error"]);
  rerender(draw());
  expect(colors()).toEqual(["red", "blue", "green"]);
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(
    <Field label="Email" gap={undefined}>
      {(control) => <input {...control} />}
    </Field>,
  );
  expect(container.firstElementChild!.getAttribute("data-gap")).toBe("8");
});

test("the column, hint and error are enabled by default; the label follows the pointer with the hand cursor", () => {
  followsThePointer(
    (base) => (
      <Field label="Name" {...base}>
        {(control) => <input {...control} />}
      </Field>
    ),
    (container) => container.firstElementChild!,
  );
  for (const part of ["labelBox", "hintBox", "errorBox"] as const)
    followsThePointer(
      (box) => (
        <Field label="Name" hint="Help." error="Wrong." {...{ [part]: box }}>
          {(control) => <input {...control} />}
        </Field>
      ),
      (container) => container.querySelector(`[id$="-${part.replace("Box", "")}"]`)!,
      // The label focuses its control: a click on it does something.
      { pressable: part === "labelBox" },
    );
});

test("its label, hint and error are the size's text size", () => {
  expect(fontSizes(compiledStyle("field"), ".label")).toEqual(["var(--current-font-size)"]);
  expect(fontSizes(compiledStyle("field"), ".message")).toEqual(["var(--current-font-size)"]);
});

test("a filled field's label and hint take the text on its fill; its error keeps the error's color", () => {
  render(
    <Field label="Email" hint="Never shared." error="Wrong." variant="filled" color="red">
      {(control) => <input {...control} />}
    </Field>,
  );
  expect(screen.getByText("Email").getAttribute("data-color")).toBe("inherit");
  expect(screen.getByText("Never shared.").getAttribute("data-color")).toBe("inherit");
  expect(errorBox().getAttribute("data-color")).toBe("error");
});

const RULES: FieldRule<string>[] = [
  { test: (value) => value.length >= 8, message: "At least 8 characters." },
  { test: (value) => /\d/.test(value), message: "At least one digit." },
  { test: (value) => /[A-Z]/.test(value), message: "At least one capital letter." },
];

/** A text input in a field that checks it with the rules, the way every field passes its value. */
function Checked(properties: Partial<FieldProperties<string>> & { initial?: string }) {
  const { initial = "", ...field } = properties;
  const [value, setValue] = useState(initial);
  return (
    <Field label="Password" rules={RULES} value={value} {...field}>
      {(control) => (
        <>
          <input {...control} value={value} onChange={(event) => setValue(event.target.value)} />
          <button type="button">Inside</button>
        </>
      )}
    </Field>
  );
}

const input = () => screen.getByRole("textbox", { name: "Password" });
const listed = () => [...(errorBox()?.querySelectorAll("li") ?? [])].map((item) => item.textContent);

test("rules: nothing shows until something is typed and the field is left; then every broken rule, live", () => {
  render(<Checked />);
  // Focused and left empty: nothing.
  fireEvent.focus(input());
  fireEvent.blur(input());
  expect(errorBox()).toBeNull();
  expect(input().hasAttribute("aria-invalid")).toBe(false);
  // Typing: still nothing while it has the focus.
  fireEvent.change(input(), { target: { value: "abc" } });
  expect(errorBox()).toBeNull();
  // Left: every broken rule, one item each, in a real list in the error color.
  fireEvent.blur(input());
  expect(errorBox().tagName).toBe("UL");
  expect(errorBox().getAttribute("role")).toBe("list");
  expect(errorBox().getAttribute("data-color")).toBe("error");
  expect(listed()).toEqual(["At least 8 characters.", "At least one digit.", "At least one capital letter."]);
  expect(input().getAttribute("aria-invalid")).toBe("true");
  expect(input().getAttribute("aria-describedby")).toBe(errorBox().id);
  // From then on, live on every change: solved ones go, new ones come.
  fireEvent.change(input(), { target: { value: "abcdefgh1" } });
  expect(listed()).toEqual(["At least one capital letter."]);
  fireEvent.change(input(), { target: { value: "A" } });
  expect(listed()).toEqual(["At least 8 characters.", "At least one digit."]);
  // None left: the list goes, and the control is valid again.
  fireEvent.change(input(), { target: { value: "Abcdefgh1" } });
  expect(errorBox()).toBeNull();
  expect(input().hasAttribute("aria-invalid")).toBe(false);
  expect(input().hasAttribute("aria-describedby")).toBe(false);
});

test("rules: moving the focus to something inside the field isn't leaving it", () => {
  render(<Checked />);
  fireEvent.change(input(), { target: { value: "abc" } });
  fireEvent.blur(input(), { relatedTarget: screen.getByRole("button", { name: "Inside" }) });
  expect(errorBox()).toBeNull();
  fireEvent.blur(screen.getByRole("button", { name: "Inside" }), { relatedTarget: document.body });
  expect(listed()).toHaveLength(3);
});

test("rules: a value given at first that is left without a change shows nothing", () => {
  render(<Checked initial="abc" />);
  fireEvent.blur(input());
  expect(errorBox()).toBeNull();
});

test("a passed error always shows, first, with the broken rules after it", () => {
  const { rerender } = render(<Checked error="Taken." />);
  expect(listed()).toEqual(["Taken."]);
  expect(input().getAttribute("aria-invalid")).toBe("true");
  fireEvent.change(input(), { target: { value: "Abcdefgh" } });
  fireEvent.blur(input());
  expect(listed()).toEqual(["Taken.", "At least one digit."]);
  rerender(<Checked error={undefined} />);
  expect(listed()).toEqual(["At least one digit."]);
});

test("a form's submit attempt shows the broken rules, even of a field never touched", () => {
  render(
    <form aria-label="Sign Up">
      <Checked />
    </form>,
  );
  fireEvent.submit(screen.getByRole("form"));
  expect(listed()).toHaveLength(3);
});

test("a control the browser finds invalid on a submit attempt shows the broken rules too", () => {
  render(<Checked />);
  fireEvent.invalid(input());
  expect(listed()).toHaveLength(3);
});

test("outside a form, a field with rules works the same; its column's own blur still runs", () => {
  const blur = vi.fn();
  render(<Checked onBlur={blur} />);
  fireEvent.change(input(), { target: { value: "x" } });
  fireEvent.blur(input());
  expect(blur).toHaveBeenCalled();
  expect(listed()).toHaveLength(3);
});

test("the error list keeps the hint's place: described by the hint, then the list", () => {
  render(<Checked hint="Choose a strong one." error="Taken." />);
  expect(
    input()
      .getAttribute("aria-describedby")!
      .split(" ")
      .map((id) => document.getElementById(id)!.tagName),
  ).toEqual(["P", "UL"]);
});

test("fieldErrors lists what a value breaks, for checking a form before sending it", () => {
  expect(fieldErrors("abc", RULES)).toEqual([
    "At least 8 characters.",
    "At least one digit.",
    "At least one capital letter.",
  ]);
  expect(fieldErrors("Abcdefgh1", RULES)).toEqual([]);
  expect(fieldErrors("x")).toEqual([]);
});

test("the error list's items stack, each a line, without markers", () => {
  const sheet = compiledStyle("field");
  expect(sheet).toMatch(/\.errors[^{]*\{[^}]*list-style: none/);
  expect(sheet).toMatch(/\.errors[^{]*\{[^}]*padding: 0/);
});

test("rules: typing counts even when the value stays the same (words typed in a combobox, nothing chosen)", () => {
  render(
    <Field label="City" value="" rules={[{ test: (value) => value !== "", message: "Choose a city." }]}>
      {(control) => <input {...control} />}
    </Field>,
  );
  const city = screen.getByRole("textbox", { name: "City" });
  fireEvent.input(city, { target: { value: "Fa" } });
  fireEvent.blur(city);
  expect(listed()).toEqual(["Choose a city."]);
});

test("in a form, it registers itself: its control's id, whether its value breaks a rule now, what reveals it", () => {
  const fields = new Set<FormField>();
  const register = vi.fn((field: FormField) => {
    fields.add(field);
    return () => fields.delete(field);
  });
  const rules: FieldRule[] = [{ test: (value) => value.length > 2, message: "Too short." }];
  const draw = (value: string) => (
    <FormContext.Provider value={{ pending: false, register }}>
      <Field label="Name" id="name" value={value} rules={rules}>
        {(control) => <input {...control} />}
      </Field>
    </FormContext.Provider>
  );
  const { rerender, unmount } = render(draw("a"));
  // Broken, though nothing shows yet (never touched).
  expect([...fields].map(({ id, broken }) => [id, broken])).toEqual([["name", true]]);
  expect(screen.queryByRole("list")).toBeNull();
  act(() => [...fields][0]!.reveal());
  expect(screen.getByRole("list").textContent).toBe("Too short.");
  rerender(draw("Ana"));
  expect([...fields].map(({ broken }) => broken)).toEqual([false]);
  unmount();
  expect(fields.size).toBe(0);
});

test("a passed error shows, but only its rules count as broken (the caller clears an error of its own)", () => {
  const fields: FormField[] = [];
  render(
    <FormContext.Provider value={{ pending: false, register: (field) => (fields.push(field), () => {}) }}>
      <Field label="Email" error="Already taken.">
        {(control) => <input {...control} />}
      </Field>
    </FormContext.Provider>,
  );
  expect(fields.at(-1)!.broken).toBe(false);
});

describe("the error list's changes are announced politely once typing settles", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const rules = [
    { test: (value: string) => value.length >= 3, message: "At least 3 characters." },
    { test: (value: string) => /\d/.test(value), message: <>At least one digit.</> },
  ];
  const draw = (value: string, error?: string) => (
    <Field label="Code" value={value} rules={rules} error={error}>
      {(control) => <input {...control} value={value} onChange={() => {}} />}
    </Field>
  );
  const region = () => document.querySelector<HTMLElement>("[data-field-announcement]")!;

  test("a polite live region, empty at first, even with an error from the start", () => {
    render(draw("", "Taken."));
    expect(region().getAttribute("aria-live")).toBe("polite");
    act(() => vi.advanceTimersByTime(2000));
    expect(region().textContent).toBe("");
  });

  test("about a second after the last change, the list is said once; unchanged, never again", () => {
    const { rerender } = render(draw(""));
    rerender(draw("a"));
    fireEvent.blur(screen.getByRole("textbox"), { relatedTarget: document.body });
    // Typing on: nothing yet, each change waiting again.
    act(() => vi.advanceTimersByTime(600));
    rerender(draw("ab"));
    act(() => vi.advanceTimersByTime(600));
    expect(region().textContent).toBe("");
    act(() => vi.advanceTimersByTime(400));
    expect(region().textContent).toBe("At least 3 characters. At least one digit.");
    // The same list after more typing: not said again.
    rerender(draw("ac"));
    act(() => vi.advanceTimersByTime(1000));
    expect(region().textContent).toBe("At least 3 characters. At least one digit.");
    // A changed list is said.
    rerender(draw("abc"));
    act(() => vi.advanceTimersByTime(1000));
    expect(region().textContent).toBe("At least one digit.");
    // Fixed: the region empties, nothing to say.
    rerender(draw("abc1"));
    act(() => vi.advanceTimersByTime(1000));
    expect(region().textContent).toBe("");
  });

  test("what a message says: its text and numbers, in elements and lists too, nothing for the rest", () => {
    const { rerender } = render(
      <Field label="Count" error={["Up to ", 12, <b key="b">{[" items", null, false]}</b>, "."]}>
        {(control) => <input {...control} />}
      </Field>,
    );
    rerender(
      <Field label="Count" error={["Up to ", 10, <b key="b">{[" items", null, false]}</b>, "."]}>
        {(control) => <input {...control} />}
      </Field>,
    );
    act(() => vi.advanceTimersByTime(1000));
    expect(region().textContent).toBe("Up to 10 items.");
  });
});

/** Lets the field read its control again once an event is done (a timer later). */
const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 0))));

/** A field whose control the browser checks itself (required, an email), holding its own value. */
const Browser = () => (
  <form aria-label="Sign Up" noValidate>
    <Field label="Email">{(control) => <input {...control} type="email" required />}</Field>
  </form>
);

test("the browser's own checks are rules too: in the field's error list, in the library's words, with the rules' timing", async () => {
  render(<Browser />);
  const email = screen.getByRole<HTMLInputElement>("textbox", { name: "Email" });
  // Focused and left untouched: nothing, though it is empty and required.
  fireEvent.focus(email);
  fireEvent.blur(email);
  await settle();
  expect(errorBox()).toBeNull();
  // Something typed that isn't an email, then left: the browser's own message, in the list.
  fireEvent.input(email, { target: { value: "ana" } });
  await settle();
  expect(errorBox()).toBeNull();
  fireEvent.blur(email);
  await settle();
  expect(listed()).toEqual(["Enter an email address."]);
  expect(email.getAttribute("aria-invalid")).toBe("true");
  // From then on live: fixed, the list goes.
  fireEvent.input(email, { target: { value: "ana@example.com" } });
  await settle();
  expect(errorBox()).toBeNull();
});

test("the browser's checks show on a submit attempt, even of a field never touched, before the rules", async () => {
  render(
    <form aria-label="Sign Up" noValidate>
      <Field label="Code" rules={[{ test: () => false, message: "Never." }]}>
        {(control) => <input {...control} required />}
      </Field>
    </form>,
  );
  fireEvent.submit(screen.getByRole("form"));
  await settle();
  expect(listed()).toEqual(["Fill in this field.", "Never."]);
});

test("the browser's checks in a site's words (the library's configuration), a field's own words winning", async () => {
  const portuguese = defineInterfaceWords({
    validity: { valueMissing: "Preencha este campo.", tooShort: "Use pelo menos {minimum} caracteres." },
  });
  render(
    <InterfaceWords.Provider value={portuguese}>
      <form aria-label="Sign Up" noValidate>
        <Field label="Code">{(control) => <input {...control} required />}</Field>
        <Field label="Name" validityMessages={{ tooShort: ({ minimum }) => `Pelo menos ${minimum}.` }}>
          {(control) => <input {...control} minLength={3} defaultValue="ab" />}
        </Field>
        <Field label="Nickname">{(control) => <input {...control} minLength={3} defaultValue="ab" />}</Field>
      </form>
    </InterfaceWords.Provider>,
  );
  fireEvent.submit(screen.getByRole("form"));
  await settle();
  const lists = [...document.querySelectorAll('[id$="-error"]')].map((list) => list.textContent);
  expect(lists).toEqual(["Preencha este campo.", "Pelo menos 3.", "Use pelo menos 3 caracteres."]);
});

test("in a form, a control the browser finds invalid counts as broken", async () => {
  const fields: FormField[] = [];
  render(
    <FormContext.Provider value={{ pending: false, register: (field) => (fields.push(field), () => {}) }}>
      <Field label="Email">{(control) => <input {...control} required />}</Field>
    </FormContext.Provider>,
  );
  await settle();
  expect(fields.at(-1)!.broken).toBe(true);
});
