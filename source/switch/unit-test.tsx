import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Switch } from "@sharadox/graphical-user-interface-web-library/switch";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(cleanup);
const track = (control: HTMLElement) => control.querySelector("[data-variant]")!;

test("a switch named by its label: outlined off and on: only its knob moves", () => {
  const change = vi.fn();
  render(<Switch label="Notifications" onChange={change} />);
  const control = screen.getByRole("switch", { name: "Notifications" });
  expect(control.tagName).toBe("BUTTON");
  expect(control.getAttribute("aria-checked")).toBe("false");
  expect(track(control).getAttribute("data-variant")).toBe("outlined");
  // The interface's corner and line, like every piece, until a default is chosen.
  expect(track(control).hasAttribute("data-style-corner")).toBe(false);
  expect(track(control).hasAttribute("data-style-line")).toBe(false);
  expect(track(control).getAttribute("data-color")).toBe("index");
  // Small by default, the owner's choice.
  expect(track(control).getAttribute("data-size")).toBe("small");
  // A drawn control: it follows the pointer, over its whole button (its label's words too).
  expect(track(control).getAttribute("data-state")).toBe("index");
  expect(track(control).hasAttribute("data-follow-pressable")).toBe(true);
  expect(control.hasAttribute("data-pressable")).toBe(true);
  // Its thumb is its indicator, like a checkbox's check: no variant, so it fits inside the track.
  const thumb = track(control).querySelector(":scope > [data-section] > *")!;
  expect(thumb.hasAttribute("data-variant")).toBe(false);
  fireEvent.click(control);
  expect(control.getAttribute("aria-checked")).toBe("true");
  expect(track(control).getAttribute("data-variant")).toBe("outlined");
  // On, it is active, like a checked mark; off again, it follows the pointer.
  expect(track(control).getAttribute("data-state")).toBe("active");
  expect(change).toHaveBeenLastCalledWith(true);
  fireEvent.click(control);
  expect(track(control).getAttribute("data-state")).toBe("index");
});

test("flips at once, busy until the change answers, and flips back when refused", async () => {
  let answer: (accepted: boolean) => void = () => {};
  const change = vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve)));
  render(<Switch label="Public" onChange={change} />);
  const control = screen.getByRole("switch", { name: "Public" });
  fireEvent.click(control);
  expect(control.getAttribute("aria-checked")).toBe("true");
  expect(control.getAttribute("aria-busy")).toBe("true");
  fireEvent.click(control); // ignored while busy
  expect(change).toHaveBeenCalledOnce();
  await act(async () => answer(false));
  expect(control.getAttribute("aria-checked")).toBe("false");
  expect(control.hasAttribute("aria-busy")).toBe(false);
  fireEvent.click(control);
  await act(async () => answer(true));
  expect(control.getAttribute("aria-checked")).toBe("true");
});

test("controlled, starting on, disabled, or any look and forced state", () => {
  const { rerender } = render(<Switch label="A" checked onChange={() => {}} />);
  const control = screen.getByRole("switch", { name: "A" });
  expect(control.getAttribute("aria-checked")).toBe("true");
  rerender(<Switch label="A" checked={false} onChange={() => {}} />);
  expect(control.getAttribute("aria-checked")).toBe("false");
  fireEvent.click(control); // the owner keeps it off
  expect(control.getAttribute("aria-checked")).toBe("false");
  cleanup();
  render(<Switch label="B" defaultChecked disabled color="green" size="large" />);
  const other = screen.getByRole("switch", { name: "B" }) as HTMLButtonElement;
  expect(other.getAttribute("aria-checked")).toBe("true");
  expect(other.disabled).toBe(true);
  expect(track(other).getAttribute("data-state")).toBe("disabled");
  expect(track(other).getAttribute("data-color")).toBe("green");
  cleanup();
  render(<Switch label="C" state="hover" />);
  expect(track(screen.getByRole("switch")).getAttribute("data-state")).toBe("hover");
  cleanup();
  // Left to the pointer (`index`) and on: active, like a checked mark; a set state stays even when on.
  render(<Switch label="D" defaultChecked state="index" />);
  expect(track(screen.getByRole("switch")).getAttribute("data-state")).toBe("active");
  cleanup();
  render(<Switch label="E" defaultChecked state="enabled" />);
  expect(track(screen.getByRole("switch")).getAttribute("data-state")).toBe("enabled");
});

