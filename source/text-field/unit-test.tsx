import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { TextField } from "@sharadox/graphical-user-interface-web-library/text-field";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { ICON_PATHS } from "@sharadox/icon-web-library/icon-path";
import { checksRules } from "@sharadox/graphical-user-interface-web-library/test-fixture/checks-rules";
import { speaksValidityMessages } from "@sharadox/graphical-user-interface-web-library/test-fixture/speaks-validity-messages";

afterEach(cleanup);
const box = (control: HTMLElement) => control.closest("[data-field]")!;

test("an input named by its label, in an outlined, index, 32 field box", () => {
  const change = vi.fn();
  render(<TextField label="Name" name="name" placeholder="Your name" onChange={change} />);
  const input = screen.getByRole("textbox", { name: "Name" });
  expect(input.tagName).toBe("INPUT");
  expect(input.getAttribute("name")).toBe("name");
  expect(input.getAttribute("placeholder")).toBe("Your name");
  expect(box(input).getAttribute("data-variant")).toBe("outlined");
  expect(box(input).getAttribute("data-color")).toBe("index");
  expect(box(input).getAttribute("data-size")).toBe("32");
  expect(box(input).getAttribute("data-state")).toBe("index");
  expect(box(input).hasAttribute("data-style-corner")).toBe(false);
  expect(box(input).hasAttribute("data-style-line")).toBe(false);
  fireEvent.change(input, { target: { value: "Ana" } });
  expect(change).toHaveBeenCalledOnce();
});

test("a prefix and a suffix are sections of their own", () => {
  render(<TextField label="Price" prefix="€" suffix=".00" type="number" />);
  const field = box(screen.getByRole("spinbutton", { name: "Price" }));
  expect([...field.children].map((section) => section.textContent)).toEqual(["€", "", ".00"]);
});

test("an error turns the field to the error color and describes the input", () => {
  render(<TextField label="Email" error="Enter an email." hint="We never share it." />);
  const input = screen.getByRole("textbox", { name: "Email" });
  expect(box(input).getAttribute("data-color")).toBe("error");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(input.getAttribute("aria-describedby")!.split(" ")).toHaveLength(2);
});

test("disabled, or any forced state, and every look passes to the field box", () => {
  render(
    <TextField
      label="Code"
      disabled
      variant="filled"
      color="blue"
      size={48}
      corner="circle"
      line="dashed"
      colorStyle="black"
    />,
  );
  const input = screen.getByRole("textbox", { name: "Code" }) as HTMLInputElement;
  expect(input.disabled).toBe(true);
  const field = box(input);
  expect(field.getAttribute("data-state")).toBe("disabled");
  for (const [name, value] of [
    ["data-variant", "filled"],
    ["data-color", "blue"],
    ["data-size", "48"],
    ["data-style-corner", "circle"],
    ["data-style-line", "dashed"],
    ["data-style-color", "black"],
  ] as const)
    expect(field.getAttribute(name)).toBe(value);
  cleanup();
  render(<TextField label="Code" state="hover" />);
  expect(box(screen.getByRole("textbox")).getAttribute("data-state")).toBe("hover");
});

test("multiline, it is a text area with its rows", () => {
  render(<TextField label="Message" multiline rows={6} defaultValue="Hello" />);
  const area = screen.getByRole("textbox", { name: "Message" }) as HTMLTextAreaElement;
  expect(area.tagName).toBe("TEXTAREA");
  expect(area.getAttribute("rows")).toBe("6");
  expect(area.value).toBe("Hello");
  expect(box(area).getAttribute("data-multiline")).toBe("");
});

test("takes glass, glow and an icon, and a prefix of its own", () => {
  render(<TextField label="Name" glass={false} glow icon="user" prefix="#" />);
  const field = screen.getByRole("textbox").closest("[data-field]")!;
  expect(field.getAttribute("data-glass")).toBe("false");
  expect(field.nextElementSibling!.hasAttribute("data-glow")).toBe(true);
  expect(field.querySelector('[data-section="content"] > svg')).not.toBeNull();
  expect(field.querySelector('[data-section="prefix"]')!.textContent).toBe("#");
});

test("it builds on Box: every base property reaches its field box and wins over its defaults", () => {
  buildsOnBox(
    (base) => <TextField label="Name" {...base} />,
    (container) => container.querySelector("[data-field]")!,
    // Aria attributes go to the input, which a screen reader reads.
    { without: ["aria-describedby"] },
  );
  buildsOnBox(
    (base) => <TextField label="Message" multiline {...base} />,
    (container) => container.querySelector("[data-field]")!,
    { without: ["aria-describedby"] },
  );
});

