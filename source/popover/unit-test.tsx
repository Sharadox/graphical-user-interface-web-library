import { join } from "node:path";
import { compile } from "sass";
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { Popover } from "@sharadox/graphical-user-interface-web-library/popover";
import type { PopoverProperties } from "@sharadox/graphical-user-interface-web-library/popover/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const draw = (properties: Partial<PopoverProperties> = {}) => (
  <>
    <button type="button">Before</button>
    <Popover trigger={(attributes) => <Button {...attributes}>Share</Button>} {...properties}>
      {properties.children ?? (
        <>
          <p>Copy the address.</p>
          <button type="button">Copy</button>
          <button type="button">Email</button>
        </>
      )}
    </Popover>
    <button type="button">After</button>
  </>
);
const trigger = () => screen.getByRole("button", { name: "Share" });
const panel = () => screen.getByRole("dialog");
const press = (key: string, options: object = {}) => fireEvent.keyDown(document.activeElement!, { key, ...options });

test("its trigger says what it opens; a press opens the panel by it and moves the focus in", () => {
  render(draw());
  expect(trigger().getAttribute("aria-haspopup")).toBe("dialog");
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  expect(trigger().hasAttribute("aria-controls")).toBe(false);
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(trigger());
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  expect(trigger().getAttribute("aria-controls")).toBe(panel().id);
  // Named by its trigger, in the top layer, a non-modal dialog.
  expect(panel().getAttribute("aria-labelledby")).toBe(trigger().id);
  expect(panel().getAttribute("popover")).toBe("manual");
  expect(panel().hasAttribute("aria-modal")).toBe(false);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Copy" }));
  // Pressed again, it closes, the focus staying on the trigger.
  trigger().focus();
  fireEvent.click(trigger());
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  expect(panel().hasAttribute("data-leaving")).toBe(true);
  fireEvent.animationEnd(panel());
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("with nothing to focus inside, the panel itself takes the focus; an element marked first takes it first", () => {
  render(draw({ children: <p>Only words.</p> }));
  fireEvent.click(trigger());
  expect(document.activeElement).toBe(panel());
  expect(panel().getAttribute("tabindex")).toBe("-1");
  cleanup();
  render(
    draw({
      children: (
        <>
          <button type="button">One</button>
          <button type="button" data-autofocus="">
            Two
          </button>
        </>
      ),
    }),
  );
  fireEvent.click(trigger());
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Two" }));
});

test("Escape closes it and gives the focus back to its trigger", () => {
  const change = vi.fn();
  render(draw({ onOpenChange: change }));
  fireEvent.click(trigger());
  press("Escape");
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger());
  expect(change.mock.calls).toEqual([[true], [false]]);
  // Another key changes nothing.
  fireEvent.click(trigger());
  press("a");
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
});

test("a press outside closes it without taking the focus; a press inside keeps it open", () => {
  render(draw());
  fireEvent.click(trigger());
  fireEvent.pointerDown(screen.getByText("Copy the address."));
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  const after = screen.getByRole("button", { name: "After" });
  after.focus();
  fireEvent.pointerDown(after);
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(after);
});

test("non-modal, the focus leaving it and its trigger closes it; moving between them keeps it open", () => {
  render(draw());
  fireEvent.click(trigger());
  const email = screen.getByRole("button", { name: "Email" });
  fireEvent.blur(screen.getByRole("button", { name: "Copy" }), { relatedTarget: email });
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  fireEvent.blur(email, { relatedTarget: trigger() });
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  // Leaving for nowhere (a press on the page's background) is a press outside's job, not the focus's.
  fireEvent.blur(email, { relatedTarget: null });
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  fireEvent.blur(email, { relatedTarget: screen.getByRole("button", { name: "After" }) });
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
});

test("modal, the focus stays inside: Tab wraps around its panel", () => {
  render(draw({ modal: true }));
  fireEvent.click(trigger());
  expect(panel().getAttribute("aria-modal")).toBe("true");
  const copy = screen.getByRole("button", { name: "Copy" });
  const email = screen.getByRole("button", { name: "Email" });
  email.focus();
  press("Tab");
  expect(document.activeElement).toBe(copy);
  press("Tab", { shiftKey: true });
  expect(document.activeElement).toBe(email);
  // From the panel itself, back around to its last.
  panel().focus();
  press("Tab", { shiftKey: true });
  expect(document.activeElement).toBe(email);
  // In between, Tab is the browser's.
  copy.focus();
  expect(press("Tab")).toBe(true);
  // The focus leaving doesn't close a modal one.
  fireEvent.blur(copy, { relatedTarget: screen.getByRole("button", { name: "After" }) });
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
  cleanup();
  // Nothing to focus: Tab stays on the panel.
  render(draw({ modal: true, children: <p>Only words.</p> }));
  fireEvent.click(trigger());
  expect(press("Tab")).toBe(false);
  expect(document.activeElement).toBe(panel());
});

test("controlled: `open` decides, and every change is only asked for", () => {
  const change = vi.fn();
  const { rerender } = render(draw({ open: false, onOpenChange: change }));
  fireEvent.click(trigger());
  expect(change).toHaveBeenCalledWith(true);
  expect(screen.queryByRole("dialog")).toBeNull();
  rerender(draw({ open: true, onOpenChange: change }));
  expect(screen.getByRole("dialog")).toBeTruthy();
  press("Escape");
  expect(change).toHaveBeenLastCalledWith(false);
  expect(panel().hasAttribute("data-leaving")).toBe(false);
});

test("what is inside can close it, the focus going back to the trigger", () => {
  render(
    draw({
      children: ({ close }) => (
        <button type="button" onClick={close}>
          Done
        </button>
      ),
    }),
  );
  fireEvent.click(trigger());
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger());
});