test("controlled and answering later, it shows the new value until the owner passes it", async () => {
  const change = vi.fn(async () => true);
  const { rerender } = render(<Switch label="Sync" checked={false} onChange={change} />);
  const control = screen.getByRole("switch", { name: "Sync" });
  await act(async () => fireEvent.click(control));
  expect(change).toHaveBeenLastCalledWith(true);
  rerender(<Switch label="Sync" checked onChange={change} />);
  expect(control.getAttribute("aria-checked")).toBe("true");
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("takes every look: its variant, on or off, its line, color style, glass and glow", () => {
  render(
    <Switch
      label="Wi-Fi"
      variant="transparent"
      color="red"
      colorStyle="black"
      corner="circle"
      line="dashed"
      size="large"
      glass={false}
      glow
    />,
  );
  const control = screen.getByRole("switch");
  expect(looks(track(control))).toEqual(
    expect.objectContaining({
      "data-color": "red",
      "data-style-color": "black",
      "data-style-corner": "circle",
      "data-style-line": "dashed",
      "data-size": "large",
      "data-glass": "false",
    }),
  );
  expect(track(control).getAttribute("data-variant")).toBe("transparent");
  fireEvent.click(control);
  expect(track(control).getAttribute("data-variant")).toBe("transparent");
});

test("it builds on Box: every base property reaches its track and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Switch label="A" {...(base as object)} />,
    (container) => container.querySelector('[role="switch"]')!.firstElementChild!,
    // Aria attributes go to the switch's button, which a screen reader reads.
    { without: ["aria-describedby"] },
  );
});

test("aria attributes go to the switch's button, never the track; its own checked state stays", () => {
  render(
    <Switch label="Email me" aria-describedby="note" aria-checked="mixed" container={{ "aria-details": "more" }} />,
  );
  const button = screen.getByRole("switch", { name: "Email me" });
  expect(button.getAttribute("aria-describedby")).toBe("note");
  expect(button.getAttribute("aria-details")).toBe("more");
  expect(button.getAttribute("aria-checked")).toBe("false");
  expect(track(button).hasAttribute("aria-describedby")).toBe(false);
});

test("its container, thumb and label are parts, each with every base property", () => {
  buildsOnBox(
    (base) => <Switch label="A" container={base} />,
    (container) => container.querySelector('[role="switch"]')!,
    // It stays a <button>: pressed with the keyboard, it switches.
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => <Switch label="A" thumb={base} />,
    (container) => container.querySelector("[data-interactive] > [data-section] > *")!,
  );
  buildsOnBox(
    (base) => <Switch label="A" labelBox={base} />,
    (container) => container.querySelector('[role="switch"]')!.children[1]!,
  );
});

test("its parts take the track's color, and a click the container listens to still switches", () => {
  const click = vi.fn();
  render(<Switch label="A" color="red" container={{ onClick: click }} thumb={{ color: "blue" }} />);
  const control = screen.getByRole("switch");
  expect(control.getAttribute("data-color")).toBe("red");
  expect(screen.getByText("A").getAttribute("data-color")).toBe("red");
  expect(control.querySelector("[data-interactive] > [data-section] > *")!.getAttribute("data-color")).toBe("blue");
  fireEvent.click(control);
  expect(click).toHaveBeenCalledOnce();
  expect(control.getAttribute("aria-checked")).toBe("true");
});

test("a prevented click on its container flips nothing", () => {
  const change = vi.fn();
  render(
    <Switch
      label="A"
      onChange={change}
      container={{ onClick: (event: { preventDefault: () => void }) => event.preventDefault() }}
    />,
  );
  fireEvent.click(screen.getByRole("switch"));
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
});

test("a property passed as undefined keeps its default", () => {
  render(<Switch label="A" color={undefined} />);
  expect(track(screen.getByRole("switch")).getAttribute("data-color")).toBe("index");
});

test("the knob's spinner and the label are the size's text size", () => {
  expect(fontSizes(compiledStyle("switch"), ".knob")).toEqual(["var(--current-font-size)"]);
  expect(fontSizes(compiledStyle("switch"), ".label")).toEqual(["var(--current-font-size)"]);
});

test("the keyboard's focus ring circles the track, outside it, in the focus color", () => {
  expect(compiledStyle("switch")).toMatch(
    /:focus-visible > :where\(\.track\) \{\s*outline: var\(--focus-thickness\) solid var\(--focus-color\);\s*outline-offset: var\(--focus-offset\);/,
  );
});
