import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Checkbox } from "@sharadox/graphical-user-interface-web-library/checkbox";
import { RadioGroup } from "@sharadox/graphical-user-interface-web-library/radio-group";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

afterEach(cleanup);
const mark = (input: HTMLElement) => input.parentElement!.querySelector("[data-square]")!;

test("a native checkbox named by its label, drawn outlined, checked or not: only its check shows", () => {
  const change = vi.fn();
  render(<Checkbox label="Remember me" name="remember" onChange={change} />);
  const input = screen.getByRole("checkbox", { name: "Remember me" }) as HTMLInputElement;
  expect(input.getAttribute("name")).toBe("remember");
  expect(mark(input).getAttribute("data-variant")).toBe("outlined");
  expect(mark(input).getAttribute("data-color")).toBe("index");
  expect(mark(input).getAttribute("data-size")).toBe("medium");
  // A drawn control: it follows the pointer, in the interface's corner and line.
  expect(mark(input).getAttribute("data-state")).toBe("index");
  expect(mark(input).hasAttribute("data-style-corner")).toBe(false);
  expect(mark(input).hasAttribute("data-style-line")).toBe(false);
  fireEvent.click(input);
  expect(input.checked).toBe(true);
  expect(change).toHaveBeenLastCalledWith(true);
  expect(mark(input).getAttribute("data-variant")).toBe("outlined");
});

test("controlled: shows what it is given and asks to change", () => {
  const change = vi.fn();
  render(<Checkbox label="Terms" checked onChange={change} />);
  const input = screen.getByRole("checkbox", { name: "Terms" }) as HTMLInputElement;
  expect(input.checked).toBe(true);
  fireEvent.click(input);
  expect(change).toHaveBeenLastCalledWith(false);
  expect(mark(input).getAttribute("data-variant")).toBe("outlined");
});

test("starts checked when told, and disabled or any forced state shows on the mark", () => {
  render(<Checkbox label="A" defaultChecked disabled color="red" size="large" corner="circle" />);
  const input = screen.getByRole("checkbox", { name: "A" }) as HTMLInputElement;
  expect(input.checked).toBe(true);
  expect(input.disabled).toBe(true);
  expect(mark(input).getAttribute("data-state")).toBe("disabled");
  expect(mark(input).getAttribute("data-color")).toBe("red");
  expect(mark(input).getAttribute("data-style-corner")).toBe("circle");
  cleanup();
  render(<Checkbox label="B" state="hover" />);
  expect(mark(screen.getByRole("checkbox")).getAttribute("data-state")).toBe("hover");
});

test("takes every look: its variant, checked or not, its line, color style, glass and glow", () => {
  render(<Checkbox label="A" variant="transparent" line="dashed" colorStyle="black" glass={false} glow />);
  const input = screen.getByRole("checkbox", { name: "A" }) as HTMLInputElement;
  const box = mark(input);
  expect(box.getAttribute("data-variant")).toBe("transparent");
  expect(box.getAttribute("data-style-line")).toBe("dashed");
  expect(box.getAttribute("data-style-color")).toBe("black");
  expect(box.getAttribute("data-glass")).toBe("false");
  expect(box.nextElementSibling!.hasAttribute("data-glow")).toBe(true);
  fireEvent.click(input);
  expect(box.getAttribute("data-variant")).toBe("transparent");
});

test("it builds on Box: every base property reaches its mark and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Checkbox label="A" {...(base as object)} />,
    (container) => container.querySelector("[data-square]")!,
    // Aria attributes go to the native input: the mark is hidden from screen readers.
    { without: ["aria-describedby"] },
  );
});

test("aria attributes go to the native input, never the hidden mark, alone and in a radio group", () => {
  render(<Checkbox label="Terms" aria-describedby="note" aria-required="true" />);
  const input = screen.getByRole("checkbox", { name: "Terms" });
  expect(input.getAttribute("aria-describedby")).toBe("note");
  expect(input.getAttribute("aria-required")).toBe("true");
  expect(mark(input).hasAttribute("aria-describedby")).toBe(false);
  expect(mark(input).getAttribute("aria-hidden")).toBe("true");
  cleanup();
  render(
    <RadioGroup label="Plan">
      <Checkbox value="a" label="A" aria-describedby="note" />
    </RadioGroup>,
  );
  const radio = screen.getByRole("radio", { name: "A" });
  expect(radio.getAttribute("aria-describedby")).toBe("note");
  expect(mark(radio).hasAttribute("aria-describedby")).toBe(false);
});

test("its container and label are parts, each with every base property", () => {
  buildsOnBox(
    (base) => <Checkbox label="A" container={base} />,
    (container) => container.firstElementChild!,
    // It stays the <label> around the input: a click on the words checks it.
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => <Checkbox label="A" labelBox={base} />,
    (container) => container.querySelector("label")!.children[1]!,
  );
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<Checkbox label="Remember me" color={undefined} />);
  expect(container.querySelector('[aria-hidden="true"][data-color]')!.getAttribute("data-color")).toBe("index");
});
