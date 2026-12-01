import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { Drawer } from "@sharadox/graphical-user-interface-web-library/drawer";
import type { DrawerProperties } from "@sharadox/graphical-user-interface-web-library/drawer/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

beforeAll(() => {
  // happy-dom's dialog: open and close as a browser's would.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

const draw = (properties: Partial<DrawerProperties> = {}) => (
  <Drawer open onClose={() => {}} title="Filters" closeLabel="Close" {...properties}>
    <p>Inside</p>
  </Drawer>
);

test("a modal side sheet named by its title, at the end by default, closed by its button, Escape or the backdrop", () => {
  const close = vi.fn();
  const { container, rerender } = render(draw({ onClose: close }));
  const dialog = container.querySelector("dialog")!;
  expect(dialog.open).toBe(true);
  expect(dialog.getAttribute("data-edge")).toBe("end");
  expect(dialog.getAttribute("data-extent")).toBe("medium");
  expect(screen.getByRole("heading", { name: "Filters" }).id).toBe(dialog.getAttribute("aria-labelledby"));
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  fireEvent.click(dialog);
  fireEvent.click(screen.getByText("Inside"));
  expect(close).toHaveBeenCalledTimes(3);
  // It leaves the way it came (sliding back to its edge), then closes.
  rerender(draw({ open: false, onClose: close }));
  expect(dialog.dataset.closing).toBe("");
  fireEvent.animationEnd(dialog);
  expect(dialog.open).toBe(false);
});

test("at any edge, logical or physical, and any extent", () => {
  for (const edge of ["start", "end", "left", "right", "top", "bottom"] as const)
    for (const extent of ["small", "medium", "large", "full"] as const) {
      const { container } = render(draw({ edge, extent }));
      const dialog = container.querySelector("dialog")!;
      expect([dialog.getAttribute("data-edge"), dialog.getAttribute("data-extent")]).toEqual([edge, extent]);
      cleanup();
    }
});

test("while open, the page behind holds still", () => {
  const root = document.documentElement;
  const { rerender, container } = render(draw({ open: false }));
  expect(root.hasAttribute("data-scroll-locked")).toBe(false);
  rerender(draw());
  expect(root.hasAttribute("data-scroll-locked")).toBe(true);
  rerender(draw({ open: false }));
  fireEvent.animationEnd(container.querySelector("dialog")!);
  expect(root.hasAttribute("data-scroll-locked")).toBe(false);
});

test("it builds on Box: every base property reaches its panel and wins over its defaults", () => {
  buildsOnBox(
    (base) => draw(base),
    (container) => container.querySelector("dialog > *")!,
    { floating: true },
  );
  render(draw());
  const panel = document.querySelector("dialog > *")!;
  expect(panel.getAttribute("data-variant")).toBe("outlined");
  expect(panel.getAttribute("data-color")).toBe("index");
  expect(panel.getAttribute("data-state")).toBe("active");
  expect(panel.getAttribute("data-background-color")).toBe("background");
});

test("its parts take the panel's look first: the header and the close button", () => {
  buildsOnBox(
    (header) => draw({ header }),
    (container) => container.querySelector("dialog > * > *")!,
  );
  render(draw({ color: "red", closeButton: { variant: "filled" } }));
  const button = screen.getByRole("button", { name: "Close" });
  expect(button.getAttribute("data-color")).toBe("red");
  expect(button.getAttribute("data-variant")).toBe("filled");
});

const sheet = () =>
  compile(join(process.cwd(), "source/drawer/index.module.scss"), { loadPaths: [join(process.cwd(), "source")] }).css;

test("its style: flush with its edge, as long as the screen, its extent across, at most the screen", () => {
  const css = sheet();
  expect(css).toMatch(/\.dialog\) \{[^}]*position: fixed;[^}]*margin: 0;/);
  expect(css).toMatch(/--drawer-extent: 400px/);
  for (const [extent, value] of [
    ["small", "320px"],
    ["large", "560px"],
    ["full", "100%"],
  ] as const)
    expect(css).toMatch(
      new RegExp(`\\[data-extent=${extent}\\][^{]*\\{\\s*--drawer-extent: ${value.replace("%", "\\%")}`),
    );
  // Start and end follow the text's direction (logical insets); left, right, top and bottom are fixed sides.
  expect(css).toMatch(/\[data-edge=start\][^{]*\{[^}]*inset-inline-end: auto;/);
  expect(css).toMatch(/\[data-edge=end\][^{]*\{[^}]*inset-inline-start: auto;/);
  expect(css).toMatch(/\[data-edge=left\][^{]*\{[^}]*right: auto;/);
  expect(css).toMatch(/\[data-edge=right\][^{]*\{[^}]*left: auto;/);
  expect(css).toMatch(/\[data-edge=top\][^{]*\{[^}]*bottom: auto;/);
  expect(css).toMatch(/\[data-edge=bottom\][^{]*\{[^}]*top: auto;/);
  expect(css).toMatch(/inline-size: min\(var\(--drawer-extent\), 100vw\)/);
  expect(css).toMatch(/block-size: min\(var\(--drawer-extent\), 100dvh\)/);
});

test("its backdrop is a dialog's; it slides in from its edge and back out, with no movement under reduced motion", () => {
  const css = sheet();
  // The modal's own (see the modal's tests).
  expect(css).toMatch(
    /\.dialog\)::backdrop \{[^}]*background: rgb\(var\(--background-background-color-rgb\) ?\/ ?var\(--backdrop-alpha\)\);/,
  );
  const moving = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
  expect(moving).toMatch(/\[open\] \{\s*animation: slide var\(--duration\) var\(--easing\)/);
  expect(moving).toMatch(
    /\[data-closing\] \{\s*animation: slide-out var\(--duration\) var\(--leaving-easing\) forwards/,
  );
  expect(moving).toMatch(/::backdrop \{\s*animation: fade-out var\(--duration\) var\(--leaving-easing\) forwards/);
  expect(css.slice(0, css.indexOf("@media"))).not.toMatch(/animation/);
  // Right to left, start and end slide from the other side.
  expect(css).toMatch(/:dir\(rtl\)/);
});

test("the corners against its edge are square: only its open side follows the corner style", () => {
  const css = sheet();
  expect(css).toMatch(
    /\[data-edge=end\] > \.panel[^{]*\{[^}]*border-start-end-radius: 0;[^}]*border-end-end-radius: 0;/,
  );
  expect(css).toMatch(
    /\[data-edge=top\] > \.panel[^{]*\{[^}]*border-top-left-radius: 0;[^}]*border-top-right-radius: 0;/,
  );
});

test("opaque transparency, on by default on its panel and its backdrop like every floating piece, turns off for both when passed false", () => {
  const { rerender } = render(draw());
  expect(document.querySelector("dialog")!.getAttribute("data-opaque-transparency")).toBe("");
  expect(document.querySelector("dialog > *")!.getAttribute("data-opaque-transparency")).toBe("");
  rerender(draw({ opaqueTransparency: false }));
  expect(document.querySelector("dialog")!.hasAttribute("data-opaque-transparency")).toBe(false);
  expect(document.querySelector("dialog > *")!.hasAttribute("data-opaque-transparency")).toBe(false);
  // The backdrop: a dialog's, only its alpha mirrored while opaque.
  expect(sheet()).toMatch(
    /:where\(\.dialog\)\[data-opaque-transparency\]::backdrop \{\s*--backdrop-alpha: calc\(100% - var\(--background-transparent-active-color-rgb-alpha\)\);\s*\}/,
  );
});

test("its dialog carries the class its style sheet styles, so its edge, extent and slide apply", () => {
  const { container } = render(draw());
  const dialog = container.querySelector("dialog")!;
  expect(dialog.className).not.toBe("");
  const sheet = compile(join(process.cwd(), "source/drawer/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  for (const name of dialog.className.split(" ")) expect(sheet).toContain(`.${name}`);
});

test("its content starts at the top (its block start) by default, flush against its edge, and changes by property", () => {
  const { container, rerender } = render(draw());
  const panel = () => container.querySelector("dialog > [data-index-inherits]")!;
  expect(panel().getAttribute("data-direction")).toBe("top-to-bottom");
  expect(panel().getAttribute("data-justify")).toBe("start");
  rerender(draw({ justify: "center" }));
  expect(panel().getAttribute("data-justify")).toBe("center");
  rerender(draw({ justify: "end" }));
  expect(panel().getAttribute("data-justify")).toBe("end");
});
