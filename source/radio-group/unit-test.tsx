import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Checkbox } from "@sharadox/graphical-user-interface-web-library/checkbox";
import { RadioGroup } from "@sharadox/graphical-user-interface-web-library/radio-group";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);
const mark = (input: HTMLElement) => input.parentElement!.querySelector("[data-square]")!;

test("checkboxes in a radio group become native radios sharing one name: one choice, looking just like checkboxes", () => {
  const change = vi.fn();
  render(
    <RadioGroup label="Contact" name="contact" defaultValue="email" onChange={change}>
      <Checkbox value="email" label="Email" />
      <Checkbox value="phone" label="Phone" />
    </RadioGroup>,
  );
  const group = screen.getByRole("radiogroup", { name: "Contact" });
  const [email, phone] = screen.getAllByRole("radio") as HTMLInputElement[];
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(group.contains(email!)).toBe(true);
  expect(email!.name).toBe("contact");
  expect(phone!.name).toBe("contact");
  expect(email!.value).toBe("email");
  expect(email!.checked).toBe(true);
  // Checked or not, a radio keeps its variant: only its check shows.
  expect(mark(email!).getAttribute("data-variant")).toBe("outlined");
  // The same mark as a checkbox's: its check, in the corner style.
  expect(mark(email!).hasAttribute("data-style-corner")).toBe(false);
  expect(mark(email!).querySelector("svg")).not.toBeNull();
  fireEvent.click(phone!);
  expect(change).toHaveBeenLastCalledWith("phone");
  expect(phone!.checked).toBe(true);
  expect(mark(phone!).getAttribute("data-variant")).toBe("outlined");
  expect(mark(email!).getAttribute("data-variant")).toBe("outlined");
});

test("its radios follow the pointer like checkboxes and the chosen one is active, whatever the group's own state", () => {
  const states = (group: Partial<Parameters<typeof RadioGroup>[0]>) => {
    render(
      <RadioGroup label="Contact" defaultValue="email" {...group}>
        <Checkbox value="email" label="Email" />
        <Checkbox value="phone" label="Phone" />
      </RadioGroup>,
    );
    const shown = (screen.getAllByRole("radio") as HTMLInputElement[]).map((radio) =>
      mark(radio).getAttribute("data-state"),
    );
    cleanup();
    return shown;
  };
  expect(states({})).toEqual(["active", "index"]);
  expect(states({ checkbox: { state: "index" } })).toEqual(["active", "index"]);
  // The group's own state is its box's: it never reaches the radios.
  expect(states({ state: "enabled" })).toEqual(["active", "index"]);
});

test("controlled, disabled, an error, its color and its checkboxes' looks, which each checkbox can change for itself", () => {
  const change = vi.fn();
  render(
    <RadioGroup
      label="Plan"
      value="phone"
      onChange={change}
      disabled
      error="Choose one."
      color="blue"
      size="medium"
      checkbox={{ state: "hover" }}
    >
      <Checkbox value="email" label="Email" />
      <Checkbox value="phone" label="Phone" color="red" />
    </RadioGroup>,
  );
  const [email, phone] = screen.getAllByRole("radio") as HTMLInputElement[];
  expect(phone!.checked).toBe(true);
  expect(email!.disabled).toBe(true);
  email!.disabled = false;
  fireEvent.click(email!);
  expect(change).toHaveBeenLastCalledWith("email");
  expect(phone!.checked).toBe(true);
  expect(mark(email!).getAttribute("data-state")).toBe("hover");
  expect(mark(email!).getAttribute("data-color")).toBe("blue");
  expect(mark(phone!).getAttribute("data-color")).toBe("red");
  expect(screen.getByText("Choose one.").getAttribute("data-color")).toBe("error");
  expect(screen.getByRole("radiogroup").getAttribute("aria-invalid")).toBe("true");
});

test("it builds on Box: every base property reaches the group's box and wins over its defaults", () => {
  buildsOnBox(
    (base) => (
      <RadioGroup label="Plan" {...(base as object)}>
        <Checkbox value="a" label="A" />
      </RadioGroup>
    ),
    (container) => container.querySelector('[role="radiogroup"]')!,
  );
});

test("its label, error and checkboxes are parts, each with every base property", () => {
  buildsOnBox(
    (base) => (
      <RadioGroup label="Plan" labelBox={base}>
        <Checkbox value="a" label="A" />
      </RadioGroup>
    ),
    (container) => container.querySelector('[id$="-label"]')!,
  );
  buildsOnBox(
    (base) => (
      <RadioGroup label="Plan" error="Choose one." errorBox={base}>
        <Checkbox value="a" label="A" />
      </RadioGroup>
    ),
    (container) => container.querySelector('[id$="-error"]')!,
  );
  buildsOnBox(
    (base) => (
      <RadioGroup label="Plan" checkbox={base as object}>
        <Checkbox value="a" label="A" />
      </RadioGroup>
    ),
    (container) => container.querySelector("[data-square]")!,
    // Aria attributes go to each native radio: the mark is hidden from screen readers.
    { without: ["aria-describedby"] },
  );
});

