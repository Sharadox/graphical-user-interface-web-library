import { join } from "node:path";
import { compile } from "sass";
// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { Dialog } from "@sharadox/graphical-user-interface-web-library/dialog";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

beforeAll(() => {
  // happy-dom's dialog: open and close as a browser's would.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.removeAttribute("data-modal");
  };
  HTMLDialogElement.prototype.show = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
    this.setAttribute("data-modal", "no");
  };
});

test("opens as a modal named by its title, and closes by its button, Escape or the backdrop", () => {
  const close = vi.fn();
  const { rerender, container } = render(
    <Dialog open onClose={close} title="Check your email" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  const dialog = container.querySelector("dialog")!;
  expect(dialog.open).toBe(true);
  expect(screen.getByRole("heading", { name: "Check your email" }).id).toBe(dialog.getAttribute("aria-labelledby"));
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  fireEvent.click(dialog);
  fireEvent.click(screen.getByText("Inside"));
  expect(close).toHaveBeenCalledTimes(3);
  rerender(
    <Dialog open={false} onClose={close} title="Check your email" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  // It leaves the way it came, then closes.
  expect(dialog.open).toBe(true);
  expect(dialog.dataset.closing).toBe("");
  expect(screen.getByText("Inside")).toBeTruthy();
  fireEvent.animationEnd(dialog);
  expect(dialog.open).toBe(false);
  expect(dialog.dataset.closing).toBeUndefined();
  expect(screen.queryByText("Inside")).toBeNull();
  rerender(
    <Dialog open={false} onClose={close} title="Again" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  expect(dialog.open).toBe(false);
});

test("closes even when no animation runs (reduced motion), and reopens straight after", () => {
  vi.useFakeTimers();
  const close = vi.fn();
  const { rerender, container } = render(
    <Dialog open onClose={close} title="T" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  const dialog = container.querySelector("dialog")!;
  rerender(
    <Dialog open={false} onClose={close} title="T" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  rerender(
    <Dialog open onClose={close} title="T" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  expect(dialog.dataset.closing).toBeUndefined();
  rerender(
    <Dialog open={false} onClose={close} title="T" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  vi.advanceTimersByTime(400);
  expect(dialog.open).toBe(false);
  vi.useRealTimers();
});

test("closed from the start it stays closed; an animation inside it, or while open, doesn't close it", () => {
  const close = vi.fn();
  const { rerender, container } = render(
    <Dialog open={false} onClose={close} title="T" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  const dialog = container.querySelector("dialog")!;
  expect(dialog.open).toBe(false);
  rerender(
    <Dialog open onClose={close} title="T" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  fireEvent.animationEnd(dialog);
  expect(dialog.open).toBe(true);
  rerender(
    <Dialog open={false} onClose={close} title="T" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  fireEvent.animationEnd(screen.getByText("Inside"));
  expect(dialog.open).toBe(true);
  fireEvent.animationEnd(dialog);
  expect(dialog.open).toBe(false);
});

test("while it leaves it stays on top with its backdrop, both fading as they came in, and only then closes", () => {
  const close = vi.fn();
  const { rerender, container } = render(
    <Dialog open onClose={close} title="T" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  const dialog = container.querySelector("dialog")!;
  rerender(
    <Dialog open={false} onClose={close} title="T" closeLabel="Close">
      <p>Inside</p>
    </Dialog>,
  );
  // Still the modal it was (never shown again as a plain dialog under the page), until its animation ends.
  expect(dialog.open).toBe(true);
  expect(dialog.dataset.modal).toBeUndefined();
  expect(dialog.dataset.closing).toBe("");
  fireEvent.animationEnd(dialog);
  expect(dialog.open).toBe(false);
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("takes every look: its panel's variant, color, line and size, its corners and color style, glass and glow", () => {
  render(
    <Dialog
      open
      onClose={() => {}}
      title="Title"
      closeLabel="Close"
      variant="filled"
      color="red"
      colorStyle="black"
      corner="circle"
      line="dashed"
      size={48}
      glass={false}
      glow
    >
      Body
    </Dialog>,
  );
  const dialog = screen.getByRole("dialog");
  expect(dialog.getAttribute("data-style-corner")).toBe("circle");
  expect(dialog.getAttribute("data-style-color")).toBe("black");
  const panel = dialog.firstElementChild!;
  expect(looks(panel)).toEqual(
    expect.objectContaining({
      "data-color": "red",
      "data-style-corner": "circle",
      "data-style-line": "dashed",
      "data-size": "48",
      "data-glass": "false",
    }),
  );
  expect(panel.getAttribute("data-variant")).toBe("filled");
});

const dialogSheet = () =>
  compile(join(process.cwd(), "source/dialog/index.module.scss"), { loadPaths: [join(process.cwd(), "source")] }).css;

test("its whole line shows: the panel scrolls itself, the dialog around it clips nothing", () => {
  // A dialog that clipped its panel cut the panel's bottom line off wherever the dialog's edge fell between two pixels
  // (centered on a screen an odd number of pixels tall, a content height with a half pixel).
  const sheet = dialogSheet();
  expect(sheet).toMatch(/\.dialog\) \{[^}]*overflow: visible;/);
  expect(sheet).not.toMatch(/\.dialog\) \{[^}]*overflow: auto;/);
  expect(sheet).toMatch(
    /\.panel\) \{[^}]*max-block-size: calc\(100dvh - 2 \* var\(--scale-16\)\);[^}]*overflow-y: auto;[^}]*overscroll-behavior: contain;/,
  );
});

test("it leaves through keyframes of its own (a finished animation run backwards wouldn't restart: it would vanish)", () => {
  const sheet = dialogSheet();
  expect(sheet).toMatch(/\[data-closing\] \{\s*animation: rise-out var\(--duration\) var\(--leaving-easing\) forwards/);
  expect(sheet).toMatch(
    /\[data-closing\]::backdrop \{\s*animation: fade-out var\(--duration\) var\(--leaving-easing\) forwards/,
  );
  expect(sheet).toMatch(
    /\[data-closing\] > \.panel,\s*[^{]*\[data-closing\]::backdrop \{\s*animation: fade-out var\(--duration\) var\(--leaving-easing\) forwards/,
  );
  expect(sheet).toMatch(/@keyframes fade-out \{\s*to \{\s*opacity: 0;/);
  expect(sheet).not.toMatch(/reverse/);
});

test("only its panel fades: a see-through dialog would cut its glassed panel off the page behind (no blur)", () => {
  const sheet = dialogSheet();
  // The dialog itself rises and its shadow fades in; it is never see-through, so the panel's glass keeps blurring the
  // page all the way in and out, without a jump when it starts or ends.
  const keyframes = (name: string) => sheet.match(new RegExp(`@keyframes ${name} \\{[^@]*`))![0];
  for (const name of ["rise", "rise-out"]) {
    expect(keyframes(name)).toMatch(/transform: translateY\(var\(--scale-16\)\) scale\(0\.98\)/);
    expect(keyframes(name)).toMatch(/box-shadow: 0 var\(--scale-24\) var\(--scale-64\) transparent/);
    expect(keyframes(name)).not.toMatch(/opacity/);
  }
  expect(sheet).toMatch(/\[open\] > \.panel \{\s*animation: fade var\(--duration\) var\(--easing\)/);
  // Reduced motion: no movement in or out (the dialog closes on its own timer).
  const moving = sheet.slice(sheet.indexOf("@media (prefers-reduced-motion: no-preference)"));
  expect(moving).toMatch(/^@media[^@]*rise var[^@]*rise-out var/);
  expect(sheet.slice(0, sheet.indexOf("@media"))).not.toMatch(/animation/);
});

test("its backdrop is the bar's background: the page's background color's see-through tint, glassed", () => {
  const sheet = dialogSheet();
  const backdrop = sheet.match(/\.dialog\)::backdrop \{[^}]*\}/)![0];
  expect(backdrop).toMatch(/--backdrop-alpha: var\(--background-transparent-active-color-rgb-alpha\);/);
  expect(backdrop).toMatch(/background: rgb\(var\(--background-background-color-rgb\) ?\/ ?var\(--backdrop-alpha\)\);/);
  expect(backdrop).toMatch(/backdrop-filter: blur\(var\(--glass-blur\)\);/);
});

test("an index dialog's running text is middleground (its title stays); a filled one's stays the text on its fill", () => {
  const sheet = dialogSheet();
  expect(sheet).toMatch(
    /\.panel:where\(\[data-color="?index"?\]:not\(\[data-variant="?filled"?\]\)\) \{\s*color: var\(--middleground-color\);/,
  );
});

test("while open, and while it leaves, the page behind holds still; it moves again once the dialog closes", () => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
  Object.defineProperty(document.documentElement, "clientWidth", { configurable: true, value: 1009 });
  const root = document.documentElement;
  const draw = (open: boolean) => (
    <Dialog open={open} onClose={() => {}} title="T" closeLabel="Close">
      <p>Inside</p>
    </Dialog>
  );
  const { rerender, container } = render(draw(false));
  expect(root.hasAttribute("data-scroll-locked")).toBe(false);
  // Held still, the page keeps its gutter with the track's look (see `useScrollLock`).
  rerender(draw(true));
  expect(root.getAttribute("data-scroll-locked")).toBe("scrollbar");
  rerender(draw(false));
  expect(root.getAttribute("data-scroll-locked")).toBe("scrollbar");
  fireEvent.animationEnd(container.querySelector("dialog")!);
  expect(root.hasAttribute("data-scroll-locked")).toBe(false);
  Reflect.deleteProperty(document.documentElement, "clientWidth");
});

test("what is inside takes the dialog's color: index children (outlined, transparent, inline…) follow its panel", () => {
  render(
    <Dialog open onClose={() => {}} title="T" closeLabel="Close" color="red">
      <p>Inside</p>
    </Dialog>,
  );
  expect(document.querySelector("dialog > *")!.hasAttribute("data-index-inherits")).toBe(true);
});

test("it builds on Box: every base property reaches its panel and wins over its defaults", () => {
  buildsOnBox(
    (base) => (
      <Dialog open onClose={() => {}} title="T" closeLabel="Close" {...base}>
        Body
      </Dialog>
    ),
    (container) => container.querySelector("dialog > *")!,
    { floating: true },
  );
});

test("its header builds on Box, taking the panel's look first", () => {
  buildsOnBox(
    (header) => (
      <Dialog open onClose={() => {}} title="T" closeLabel="Close" header={header}>
        Body
      </Dialog>
    ),
    (container) => container.querySelector("dialog > * > *")!,
  );
  render(
    <Dialog open onClose={() => {}} title="T" closeLabel="Close" color="red" header={{ size: 48 }}>
      Body
    </Dialog>,
  );
  const header = screen.getByRole("heading").parentElement!;
  expect(header.getAttribute("data-color")).toBe("red");
  expect(header.getAttribute("data-size")).toBe("48");
});

test("its close button builds on Box (always a button), taking the panel's look first", () => {
  buildsOnBox(
    (closeButton) => (
      <Dialog open onClose={() => {}} title="T" closeLabel="Close" closeButton={closeButton}>
        Body
      </Dialog>
    ),
    (container) => container.querySelector('[aria-label="Close"]')!,
    // A button it stays: it is what closes the dialog.
    { without: ["as"] },
  );
  const close = vi.fn();
  render(
    <Dialog open onClose={close} title="T" closeLabel="Close" corner="circle" closeButton={{ variant: "filled" }}>
      Body
    </Dialog>,
  );
  const button = screen.getByRole("button", { name: "Close" });
  expect(button.getAttribute("data-style-corner")).toBe("circle");
  expect(button.getAttribute("data-variant")).toBe("filled");
  fireEvent.click(button);
  expect(close).toHaveBeenCalledOnce();
});

test("its panel is outlined, index and active by default; its close button transparent, following the pointer", () => {
  const { rerender } = render(
    <Dialog open onClose={() => {}} title="T" closeLabel="Close">
      Body
    </Dialog>,
  );
  const button = screen.getByRole("button", { name: "Close" });
  expect(button.getAttribute("data-variant")).toBe("transparent");
  expect(button.getAttribute("data-color")).toBe("index");
  expect(button.getAttribute("data-state")).toBe("index");
  const panel = document.querySelector("dialog > *")!;
  expect(panel.getAttribute("data-variant")).toBe("outlined");
  expect(panel.getAttribute("data-color")).toBe("index");
  expect(panel.getAttribute("data-state")).toBe("active");
  expect(panel.getAttribute("data-background")).toBeNull();
  expect(panel.getAttribute("data-background-color")).toBe("background");
  // Floating over the page: opaque transparency (its see-through alphas mirrored), on by default.
  expect(panel.getAttribute("data-opaque-transparency")).toBe("");
  expect(document.querySelector("dialog")!.getAttribute("data-opaque-transparency")).toBe("");
  // What is passed wins: the panel's variant and state, the close button's own variant.
  rerender(
    <Dialog
      open
      onClose={() => {}}
      title="T"
      closeLabel="Close"
      variant="filled"
      state="enabled"
      background="index"
      closeButton={{ variant: "outlined" }}
    >
      Body
    </Dialog>,
  );
  expect(panel.getAttribute("data-variant")).toBe("filled");
  expect(panel.getAttribute("data-state")).toBe("enabled");
  // A filled panel is filled in its own color.
  expect(panel.getAttribute("data-background-color")).toBeNull();
  expect(panel.getAttribute("data-background")).toBe("index");
  expect(button.getAttribute("data-variant")).toBe("outlined");
  // Filled, it ignores a background color passed (never filled in black from the page's background): its fill is its
  // own color's, in its color style, and what is on it takes the text on that fill.
  rerender(
    <Dialog open onClose={() => {}} title="T" closeLabel="Close" variant="filled" backgroundColor="background">
      Body
    </Dialog>,
  );
  expect(panel.getAttribute("data-background-color")).toBeNull();
  expect(button.getAttribute("data-color")).toBe("inherit");
  // Outlined, the background color passed is its tint's; filled at a breakpoint, its own color's fill there.
  rerender(
    <Dialog
      open
      onClose={() => {}}
      title="T"
      closeLabel="Close"
      variant={{ base: "outlined", 960: "filled" }}
      color="red"
      backgroundColor="green"
    >
      Body
    </Dialog>,
  );
  expect(panel.getAttribute("data-background-color")).toBe("green");
  expect(panel.getAttribute("data-background-color-960")).toBe("red");
});

test("no background of its own: the panel's variant draws it, glassed like every box", () => {
  const sheet = dialogSheet();
  expect(sheet).toMatch(/\.dialog\) \{[^}]*background: transparent;/);
  expect(sheet).not.toMatch(/background: var\(--background-color\)/);
});

test("its close button is the dialog's size (32 by default), unless its part sets one", () => {
  for (const size of [undefined, 16, 24, 48] as const) {
    render(
      <Dialog open onClose={() => {}} title="T" closeLabel="Close" size={size}>
        Body
      </Dialog>,
    );
    expect(screen.getByRole("button", { name: "Close" }).getAttribute("data-size")).toBe(
      size === undefined ? null : String(size),
    );
    cleanup();
  }
  render(
    <Dialog open onClose={() => {}} title="T" closeLabel="Close" size={48} closeButton={{ size: 16 }}>
      Body
    </Dialog>,
  );
  expect(screen.getByRole("button", { name: "Close" }).getAttribute("data-size")).toBe("16");
});

test("its close button's own click joins the caller's; a prevented click closes nothing", () => {
  const click = vi.fn();
  const close = vi.fn();
  const { unmount } = render(
    <Dialog open onClose={close} title="Title" closeLabel="Close" closeButton={{ onClick: click }}>
      <p>Inside</p>
    </Dialog>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(click).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledOnce();
  unmount();
  close.mockClear();
  render(
    <Dialog
      open
      onClose={close}
      title="Title"
      closeLabel="Close"
      closeButton={{ onClick: (event: { preventDefault: () => void }) => event.preventDefault() }}
    >
      <p>Inside</p>
    </Dialog>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(close).not.toHaveBeenCalled();
});

test("a property passed as undefined keeps its default", () => {
  render(
    <Dialog open onClose={() => {}} title="Title" closeLabel="Close" padding={undefined}>
      <p>Inside</p>
    </Dialog>,
  );
  expect(screen.getByText("Inside").closest("[data-padding]")!.getAttribute("data-padding")).toBe("24");
});

test("its panel is active by default (a state passed stays), without the hand cursor; its header enabled", () => {
  const { rerender } = render(
    <Dialog open onClose={() => {}} title="T" closeLabel="Close">
      Body
    </Dialog>,
  );
  const panel = document.querySelector("dialog > *")!;
  expect(panel.getAttribute("data-state")).toBe("active");
  expect(panel.hasAttribute("data-pressable")).toBe(false);
  rerender(
    <Dialog open onClose={() => {}} title="T" closeLabel="Close" state="index">
      Body
    </Dialog>,
  );
  expect(panel.getAttribute("data-state")).toBe("index");
  cleanup();
  followsThePointer(
    (header) => (
      <Dialog open onClose={() => {}} title="T" closeLabel="Close" header={header}>
        Body
      </Dialog>
    ),
    (container) => container.querySelector("dialog > * > *")!,
  );
});

test("on a filled dialog its header and close button take the text on its fill, unless given a color of their own", () => {
  const { unmount } = render(
    <Dialog open onClose={() => {}} title="Filled" closeLabel="Close" variant="filled" color="red">
      <p>Inside</p>
    </Dialog>,
  );
  const close = screen.getByRole("button", { name: "Close" });
  expect(close.getAttribute("data-color")).toBe("inherit");
  expect(close.parentElement!.getAttribute("data-color")).toBe("inherit");
  unmount();
  render(
    <Dialog
      open
      onClose={() => {}}
      title="Filled"
      closeLabel="Close"
      variant="filled"
      color="red"
      closeButton={{ color: "blue" }}
    >
      <p>Inside</p>
    </Dialog>,
  );
  expect(screen.getByRole("button", { name: "Close" }).getAttribute("data-color")).toBe("blue");
});

test("opaque transparency, on by default on its panel and its backdrop, turns off for both when passed false", () => {
  render(
    <Dialog open onClose={() => {}} title="T" closeLabel="Close" opaqueTransparency={false}>
      Body
    </Dialog>,
  );
  expect(document.querySelector("dialog")!.hasAttribute("data-opaque-transparency")).toBe(false);
  expect(document.querySelector("dialog > *")!.hasAttribute("data-opaque-transparency")).toBe(false);
  // Its close button never takes it.
  expect(screen.getByRole("button", { name: "Close", hidden: true }).hasAttribute("data-opaque-transparency")).toBe(
    false,
  );
  // The backdrop: the bar's surface, only its alpha mirrored while opaque.
  const sheet = compile(join(process.cwd(), "source/dialog/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /:where\(\.dialog\)\[data-opaque-transparency\]::backdrop \{\s*--backdrop-alpha: calc\(100% - var\(--background-transparent-active-color-rgb-alpha\)\);\s*\}/,
  );
});