test("its container, label, hint and error are parts, each with every base property", () => {
  buildsOnBox(
    (base) => <TextField label="Name" container={base} />,
    (container) => container.firstElementChild!,
  );
  buildsOnBox(
    (base) => <TextField label="Name" labelBox={base} />,
    (container) => container.querySelector('[id$="-label"]')!,
    // It stays a <label>: clicking it focuses the input.
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => <TextField label="Name" hint="Help." hintBox={base} />,
    (container) => container.querySelector('[id$="-hint"]')!,
  );
  buildsOnBox(
    (base) => <TextField label="Name" error="Wrong." errorBox={base} />,
    (container) => container.querySelector('[id$="-error"]')!,
    // Shown, the field has errors: the error color wins over any.
    { without: ["color"] },
  );
});

test("the input's own attributes reach the input; the box's, the field box; its parts take the field's color", () => {
  const focus = vi.fn();
  render(
    <TextField
      label="Code"
      hint="Six digits."
      required
      maxLength={6}
      tabIndex={2}
      autoComplete="one-time-code"
      onFocus={focus}
      title="The code"
      data-kind="code"
      color="green"
    />,
  );
  const input = screen.getByRole("textbox", { name: "Code" });
  expect(input.hasAttribute("required")).toBe(true);
  expect(input.getAttribute("maxlength")).toBe("6");
  expect(input.getAttribute("tabindex")).toBe("2");
  expect(input.getAttribute("autocomplete")).toBe("one-time-code");
  fireEvent.focus(input);
  expect(focus).toHaveBeenCalledOnce();
  const field = box(input);
  expect(field.getAttribute("title")).toBe("The code");
  expect(field.getAttribute("data-kind")).toBe("code");
  expect(screen.getByText("Six digits.").getAttribute("data-color")).toBe("green");
  expect(screen.getByText("Code").getAttribute("data-color")).toBe("green");
});

test("aria attributes go to the input or text area, the description joined with its hint's; the field box keeps none", () => {
  for (const multiline of [false, true] as const) {
    render(
      multiline ? (
        <TextField label="Note" multiline hint="Help." aria-describedby="note" aria-required="true" />
      ) : (
        <TextField label="Note" hint="Help." aria-describedby="note" aria-required="true" />
      ),
    );
    const control = screen.getByRole("textbox", { name: "Note" });
    expect(control.getAttribute("aria-describedby")!.split(" ")).toEqual(["note", expect.stringMatching(/-hint$/)]);
    expect(control.getAttribute("aria-required")).toBe("true");
    expect(box(control).hasAttribute("aria-describedby")).toBe(false);
    expect(box(control).hasAttribute("aria-required")).toBe(false);
    cleanup();
  }
});

test("a property passed as undefined keeps its default: an error keeps its color", () => {
  const { container } = render(<TextField label="Email" error="Wrong." color={undefined} />);
  expect(container.querySelector("[data-field]")!.getAttribute("data-color")).toBe("error");
});

import { join } from "node:path";
import { compile } from "sass";

test("its input fills the field box to its edge (the box gives it the content's padding), a text area with room around its lines", () => {
  const sheet = compile(join(process.cwd(), "source/text-field/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  // No padding of its own to beat the box's filling.
  expect(sheet).not.toMatch(/\(\.control\) \{[^}]*padding/);
  // As tall as two lines and their padding were inside the content, now that it holds the content's padding.
  expect(sheet).toMatch(
    /textarea\.control\) \{[^}]*min-block-size: calc\(2 \* \(var\(--section-minimum-size\) - 2 \* var\(--section-edge\)\) \+ var\(--control-padding-block-start\) \+ var\(--control-padding-block-end\)\);[^}]*padding-block: calc\(var\(--control-padding-block-start\) \+ var\(--scale-8\)\) calc\(var\(--control-padding-block-end\) \+ var\(--scale-8\)\);/,
  );
});

