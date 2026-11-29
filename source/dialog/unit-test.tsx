import { join } from "node:path";
import { compile } from "sass";
// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { Dialog } from "@sharadox/graphical-user-interface-web-library/dialog";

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
      size="large"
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
      "data-size": "large",
      "data-glass": "false",
    }),
  );
  expect(panel.getAttribute("data-variant")).toBe("filled");
});

test("it leaves through keyframes of its own (a finished animation run backwards wouldn't restart: it would vanish)", () => {
  const sheet = compile(join(process.cwd(), "source/dialog/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\[data-closing\] \{\s*animation: rise-out var\(--duration\) var\(--leaving-easing\) forwards/);
  expect(sheet).toMatch(
    /\[data-closing\]::backdrop \{\s*animation: fade-out var\(--duration\) var\(--leaving-easing\) forwards/,
  );
  expect(sheet).toMatch(/@keyframes rise-out \{\s*to \{\s*opacity: 0;/);
  expect(sheet).toMatch(/@keyframes fade-out \{\s*to \{\s*opacity: 0;/);
  expect(sheet).not.toMatch(/reverse/);
});
