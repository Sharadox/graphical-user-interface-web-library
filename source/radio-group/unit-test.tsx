import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Checkbox } from "@sharadox/graphical-user-interface-web-library/checkbox";
import { RadioGroup } from "@sharadox/graphical-user-interface-web-library/radio-group";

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
  expect(mark(email!).getAttribute("data-variant")).toBe("filled");
  // The same mark as a checkbox's: its check, in the corner style.
  expect(mark(email!).hasAttribute("data-style-corner")).toBe(false);
  expect(mark(email!).querySelector("svg")).not.toBeNull();
  fireEvent.click(phone!);
  expect(change).toHaveBeenLastCalledWith("phone");
  expect(mark(phone!).getAttribute("data-variant")).toBe("filled");
  expect(mark(email!).getAttribute("data-variant")).toBe("outlined");
});

test("controlled, disabled, an error, and any look, which each checkbox can change for itself", () => {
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
      state="hover"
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