test("a password field has a button in its suffix showing and hiding the password, named and pressed for screen readers", () => {
  render(<TextField label="Password" type="password" name="password" showPasswordLabel="Mostrar a Palavra-Passe" />);
  const input = screen.getByLabelText("Password") as HTMLInputElement;
  const button = screen.getByRole("button", { name: "Mostrar a Palavra-Passe" });
  expect(input.type).toBe("password");
  expect(button.getAttribute("type")).toBe("button");
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(button.getAttribute("aria-controls")).toBe(input.id);
  // In the field box's suffix: a square button with no background, index and in the index state, of the field's size.
  expect(button.closest('[data-section="suffix"]')!.parentElement).toBe(box(input));
  expect(button.hasAttribute("data-square")).toBe(true);
  expect(button.getAttribute("data-variant")).toBe("transparent");
  expect(button.getAttribute("data-background")).toBe("none");
  expect(button.getAttribute("data-color")).toBe("index");
  expect(button.getAttribute("data-state")).toBe("index");
  expect(button.getAttribute("data-size")).toBe("32");
  // An eye while hidden (press to show), a crossed eye while shown (press to hide).
  // Its icon draws every corner version (the corner style picks one): the eye's.
  const drawn = () => [...button.querySelectorAll("path")].map((path) => path.getAttribute("d"));
  expect(drawn()).toContain(ICON_PATHS.eye.rounded);
  // A press keeps the focus in the input, where the typing goes on.
  input.focus();
  expect(fireEvent.mouseDown(button)).toBe(false);
  fireEvent.click(button);
  expect(input.type).toBe("text");
  expect(button.getAttribute("aria-pressed")).toBe("true");
  // Its name stays: pressed says the password shows.
  expect(button.getAttribute("aria-label")).toBe("Mostrar a Palavra-Passe");
  expect(drawn()).toContain(ICON_PATHS["eye-off"].rounded);
  expect(input.name).toBe("password");
  fireEvent.click(button);
  expect(input.type).toBe("password");
  expect(button.getAttribute("aria-pressed")).toBe("false");
});

test("the password's button is named in English by default, takes the field's look, then its own; a suffix stays before it", () => {
  render(
    <TextField
      label="Password"
      type="password"
      color="green"
      size={48}
      suffix="!"
      disabled
      passwordButton={{ variant: "transparent" }}
    />,
  );
  const button = screen.getByRole("button", { name: "Show Password" });
  expect(button.getAttribute("data-color")).toBe("green");
  expect(button.getAttribute("data-size")).toBe("48");
  expect(button.getAttribute("data-variant")).toBe("transparent");
  expect((button as HTMLButtonElement).disabled).toBe(true);
  expect(button.closest('[data-section="suffix"]')!.textContent).toBe("!");
  cleanup();
  render(<TextField label="Password" type="password" error="Too short." />);
  expect(screen.getByRole("button", { name: "Show Password" }).getAttribute("data-color")).toBe("error");
  cleanup();
  // On a filled field (with an error too), the text on its fill, so it shows on it.
  render(<TextField label="Password" type="password" variant="filled" color="green" error="Too short." />);
  expect(screen.getByRole("button", { name: "Show Password" }).getAttribute("data-color")).toBe("inherit");
  cleanup();
  render(<TextField label="Name" type="text" />);
  expect(screen.queryByRole("button")).toBeNull();
});

test("its rules show under it once something was typed and it was left, live from then on", () => {
  checksRules(
    (value, rules, color) => <TextField label="Name" value={value} rules={rules} onChange={() => {}} color={color} />,
    {
      values: ["", "A", "Ana"],
      right: (value) => value.length > 1,
    },
  );
  // Uncontrolled: what is typed is what the rules check.
  const change = vi.fn();
  render(
    <TextField
      label="Name"
      defaultValue="A"
      onChange={change}
      rules={[{ test: (value) => value.length > 1, message: "Too short." }]}
    />,
  );
  const input = screen.getByRole("textbox", { name: "Name" });
  fireEvent.change(input, { target: { value: "B" } });
  expect(change).toHaveBeenCalled();
  fireEvent.blur(input);
  expect(screen.getByText("Too short.").tagName).toBe("LI");
  expect(box(input).getAttribute("data-color")).toBe("error");
  fireEvent.change(input, { target: { value: "Bo" } });
  expect(screen.queryByText("Too short.")).toBeNull();
  cleanup();
  render(<TextField label="Notes" multiline rules={[{ test: (value) => value.length > 1, message: "Too short." }]} />);
  fireEvent.change(screen.getByRole("textbox", { name: "Notes" }), { target: { value: "x" } });
  fireEvent.blur(screen.getByRole("textbox", { name: "Notes" }));
  expect(screen.getByText("Too short.")).toBeTruthy();
});

test("the browser's checks of its control in its own words (`validityMessages`)", async () => {
  await speaksValidityMessages((validityMessages) => (
    <TextField label="Name" required validityMessages={validityMessages} />
  ));
});
