import { join } from "node:path";
import { compile } from "sass";
// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Tip } from "@sharadox/graphical-user-interface-web-library/tip";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

/** A mouse's pointer, which hovers (a finger's doesn't). */
const MOUSE = { pointerType: "mouse" };
const TOUCH = { pointerType: "touch" };

test("on a phone one tap opens it, and another tap, a tap outside or Escape closes it", () => {
  vi.useFakeTimers();
  try {
    render(<Tip label="Help" text="A tip." />);
    const button = screen.getByRole("button", { name: "Help" });
    const around = button.parentElement!;
    const open = () => screen.getByRole("tooltip", { hidden: true }).hasAttribute("data-open");
    // A tap: the finger comes and goes (no hover), the browser's mouse events follow, the button is focused (by the
    // pointer), then clicked: it opens, and stays once the finger has gone.
    const tap = () => {
      fireEvent.pointerEnter(around, TOUCH);
      fireEvent.pointerDown(button, TOUCH);
      fireEvent.pointerLeave(around, TOUCH);
      fireEvent.mouseEnter(around);
      fireEvent.mouseDown(button);
      fireEvent.focus(button);
      fireEvent.click(button);
      act(() => void vi.advanceTimersByTime(1000));
    };
    tap();
    expect(open()).toBe(true);
    tap();
    expect(open()).toBe(false);
    tap();
    // A tap elsewhere on the page closes it; one on the tip itself (its bubble) doesn't.
    fireEvent.pointerDown(screen.getByRole("tooltip", { hidden: true }), TOUCH);
    expect(open()).toBe(true);
    fireEvent.pointerDown(document.body, TOUCH);
    expect(open()).toBe(false);
    tap();
    fireEvent.keyDown(document, { key: "a" });
    expect(open()).toBe(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(open()).toBe(false);
    // Closed, a press or a key elsewhere changes nothing.
    fireEvent.pointerDown(document.body, TOUCH);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(open()).toBe(false);
    // Reached by the keyboard, focus opens it.
    fireEvent.keyDown(document, { key: "Tab" });
    fireEvent.focus(button);
    expect(open()).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});

test("it builds on Box: every base property reaches its trigger and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Tip label="Help" text="A tip." {...base} />,
    (container) => container.querySelector('[aria-label="Help"]')!,
    // A button it stays (it is what shows the tip from the keyboard and on a tap), described by its own bubble.
    { without: ["as", "aria-describedby"] },
  );
});

test("its bubble builds on Box, taking the trigger's look first", () => {
  buildsOnBox(
    (bubble) => <Tip label="Help" text="A tip." bubble={bubble} />,
    (container) => container.querySelector('[role="tooltip"]')!,
    { floating: true },
  );
  render(<Tip label="Help" text="A tip." color="red" bubble={{ variant: "filled" }} />);
  const bubble = screen.getByRole("tooltip", { hidden: true });
  expect(bubble.getAttribute("data-color")).toBe("red");
  expect(bubble.getAttribute("data-variant")).toBe("filled");
});

