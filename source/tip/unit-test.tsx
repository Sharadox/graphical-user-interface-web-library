import { join } from "node:path";
import { compile } from "sass";
// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Tip } from "@sharadox/graphical-user-interface-web-library/tip";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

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
  );
  render(<Tip label="Help" text="A tip." color="red" bubble={{ variant: "filled" }} />);
  const bubble = screen.getByRole("tooltip", { hidden: true });
  expect(bubble.getAttribute("data-color")).toBe("red");
  expect(bubble.getAttribute("data-variant")).toBe("filled");
});

test("shows its tip on hover, focus and tap, and hides it on Escape", () => {
  render(<Tip label="What's this?" text="Like a username." />);
  const button = screen.getByRole("button", { name: "What's this?" });
  const tip = screen.getByRole("tooltip", { hidden: true });
  expect(button.getAttribute("aria-describedby")).toBe(tip.id);
  expect(tip.hasAttribute("data-open")).toBe(false);
  fireEvent.mouseEnter(button.parentElement!);
  expect(tip.hasAttribute("data-open")).toBe(true);
  fireEvent.mouseLeave(button.parentElement!);
  expect(tip.hasAttribute("data-open")).toBe(false);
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

test("its tip sits on every side and corner, left and right swapping in right-to-left text", () => {
  const sheet = compile(join(process.cwd(), "source/tip/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /\[data-vertical=end\][^{]*\.bubble[^{]*\{[^}]*inset-block-start: calc\(100% \+ var\(--scale-8\)\)/,
  );
  expect(sheet).toMatch(/\[data-horizontal=end\][^{]*\.bubble[^{]*\{[^}]*inset-inline-start: 100%/);
  expect(sheet).toMatch(/\[data-horizontal=left\][^{]*\.bubble[^{]*\{[^}]*right: 100%/);
});

test("its tip fades in and out the same way", () => {
  render(<Tip label="Help" text="A tip." />);
  const button = screen.getByRole("button", { name: "Help" });
  const tip = screen.getByRole("tooltip", { hidden: true });
  fireEvent.focus(button);
  expect(tip.hasAttribute("data-open")).toBe(true);
  fireEvent.blur(button);
  expect(tip.hasAttribute("data-open")).toBe(false);
  const sheet = compile(join(process.cwd(), "source/tip/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.bubble \{[^}]*opacity: 0;[^}]*visibility: hidden;[^}]*transition:/);
  expect(sheet).toMatch(/\.bubble\[data-open\] \{[^}]*opacity: 1;[^}]*visibility: visible/);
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

test("its bubble is its button's variant in the pressed look, unless the bubble sets its own", () => {
  const { rerender } = render(<Tip label="Help" text="A tip." />);
  const bubble = () => screen.getByRole("tooltip", { hidden: true });
  expect(bubble().getAttribute("data-variant")).toBe("outlined");
  expect(bubble().getAttribute("data-color")).toBe("index");
  expect(bubble().getAttribute("data-state")).toBe("active");
  expect(bubble().hasAttribute("data-pressable")).toBe(false);
  rerender(<Tip label="Help" text="A tip." variant="transparent" />);
  expect(bubble().getAttribute("data-variant")).toBe("transparent");
  expect(bubble().getAttribute("data-state")).toBe("active");
  rerender(<Tip label="Help" text="A tip." variant="filled" bubble={{ variant: "outlined", state: "enabled" }} />);
  expect(bubble().getAttribute("data-variant")).toBe("outlined");
  expect(bubble().getAttribute("data-state")).toBe("enabled");
});

test("outlined, index and medium by default, like every piece: its button and its bubble", () => {
  render(<Tip text="More about it." label="What's this?" />);
  const button = screen.getByRole("button", { name: "What's this?" });
  expect(button.getAttribute("data-variant")).toBe("outlined");
  expect(button.getAttribute("data-color")).toBe("index");
  expect(button.getAttribute("data-size")).toBe("medium");
  expect(document.querySelector("[role=tooltip]")!.getAttribute("data-size")).toBe("medium");
});
