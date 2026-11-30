import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Field } from "@sharadox/graphical-user-interface-web-library/field";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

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
  expect(screen.getByText("Enter an email.").getAttribute("data-color")).toBe("error");
  // The hint is layout: no color of its own (the error's color is what it says).
  expect(screen.getByText("We never share it.").hasAttribute("data-color")).toBe(false);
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
  );
});

test("its parts take the field's color, corner and size, then their own, which win", () => {
  render(
    <Field label="Name" hint="Help." color="red" corner="circle" size="large" hintBox={{ color: "blue" }}>
      {(control) => <input {...control} />}
    </Field>,
  );
  const label = screen.getByText("Name").closest("label")!;
  expect(label.getAttribute("data-color")).toBe("red");
  expect(label.getAttribute("data-style-corner")).toBe("circle");
  expect(label.getAttribute("data-size")).toBe("large");
  const hint = screen.getByText("Help.").closest('[id$="-hint"]')!;
  expect(hint.getAttribute("data-color")).toBe("blue");
  expect(hint.getAttribute("data-size")).toBe("large");
});

test("its error keeps the error color, unless its own part sets another", () => {
  render(
    <Field label="Name" error="Wrong." color="red" errorBox={{ corner: "circle" }}>
      {(control) => <input {...control} />}
    </Field>,
  );
  expect(screen.getByText("Wrong.").getAttribute("data-color")).toBe("error");
  cleanup();
  render(
    <Field label="Name" error="Wrong." errorBox={{ color: "blue" }}>
      {(control) => <input {...control} />}
    </Field>,
  );
  expect(screen.getByText("Wrong.").getAttribute("data-color")).toBe("blue");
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
  expect(screen.getByText("Wrong.").getAttribute("data-color")).toBe("error");
});