test("an error describes the group, beside what the caller says describes it", () => {
  render(
    <RadioGroup label="Plan" error="Choose one." aria-describedby="note">
      <Checkbox value="a" label="A" />
    </RadioGroup>,
  );
  const [note, error] = screen.getByRole("radiogroup").getAttribute("aria-describedby")!.split(" ");
  expect(note).toBe("note");
  expect(document.getElementById(error!)!.textContent).toBe("Choose one.");
});

test("a property passed as undefined keeps its default", () => {
  render(
    <RadioGroup label="Contact me by" name="contact" gap={undefined}>
      <Checkbox value="email" label="Email" />
    </RadioGroup>,
  );
  expect(screen.getByRole("radiogroup").getAttribute("data-gap")).toBe("8");
});

test("the group follows the pointer by default, without the hand cursor; its label and error too", () => {
  followsThePointer(
    (base) => (
      <RadioGroup label="Plan" {...(base as object)}>
        <Checkbox value="a" label="A" />
      </RadioGroup>
    ),
    (container) => container.querySelector('[role="radiogroup"]')!,
  );
  followsThePointer(
    (labelBox) => (
      <RadioGroup label="Plan" labelBox={labelBox}>
        <Checkbox value="a" label="A" />
      </RadioGroup>
    ),
    (container) => container.querySelector('[id$="-label"]')!,
  );
  followsThePointer(
    (errorBox) => (
      <RadioGroup label="Plan" error="Choose one." errorBox={errorBox}>
        <Checkbox value="a" label="A" />
      </RadioGroup>
    ),
    (container) => container.querySelector('[id$="-error"]')!,
  );
});

test("its label and error are the size's text size", () => {
  expect(fontSizes(compiledStyle("radio-group"), ".label")).toEqual(["var(--current-font-size)"]);
  expect(fontSizes(compiledStyle("radio-group"), ".error")).toEqual(["var(--current-font-size)"]);
});

test("pressing the chosen radio unchecks it: nothing is chosen, and onChange is told null", () => {
  const change = vi.fn();
  render(
    <RadioGroup label="Contact" defaultValue="email" onChange={change}>
      <Checkbox value="email" label="Email" />
      <Checkbox value="phone" label="Phone" />
    </RadioGroup>,
  );
  const [email, phone] = screen.getAllByRole("radio") as HTMLInputElement[];
  fireEvent.click(email!);
  expect(change).toHaveBeenLastCalledWith(null);
  expect(email!.checked).toBe(false);
  expect(phone!.checked).toBe(false);
  expect(mark(email!).getAttribute("data-variant")).toBe("outlined");
  // Clicking its words does the same.
  fireEvent.click(phone!);
  expect(phone!.checked).toBe(true);
  fireEvent.click(screen.getByText("Phone"));
  expect(change).toHaveBeenLastCalledWith(null);
  expect(phone!.checked).toBe(false);
});

test("controlled: null chooses nothing, and pressing the chosen radio asks for null", () => {
  const change = vi.fn();
  const { rerender } = render(
    <RadioGroup label="Contact" value="email" onChange={change}>
      <Checkbox value="email" label="Email" />
      <Checkbox value="phone" label="Phone" />
    </RadioGroup>,
  );
  const [email, phone] = screen.getAllByRole("radio") as HTMLInputElement[];
  fireEvent.click(email!);
  expect(change).toHaveBeenLastCalledWith(null);
  // Until the owner says so, it stays chosen.
  expect(email!.checked).toBe(true);
  rerender(
    <RadioGroup label="Contact" value={null} onChange={change}>
      <Checkbox value="email" label="Email" />
      <Checkbox value="phone" label="Phone" />
    </RadioGroup>,
  );
  expect(email!.checked).toBe(false);
  expect(phone!.checked).toBe(false);
});

test("Space on the chosen radio unchecks it too (a browser presses nothing there); other keys and radios are left alone", () => {
  const change = vi.fn();
  render(
    <RadioGroup label="Contact" defaultValue="email" onChange={change}>
      <Checkbox value="email" label="Email" />
      <Checkbox value="phone" label="Phone" />
    </RadioGroup>,
  );
  const [email, phone] = screen.getAllByRole("radio") as HTMLInputElement[];
  fireEvent.keyDown(email!, { key: "Enter" });
  fireEvent.keyDown(phone!, { key: " " });
  expect(change).not.toHaveBeenCalled();
  const space = fireEvent.keyDown(email!, { key: " " });
  // Its default is prevented, so the browser doesn't check it again afterwards.
  expect(space).toBe(false);
  expect(change).toHaveBeenLastCalledWith(null);
  expect(email!.checked).toBe(false);
});

test("a filled group's label and choices take the text on its fill", () => {
  render(
    <RadioGroup label="Contact" variant="filled" color="red">
      <Checkbox value="email" label="Email" />
    </RadioGroup>,
  );
  expect(screen.getByText("Contact").getAttribute("data-color")).toBe("inherit");
  expect(mark(screen.getByRole("radio", { name: "Email" })).getAttribute("data-color")).toBe("inherit");
});
