import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { NumberField } from "@sharadox/graphical-user-interface-web-library/number-field";
import type { NumberFieldProperties } from "@sharadox/graphical-user-interface-web-library/number-field/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { checksRules } from "@sharadox/graphical-user-interface-web-library/test-fixture/checks-rules";
import { speaksValidityMessages } from "@sharadox/graphical-user-interface-web-library/test-fixture/speaks-validity-messages";

afterEach(cleanup);

test("a number input between a minus and a plus button, each its own section", () => {
  const change = vi.fn();
  render(
    <NumberField
      label="Guests"
      name="guests"
      defaultValue={2}
      min={1}
      max={4}
      onChange={change}
      decreaseLabel="Fewer"
      increaseLabel="More"
    />,
  );
  const input = screen.getByRole("spinbutton", { name: "Guests" }) as HTMLInputElement;
  expect(input.value).toBe("2");
  const field = input.closest("[data-field]")!;
  expect([...field.children].map((section) => section.getAttribute("data-section"))).toEqual([
    "prefix",
    "content",
    "suffix",
  ]);
  fireEvent.click(screen.getByRole("button", { name: "More" }));
  fireEvent.click(screen.getByRole("button", { name: "More" }));
  expect(input.value).toBe("4");
  expect(change).toHaveBeenLastCalledWith(4);
  expect((screen.getByRole("button", { name: "More" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Fewer" }));
  expect(input.value).toBe("3");
});

test("by default the field box is outlined and its buttons transparent with no background and square, all index, 32 and in the index state, in the interface's line", () => {
  render(<NumberField label="Guests" decreaseLabel="Fewer" increaseLabel="More" />);
  const field = screen.getByRole("spinbutton", { name: "Guests" }).closest("[data-field]")!;
  for (const box of [
    field,
    screen.getByRole("button", { name: "Fewer" }),
    screen.getByRole("button", { name: "More" }),
  ]) {
    expect(box.getAttribute("data-variant")).toBe(box === field ? "outlined" : "transparent");
    expect(box.getAttribute("data-background")).toBe(box === field ? null : "none");
    expect(box.getAttribute("data-color")).toBe("index");
    expect(box.getAttribute("data-size")).toBe("32");
    expect(box.getAttribute("data-state")).toBe("index");
    expect(box.getAttribute("data-style-corner")).toBe(box === field ? null : "square");
    expect(box.hasAttribute("data-style-line")).toBe(false);
  }
});

test("typing sets the value, kept within the limits on leaving; steps and empties", () => {
  const change = vi.fn();
  render(
    <NumberField
      label="Price"
      step={0.5}
      min={0}
      max={10}
      onChange={change}
      decreaseLabel="Less"
      increaseLabel="More"
    />,
  );
  const input = screen.getByRole("spinbutton", { name: "Price" }) as HTMLInputElement;
  expect(input.value).toBe("");
  fireEvent.click(screen.getByRole("button", { name: "More" }));
  expect(input.value).toBe("0.5");
  fireEvent.change(input, { target: { value: "12" } });
  expect(change).toHaveBeenLastCalledWith(12);
  fireEvent.blur(input);
  expect(input.value).toBe("10");
  expect(change).toHaveBeenLastCalledWith(10);
  fireEvent.change(input, { target: { value: "" } });
  expect(change).toHaveBeenLastCalledWith(undefined);
  fireEvent.blur(input);
  expect(input.value).toBe("");
  fireEvent.click(screen.getByRole("button", { name: "Less" }));
  expect(input.value).toBe("0");
  expect((screen.getByRole("button", { name: "Less" }) as HTMLButtonElement).disabled).toBe(true);
});

test("controlled, unlimited, disabled and any look", () => {
  const change = vi.fn();
  const { rerender } = render(
    <NumberField label="Count" value={5} onChange={change} decreaseLabel="Less" increaseLabel="More" />,
  );
  const input = screen.getByRole("spinbutton", { name: "Count" }) as HTMLInputElement;
  fireEvent.click(screen.getByRole("button", { name: "Less" }));
  expect(change).toHaveBeenLastCalledWith(4);
  expect(input.value).toBe("5");
  fireEvent.blur(input);
  rerender(
    <NumberField
      label="Count"
      value={-3}
      onChange={change}
      disabled
      color="green"
      size={48}
      decreaseLabel="Less"
      increaseLabel="More"
    />,
  );
  expect(input.value).toBe("-3");
  expect(input.disabled).toBe(true);
  expect((screen.getByRole("button", { name: "More" }) as HTMLButtonElement).disabled).toBe(true);
  expect(input.closest("[data-field]")!.getAttribute("data-color")).toBe("green");
});

test("without limits the buttons never stop; an error colors it; leaving inside the limits changes nothing", () => {
  const change = vi.fn();
  render(
    <NumberField
      label="Score"
      defaultValue={0}
      onChange={change}
      error="Too low."
      variant="filled"
      decreaseLabel="Less"
      increaseLabel="More"
    />,
  );
  const input = screen.getByRole("spinbutton", { name: "Score" }) as HTMLInputElement;
  expect(input.closest("[data-field]")!.getAttribute("data-color")).toBe("error");
  // A filled field's buttons keep no background unless given their own, in the text on its fill (so they show on it).
  expect(screen.getByRole("button", { name: "Less" }).getAttribute("data-variant")).toBe("transparent");
  expect(screen.getByRole("button", { name: "Less" }).getAttribute("data-background")).toBe("none");
  expect(screen.getByRole("button", { name: "Less" }).getAttribute("data-color")).toBe("inherit");
  fireEvent.click(screen.getByRole("button", { name: "Less" }));
  expect(input.value).toBe("-1");
  expect((screen.getByRole("button", { name: "Less" }) as HTMLButtonElement).disabled).toBe(false);
  change.mockClear();
  fireEvent.blur(input);
  expect(change).not.toHaveBeenCalled();
});

test("the field's buttons take its color when one is given", () => {
  render(<NumberField label="N" color="blue" decreaseLabel="Less" increaseLabel="More" />);
  expect(screen.getByRole("button", { name: "More" }).getAttribute("data-color")).toBe("blue");
  cleanup();
  // On a filled field, the text on its fill, unless the button has a color of its own.
  render(
    <NumberField
      label="N"
      variant="filled"
      color="blue"
      decreaseLabel="Less"
      increaseLabel="More"
      increaseButton={{ color: "red" }}
    />,
  );
  expect(screen.getByRole("button", { name: "Less" }).getAttribute("data-color")).toBe("inherit");
  expect(screen.getByRole("button", { name: "More" }).getAttribute("data-color")).toBe("red");
});

test("works with no one listening, and typing in a controlled field asks the owner", () => {
  const change = vi.fn();
  const { rerender } = render(<NumberField label="Free" decreaseLabel="Less" increaseLabel="More" />);
  fireEvent.click(screen.getByRole("button", { name: "More" }));
  const input = screen.getByRole("spinbutton", { name: "Free" }) as HTMLInputElement;
  fireEvent.change(input, { target: { value: "7" } });
  expect(input.value).toBe("7");
  rerender(<NumberField label="Free" value={3} onChange={change} decreaseLabel="Less" increaseLabel="More" />);
  fireEvent.change(input, { target: { value: "8" } });
  expect(change).toHaveBeenLastCalledWith(8);
  expect(input.value).toBe("3");
});

test("its minus and plus fill their sections to the field's edge (the box does it), so the field is exactly its size", () => {
  const sheet = compile(join(process.cwd(), "source/number-field/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  // No size or padding of their own to beat the box's filling: a button's own size is its own box's, not its section's.
  expect(sheet).not.toMatch(/\.button \{[^}]*(min-block-size|min-inline-size|padding)/);
  expect(sheet).not.toMatch(/\.input \{[^}]*padding/);
});

test("a click on the field's edge beside plus presses plus, beside minus presses minus", () => {
  const change = vi.fn();
  render(<NumberField label="Guests" defaultValue={2} onChange={change} decreaseLabel="Fewer" increaseLabel="More" />);
  const field = screen.getByRole("spinbutton").closest("[data-field]") as HTMLElement;
  const [prefix, content, suffix] = [...field.children].filter((child) => child.hasAttribute("data-section"));
  const place = (element: Element, left: number, right: number) => {
    element.getBoundingClientRect = () => ({ left, right, top: 1, bottom: 31 }) as DOMRect;
  };
  place(prefix!, 1, 32);
  place(content!, 32, 100);
  place(suffix!, 100, 131);
  fireEvent.click(field, { clientX: 131.5, clientY: 16 });
  expect(change).toHaveBeenLastCalledWith(3);
  fireEvent.click(field, { clientX: 0.5, clientY: 16 });
  expect(change).toHaveBeenLastCalledWith(2);
});

test("its minus and plus take the corner style, as round as the field in circle", () => {
  expect(
    compile(join(process.cwd(), "source/number-field/index.module.scss"), {
      loadPaths: [join(process.cwd(), "source")],
    }).css,
  ).not.toMatch(/border-radius: 0/);
});

test("takes glass, glow and an icon", () => {
  render(<NumberField label="Amount" increaseLabel="More" decreaseLabel="Less" glass={false} glow icon="plus" />);
  const field = screen.getByRole("spinbutton").closest("[data-field]")!;
  expect(field.getAttribute("data-glass")).toBe("false");
  expect(field.nextElementSibling!.hasAttribute("data-glow")).toBe(true);
  expect(field.querySelector('[data-section="content"] > svg')).not.toBeNull();
});

const Guests = (properties: Partial<NumberFieldProperties>) => (
  <NumberField label="Guests" decreaseLabel="Fewer" increaseLabel="More" {...properties} />
);

test("it builds on Box: every base property reaches its field box and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Guests {...(base as object)} />,
    (container) => container.querySelector("[data-field]")!,
    // Its prefix and suffix sections are its minus and plus buttons; aria attributes go to the input.
    { without: ["prefix", "suffix", "aria-describedby"] },
  );
});

test("aria attributes go to the input, the description joined with its error's; the field box keeps none", () => {
  render(<Guests error="Too many." aria-describedby="note" aria-required="true" />);
  const input = screen.getByRole("spinbutton", { name: "Guests" });
  expect(input.getAttribute("aria-describedby")!.split(" ")).toEqual(["note", expect.stringMatching(/-error$/)]);
  expect(input.getAttribute("aria-required")).toBe("true");
  const field = input.closest("[data-field]")!;
  expect(field.hasAttribute("aria-describedby")).toBe(false);
  expect(field.hasAttribute("aria-required")).toBe(false);
});

test("its container, label, hint, error and both buttons are parts, each with every base property", () => {
  buildsOnBox(
    (base) => <Guests container={base} />,
    (container) => container.firstElementChild!,
  );
  buildsOnBox(
    (base) => <Guests labelBox={base} />,
    (container) => container.querySelector('[id$="-label"]')!,
    // It stays a <label>: clicking it focuses the input.
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => <Guests hint="Up to twelve." hintBox={base} />,
    (container) => container.querySelector('[id$="-hint"]')!,
  );
  buildsOnBox(
    (base) => <Guests error="Too many." errorBox={base} />,
    (container) => container.querySelector('[id$="-error"]')!,
    // Shown, the field has errors: the error color wins over any.
    { without: ["color"] },
  );
  for (const [part, name] of [
    ["decreaseButton", "Fewer"],
    ["increaseButton", "More"],
  ] as const)
    buildsOnBox(
      (base) => <Guests {...{ [part]: base }} />,
      (container) => container.querySelector(`[aria-label="${name}"]`)!,
      // A Button, which stays a <button> to be pressed with the keyboard.
      { without: ["as"] },
    );
});

test("a button's own settings never take it past the limits", () => {
  render(<Guests defaultValue={3} max={3} increaseButton={{ disabled: false, onClick: () => {} }} />);
  expect((screen.getByRole("button", { name: "More" }) as HTMLButtonElement).disabled).toBe(true);
});

test("its buttons' own clicks join the caller's; a prevented click changes nothing", () => {
  const more = vi.fn();
  const fewer = vi.fn();
  const change = vi.fn();
  const { unmount } = render(
    <Guests
      defaultValue={2}
      onChange={change}
      increaseButton={{ onClick: more }}
      decreaseButton={{ onClick: fewer }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "More" }));
  expect(more).toHaveBeenCalledOnce();
  expect(change).toHaveBeenLastCalledWith(3);
  fireEvent.click(screen.getByRole("button", { name: "Fewer" }));
  expect(fewer).toHaveBeenCalledOnce();
  expect(change).toHaveBeenLastCalledWith(2);
  unmount();
  change.mockClear();
  render(
    <Guests
      defaultValue={2}
      onChange={change}
      increaseButton={{ onClick: (event: { preventDefault: () => void }) => event.preventDefault() }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "More" }));
  expect(change).not.toHaveBeenCalled();
});

test("a property passed as undefined keeps its default: an error keeps its color", () => {
  const { container } = render(<Guests error="Wrong." color={undefined} />);
  expect(container.querySelector("[data-field]")!.getAttribute("data-color")).toBe("error");
});

test("its rules show under it once a number was typed and it was left, live from then on", () => {
  checksRules(
    (value, rules, color) => (
      <NumberField
        label="Guests"
        value={value}
        rules={rules}
        decreaseLabel="Fewer"
        increaseLabel="More"
        color={color}
      />
    ),
    { values: [undefined, 20, 4], right: (value) => value === undefined || value <= 12 },
  );
  render(
    <NumberField
      label="Guests"
      defaultValue={2}
      rules={[{ test: (value) => value !== undefined && value <= 3, message: "At most 3." }]}
      decreaseLabel="Fewer"
      increaseLabel="More"
    />,
  );
  const input = screen.getByRole("spinbutton", { name: "Guests" });
  fireEvent.change(input, { target: { value: "5" } });
  fireEvent.blur(input);
  expect(screen.getByText("At most 3.").tagName).toBe("LI");
  fireEvent.click(screen.getByRole("button", { name: "Fewer" }));
  expect(screen.getByText("At most 3.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Fewer" }));
  expect(screen.queryByText("At most 3.")).toBeNull();
  fireEvent.change(input, { target: { value: "" } });
  expect(screen.getByText("At most 3.")).toBeTruthy();
});

test("the browser's checks of its control in its own words (`validityMessages`)", async () => {
  await speaksValidityMessages((validityMessages) => (
    <NumberField
      label="Guests"
      decreaseLabel="Fewer"
      increaseLabel="More"
      min={5}
      defaultValue={2}
      validityMessages={validityMessages}
    />
  ));
});