test("shows its tip on hover, focus and tap, and hides it on Escape", () => {
  vi.useFakeTimers();
  render(<Tip label="What's this?" text="Like a username." />);
  const button = screen.getByRole("button", { name: "What's this?" });
  const tip = screen.getByRole("tooltip", { hidden: true });
  expect(button.getAttribute("aria-describedby")).toBe(tip.id);
  expect(tip.hasAttribute("data-open")).toBe(false);
  fireEvent.pointerEnter(button.parentElement!, MOUSE);
  expect(tip.hasAttribute("data-open")).toBe(true);
  fireEvent.pointerLeave(button.parentElement!, MOUSE);
  act(() => void vi.advanceTimersByTime(200));
  expect(tip.hasAttribute("data-open")).toBe(false);
  vi.useRealTimers();
  fireEvent.focus(button);
  expect(tip.hasAttribute("data-open")).toBe(true);
  fireEvent.keyDown(button, { key: "Escape" });
  expect(tip.hasAttribute("data-open")).toBe(false);
  fireEvent.keyDown(button, { key: "a" });
  fireEvent.click(button);
  expect(tip.hasAttribute("data-open")).toBe(true);
  fireEvent.blur(button);
  expect(tip.hasAttribute("data-open")).toBe(false);
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("takes every look, an icon, and places its tip anywhere along each axis (above, centered, by default)", () => {
  const { container, rerender } = render(<Tip label="Help" text="A tip." />);
  const tip = container.firstElementChild!;
  expect(looks(tip)).toEqual({ "data-horizontal": "center", "data-vertical": "start" });
  rerender(
    <Tip
      label="Help"
      text="A tip."
      variant="filled"
      state="hover"
      icon="bell"
      horizontal="end"
      vertical="end"
      color="red"
      colorStyle="black"
      corner="circle"
      line="dashed"
      size="large"
      glass={false}
      glow
    />,
  );
  expect(looks(tip)).toEqual({ "data-horizontal": "end", "data-vertical": "end" });
  const button = screen.getByRole("button", { name: "Help" });
  expect(looks(button)).toEqual(
    expect.objectContaining({
      "data-color": "red",
      "data-style-color": "black",
      "data-style-corner": "circle",
      "data-style-line": "dashed",
      "data-size": "large",
      "data-glass": "false",
    }),
  );
  expect(button.getAttribute("data-variant")).toBe("filled");
  expect(button.getAttribute("data-state")).toBe("hover");
  expect(button.nextElementSibling!.hasAttribute("data-glow")).toBe(true);
});

test("its tip sits on every side and corner of its button, in the top layer, start and end following the text", () => {
  const sheet = compile(join(process.cwd(), "source/tip/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.bubble \{[^}]*position: fixed;[^}]*position-area: var\(--tip-y\) var\(--tip-x\);/);
  expect(sheet).toMatch(/\.bubble \{[^}]*margin: var\(--scale-8\);/);
  const area = (attribute: string, axis: string, value: string) =>
    expect(sheet).toMatch(new RegExp(`\\[data-${attribute}\\][^{]*\\{[^}]*--tip-${axis}: ${value};`));
  area("vertical=start", "y", "y-start");
  area("vertical=top", "y", "y-start");
  // Centered along an axis, it spans the whole row or column of its area (only as wide or tall as its button
  // otherwise, which it overflows, so the browser would take a fallback far from it), centered on its button.
  area("vertical=center", "y", "span-all");
  area("vertical=end", "y", "y-end");
  area("vertical=bottom", "y", "y-end");
  area("horizontal=start", "x", "x-start");
  area("horizontal=center", "x", "span-all");
  area("horizontal=end", "x", "x-end");
  area("horizontal=left", "x", "left");
  area("horizontal=right", "x", "right");
  expect(sheet).not.toMatch(/inset-block-start: calc\(100%/);
  // Above and centered by default.
  expect(sheet).toMatch(/:where\(\.tip\) \{[^}]*--tip-x: span-all;[^}]*--tip-y: y-start;/);
  expect(sheet).not.toMatch(/--tip-[xy]: center;/);
});

test("its tip fades in and out the same way, in the top layer from the moment it opens until it has faded", () => {
  vi.useFakeTimers();
  const show = vi.fn();
  const hide = vi.fn();
  HTMLElement.prototype.showPopover = show;
  HTMLElement.prototype.hidePopover = hide;
  try {
    render(<Tip label="Help" text="A tip." />);
    const button = screen.getByRole("button", { name: "Help" });
    const tip = screen.getByRole("tooltip", { hidden: true });
    expect(tip.getAttribute("popover")).toBe("manual");
    expect(show).not.toHaveBeenCalled();
    fireEvent.focus(button);
    expect(tip.hasAttribute("data-open")).toBe(true);
    expect(show.mock.contexts).toEqual([tip]);
    const name = (button.parentElement as HTMLElement).style.getPropertyValue("anchor-name");
    expect(tip.style.getPropertyValue("position-anchor")).toBe(name);
    fireEvent.blur(button);
    expect(tip.hasAttribute("data-open")).toBe(false);
    expect(hide).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(400));
    expect(hide.mock.contexts).toEqual([tip]);
  } finally {
    vi.useRealTimers();
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
  }
  const sheet = compile(join(process.cwd(), "source/tip/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.bubble \{[^}]*opacity: 0;[^}]*visibility: hidden;[^}]*transition:/);
  expect(sheet).toMatch(/\.bubble\[data-open\] \{[^}]*opacity: 1;[^}]*visibility: visible/);
  // Coming into the top layer, it starts hidden, so it fades in.
  expect(sheet).toMatch(/@starting-style \{[^@]*\.bubble\[data-open\] \{[^}]*opacity: 0;/);
});

test("without anchor positioning, its tip is placed where it is told around its button", () => {
  const supports = vi.spyOn(Object.getPrototypeOf(CSS) as typeof CSS, "supports").mockReturnValue(false);
  const width = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
  const height = vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
  const box = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return (
      this.getAttribute("role") === "tooltip"
        ? { width: 200, height: 60 }
        : { top: 400, left: 400, width: 40, height: 40 }
    ) as DOMRect;
  });
  try {
    const { rerender } = render(<Tip label="Help" text="A tip." />);
    const button = screen.getByRole("button", { name: "Help" });
    const tip = screen.getByRole("tooltip", { hidden: true });
    fireEvent.focus(button);
    // Above, centered.
    expect([tip.style.top, tip.style.left]).toEqual(["340px", "320px"]);
    fireEvent.blur(button);
    rerender(<Tip label="Help" text="A tip." horizontal="end" vertical="center" />);
    fireEvent.focus(button);
    // After it, centered down it.
    expect([tip.style.top, tip.style.left]).toEqual(["390px", "440px"]);
  } finally {
    for (const mock of [supports, width, height, box]) mock.mockRestore();
  }
});

test("its trigger's own handlers join the caller's; a prevented click opens nothing", () => {
  const click = vi.fn();
  const focus = vi.fn();
  const blur = vi.fn();
  const key = vi.fn();
  const { container, unmount } = render(
    <Tip label="Help" text="A tip." onClick={click} onFocus={focus} onBlur={blur} onKeyDown={key} />,
  );
  const trigger = screen.getByRole("button", { name: "Help" });
  const bubble = () => container.querySelector('[role="tooltip"]')!;
  fireEvent.focus(trigger);
  expect(bubble().hasAttribute("data-open")).toBe(true);
  fireEvent.keyDown(trigger, { key: "Escape" });
  expect(bubble().hasAttribute("data-open")).toBe(false);
  fireEvent.click(trigger);
  expect(bubble().hasAttribute("data-open")).toBe(true);
  fireEvent.blur(trigger);
  expect(bubble().hasAttribute("data-open")).toBe(false);
  expect([click, focus, blur, key].map((handler) => handler.mock.calls.length)).toEqual([1, 1, 1, 1]);
  unmount();
  const second = render(
    <Tip label="Help" text="A tip." onClick={(event: { preventDefault: () => void }) => event.preventDefault()} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Help" }));
  expect(second.container.querySelector('[role="tooltip"]')!.hasAttribute("data-open")).toBe(false);
});

test("a property passed as undefined keeps its default", () => {
  render(<Tip label="Help" text="A tip." variant={undefined} />);
  expect(screen.getByRole("button", { name: "Help" }).getAttribute("data-variant")).toBe("outlined");
});

test("its button follows the pointer by default, with the hand cursor", () => {
  followsThePointer(
    (base) => <Tip label="Help" text="A tip." {...base} />,
    (container) => container.querySelector('[aria-label="Help"]')!,
    { pressable: true },
  );
});

test("its bubble is its button's variant and color, active on the background color's tint, unless the bubble sets its own", () => {
  const { rerender } = render(<Tip label="Help" text="A tip." />);
  const bubble = () => screen.getByRole("tooltip", { hidden: true });
  expect(bubble().getAttribute("data-variant")).toBe("outlined");
  expect(bubble().getAttribute("data-color")).toBe("index");
  expect(bubble().getAttribute("data-state")).toBe("active");
  expect(bubble().getAttribute("data-background")).toBeNull();
  expect(bubble().getAttribute("data-background-color")).toBe("background");
  expect(bubble().hasAttribute("data-pressable")).toBe(false);
  // Floating over the page: opaque transparency (its see-through alphas mirrored), on by default.
  expect(bubble().getAttribute("data-opaque-transparency")).toBe("");
  // Its button stays as it is.
  expect(screen.getByRole("button", { name: "Help" }).hasAttribute("data-opaque-transparency")).toBe(false);
  rerender(<Tip label="Help" text="A tip." variant="transparent" color="red" />);
  expect(bubble().getAttribute("data-variant")).toBe("transparent");
  expect(bubble().getAttribute("data-color")).toBe("red");
  expect(bubble().getAttribute("data-state")).toBe("active");
  rerender(
    <Tip
      label="Help"
      text="A tip."
      variant="filled"
      bubble={{ variant: "outlined", state: "hover", background: "none", backgroundColor: "red" }}
    />,
  );
  expect(bubble().getAttribute("data-variant")).toBe("outlined");
  expect(bubble().getAttribute("data-state")).toBe("hover");
  expect(bubble().getAttribute("data-background")).toBe("none");
  expect(bubble().getAttribute("data-background-color")).toBe("red");
  // A filled bubble is filled in its own color.
  rerender(<Tip label="Help" text="A tip." variant="filled" color="green" />);
  expect(bubble().getAttribute("data-background-color")).toBeNull();
  // Filled, it ignores a background color passed: its fill is its own color's, in its color style.
  rerender(
    <Tip label="Help" text="A tip." variant="filled" color="green" bubble={{ backgroundColor: "background" }} />,
  );
  expect(bubble().getAttribute("data-background-color")).toBeNull();
});

test("an inline button's bubble (or a transparent one's with no background) is outlined: it floats by the text, never in it", () => {
  const { rerender } = render(<Tip label="Help" text="A tip." variant="inline" />);
  const bubble = () => screen.getByRole("tooltip", { hidden: true });
  expect(screen.getByRole("button", { name: "Help" }).getAttribute("data-variant")).toBe("inline");
  expect(bubble().getAttribute("data-variant")).toBe("outlined");
  expect(bubble().getAttribute("data-state")).toBe("active");
  // A transparent button with no background has no box either: its bubble is outlined, on the background color's tint (not the button's none).
  rerender(<Tip label="Help" text="A tip." variant="transparent" background="none" />);
  expect(bubble().getAttribute("data-variant")).toBe("outlined");
  expect(bubble().getAttribute("data-background")).toBeNull();
  expect(bubble().getAttribute("data-background-color")).toBe("background");
  // A bubble's own variant still wins.
  rerender(<Tip label="Help" text="A tip." variant="inline" bubble={{ variant: "filled" }} />);
  expect(bubble().getAttribute("data-variant")).toBe("filled");
});

test("its bubble has no background of its own: an outlined active one wears every outlined active piece's tint", () => {
  const sheet = compile(join(process.cwd(), "source/tip/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).not.toMatch(/background(-color)?:/);
  expect(sheet).not.toMatch(/backdrop-filter/);
  render(<Tip label="Help" text="A tip." />);
  expect(screen.getByRole("tooltip", { hidden: true }).className).not.toMatch("frosted");
});

test("outlined and index by default, like every piece, and small (the owner's default): its button and its bubble", () => {
  render(<Tip text="More about it." label="What's this?" />);
  const button = screen.getByRole("button", { name: "What's this?" });
  expect(button.getAttribute("data-variant")).toBe("outlined");
  expect(button.getAttribute("data-color")).toBe("index");
  expect(button.getAttribute("data-size")).toBe("small");
  expect(document.querySelector("[role=tooltip]")!.getAttribute("data-size")).toBe("small");
});

test("the pointer can go from its button to its bubble: leaving waits a moment, coming back (to either) keeps it", () => {
  vi.useFakeTimers();
  try {
    const { unmount } = render(<Tip label="Help" text="A tip." />);
    const button = screen.getByRole("button", { name: "Help" });
    const tip = screen.getByRole("tooltip", { hidden: true });
    const around = button.parentElement!;
    fireEvent.pointerEnter(around, MOUSE);
    // Out of the button, across the gap…
    fireEvent.pointerLeave(around, MOUSE);
    act(() => void vi.advanceTimersByTime(150));
    expect(tip.hasAttribute("data-open")).toBe(true);
    // …onto the bubble (inside the tip's element): it stays, however long.
    fireEvent.pointerEnter(around, MOUSE);
    act(() => void vi.advanceTimersByTime(1000));
    expect(tip.hasAttribute("data-open")).toBe(true);
    // Leaving both hides it, after the moment.
    fireEvent.pointerLeave(around, MOUSE);
    act(() => void vi.advanceTimersByTime(199));
    expect(tip.hasAttribute("data-open")).toBe(true);
    act(() => void vi.advanceTimersByTime(1));
    expect(tip.hasAttribute("data-open")).toBe(false);
    // Escape and leaving the keyboard hide it at once, a waiting hide included.
    fireEvent.pointerEnter(around, MOUSE);
    fireEvent.pointerLeave(around, MOUSE);
    fireEvent.keyDown(button, { key: "Escape" });
    expect(tip.hasAttribute("data-open")).toBe(false);
    fireEvent.focus(button);
    fireEvent.pointerLeave(around, MOUSE);
    fireEvent.blur(button);
    expect(tip.hasAttribute("data-open")).toBe(false);
    // Gone from the page, it waits for nothing.
    fireEvent.pointerEnter(around, MOUSE);
    fireEvent.pointerLeave(around, MOUSE);
    unmount();
    act(() => void vi.advanceTimersByTime(1000));
  } finally {
    vi.useRealTimers();
  }
  const sheet = compile(join(process.cwd(), "source/tip/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  // Open, the bubble takes the pointer, and a bridge as wide as the space around it reaches back to the button.
  expect(sheet).toMatch(/\.bubble\[data-open\] \{[^}]*pointer-events: auto/);
  expect(sheet).toMatch(
    /\.bubble::before \{[^}]*content: "";[^}]*position: absolute;[^}]*inset: calc\(-1 \* var\(--scale-8\)\)/,
  );
});

test("while the tip is open its button is active, still taking a press (which closes it); closed, its state again", () => {
  const { rerender } = render(<Tip label="Help" text="A tip." />);
  const button = screen.getByRole("button", { name: "Help" });
  expect(button.getAttribute("data-state")).toBe("index");
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  expect(button.getAttribute("data-state")).toBe("active");
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(button.getAttribute("data-state")).toBe("index");
  rerender(<Tip label="Help" text="A tip." state="hover" />);
  expect(button.getAttribute("data-state")).toBe("hover");
  fireEvent.click(button);
  expect(button.getAttribute("data-state")).toBe("active");
});

test("opaque transparency off on its bubble when the bubble says false", () => {
  render(<Tip label="Help" text="A tip." bubble={{ opaqueTransparency: false }} />);
  expect(screen.getByRole("tooltip", { hidden: true }).hasAttribute("data-opaque-transparency")).toBe(false);
});