test("its trigger can be any element: given as one, it takes the attributes, its own click still running first", () => {
  const click = vi.fn();
  render(
    <Popover
      trigger={
        <button type="button" onClick={click}>
          Info
        </button>
      }
      defaultOpen
    >
      <p>Words</p>
    </Popover>,
  );
  const info = screen.getByRole("button", { name: "Info" });
  expect(info.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(info);
  expect(click).toHaveBeenCalledOnce();
  expect(info.getAttribute("aria-expanded")).toBe("false");
  cleanup();
  // A trigger's click that prevents the default opens nothing.
  render(
    <Popover
      trigger={
        <button type="button" onClick={(event) => event.preventDefault()}>
          Info
        </button>
      }
    >
      <p>Words</p>
    </Popover>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Info" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("it sits anywhere around its trigger: below, its start edge on the trigger's, by default", () => {
  const { container } = render(draw());
  const anchor = container.querySelector("[data-horizontal]")!;
  expect([anchor.getAttribute("data-horizontal"), anchor.getAttribute("data-vertical")]).toEqual(["aligned", "end"]);
  cleanup();
  const { container: again } = render(draw({ horizontal: "end", vertical: "center" }));
  const moved = again.querySelector("[data-horizontal]")!;
  expect([moved.getAttribute("data-horizontal"), moved.getAttribute("data-vertical")]).toEqual(["end", "center"]);
});

test("a name of its own wins over its trigger's", () => {
  render(draw({ defaultOpen: true, "aria-label": "Sharing" }));
  expect(panel().hasAttribute("aria-labelledby")).toBe(false);
  expect(panel().getAttribute("aria-label")).toBe("Sharing");
});

test("it builds on Box: every base property reaches its panel and wins over its defaults", () => {
  buildsOnBox(
    (base) => draw({ defaultOpen: true, ...base }),
    () => document.querySelector("[popover]")!,
    {
      floating: true,
    },
  );
  render(draw({ defaultOpen: true }));
  expect(panel().getAttribute("data-variant")).toBe("outlined");
  expect(panel().getAttribute("data-color")).toBe("index");
  expect(panel().getAttribute("data-state")).toBe("active");
  expect(panel().getAttribute("data-padding")).toBe("16");
  expect(panel().getAttribute("data-background-color")).toBe("background");
});

test("the caller's key handler runs first; one that prevents the default keeps the popover's own from running", () => {
  const keyDown = vi.fn((event: { key: string; preventDefault: () => void }) => {
    if (event.key === "Escape") event.preventDefault();
  });
  render(draw({ defaultOpen: true, onKeyDown: keyDown }));
  screen.getByRole("button", { name: "Copy" }).focus();
  press("Escape");
  expect(keyDown).toHaveBeenCalled();
  expect(trigger().getAttribute("aria-expanded")).toBe("true");
});

test("its style: in the top layer by its trigger, a little away from it, flipping, coming and going", () => {
  const css = compile(join(process.cwd(), "source/popover/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(css).toMatch(/position-area: var\(--top-layer-y\) var\(--top-layer-x\)/);
  expect(css).toMatch(/position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline/);
  expect(css).toMatch(/margin: var\(--scale-4\)/);
  expect(css).toMatch(/max-inline-size: min\(400px, 100vw - 2 \* var\(--scale-16\)\)/);
  expect(css).toMatch(/animation: presence-in/);
  // Every placement on each axis.
  expect(css).toMatch(/\[data-horizontal=start\][^{]*\{\s*--top-layer-x: x-start/);
  expect(css).toMatch(/\[data-vertical=center\][^{]*\{\s*--top-layer-y: span-all/);
});

test("it stays mounted while its parent's state changes, and a rerender keeps the focus where it is", () => {
  function Holder() {
    const [count, setCount] = useState(0);
    return (
      <Popover trigger={(attributes) => <Button {...attributes}>Share</Button>} defaultOpen>
        <button type="button" onClick={() => setCount(count + 1)}>
          Count {count}
        </button>
        <button type="button">Other</button>
      </Popover>
    );
  }
  render(<Holder />);
  const other = screen.getByRole("button", { name: "Other" });
  other.focus();
  fireEvent.click(screen.getByRole("button", { name: "Count 0" }));
  expect(document.activeElement).toBe(other);
});

test("Escape on its trigger closes it too; closed, Escape there does nothing", () => {
  const change = vi.fn();
  render(draw({ defaultOpen: true, onOpenChange: change }));
  trigger().focus();
  press("Escape");
  expect(trigger().getAttribute("aria-expanded")).toBe("false");
  press("Escape");
  press("Enter");
  expect(change.mock.calls).toEqual([[false]]);
});

test("opaque transparency, on by default on its panel like every floating panel, turns off when passed false", () => {
  const { rerender } = render(draw({ defaultOpen: true }));
  expect(panel().getAttribute("data-opaque-transparency")).toBe("");
  // Its trigger never takes it.
  expect(trigger().hasAttribute("data-opaque-transparency")).toBe(false);
  rerender(draw({ defaultOpen: true, opaqueTransparency: false }));
  expect(panel().hasAttribute("data-opaque-transparency")).toBe(false);
});

test("its trigger looks pressed (active) while it is open, like a select's button while its list is", () => {
  render(
    <Popover trigger={(attributes) => <Button {...attributes}>Share</Button>}>
      <p>Words</p>
    </Popover>,
  );
  const share = screen.getByRole("button", { name: "Share" });
  expect(share.getAttribute("data-state")).toBe("index");
  fireEvent.click(share);
  expect(share.getAttribute("data-state")).toBe("active");
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(share.getAttribute("data-state")).toBe("index");
  cleanup();
  // Given as an element, the same; a state of its own wins; a plain element gets none.
  render(
    <>
      <Popover trigger={<Button>Info</Button>} defaultOpen>
        <p>Words</p>
      </Popover>
      <Popover trigger={<Button state="hover">Kept</Button>} defaultOpen>
        <p>Words</p>
      </Popover>
      <Popover
        trigger={
          <button type="button" data-plain="">
            Plain
          </button>
        }
        defaultOpen
      >
        <p>Words</p>
      </Popover>
    </>,
  );
  expect(screen.getByRole("button", { name: "Info" }).getAttribute("data-state")).toBe("active");
  expect(screen.getByRole("button", { name: "Kept" }).getAttribute("data-state")).toBe("hover");
  expect(screen.getByRole("button", { name: "Plain" }).hasAttribute("chosen")).toBe(false);
});
