import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Alert } from "@sharadox/graphical-user-interface-web-library/alert";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

test("an outlined index message in the page, polite, with no icon by default", () => {
  render(<Alert>Your changes are saved.</Alert>);
  const alert = screen.getByRole("status");
  expect(alert.textContent).toBe("Your changes are saved.");
  expect(alert.getAttribute("data-variant")).toBe("outlined");
  expect(alert.getAttribute("data-color")).toBe("index");
  expect(alert.getAttribute("data-size")).toBe("medium");
  expect(alert.getAttribute("data-state")).toBe("enabled");
  expect(alert.getAttribute("data-padding")).toBe("8");
  expect(alert.getAttribute("data-gap")).toBe("8");
  expect(alert.querySelector("svg")).toBeNull();
  // In the page, not floating: no popover, no top layer.
  expect(alert.hasAttribute("popover")).toBe(false);
});

test("the role colors show their icon; warn and error are alerts, the others statuses", () => {
  for (const [color, role] of [
    ["success", "status"],
    ["information", "status"],
    ["warn", "alert"],
    ["error", "alert"],
  ] as const) {
    render(<Alert color={color}>Text</Alert>);
    const alert = screen.getByRole(role);
    expect(alert.getAttribute("data-color")).toBe(color);
    expect(alert.querySelector("svg")).not.toBeNull();
    cleanup();
  }
  render(<Alert color={{ base: "error", 960: "red" }}>Text</Alert>);
  expect(screen.getByRole("status")).toBeTruthy();
});

test("its icon is the text's size (12, 14 or 16 by size) and never shrinks beside long text", () => {
  const { container } = render(<Alert color="information">A long message.</Alert>);
  expect(container.querySelector("[data-alert-icon] > svg")).not.toBeNull();
  expect(compiledStyle("alert")).toMatch(/\.icon\) \{[^}]*flex: none;[^}]*font-size: var\(--current-font-size\)/);
});

test("its actions sit after its text while there is room, and wrap under it when there isn't (never squeezing it)", () => {
  render(
    <Alert title="T" actions={<button>Try Again</button>} onClose={() => {}} closeLabel="Dismiss">
      Text
    </Alert>,
  );
  const alert = screen.getByRole("status");
  const content = alert.querySelector("[data-alert-content]")!;
  expect(content.getAttribute("data-wrap")).toBe("wrap");
  expect(content.contains(alert.querySelector("[data-alert-body]"))).toBe(true);
  expect(content.contains(alert.querySelector("[data-alert-actions]"))).toBe(true);
  // The close button stays at the top end, outside the wrapping content.
  expect(content.contains(screen.getByRole("button", { name: "Dismiss" }))).toBe(false);
  // The text keeps at least 256 beside the actions before they go under it.
  expect(compiledStyle("alert")).toMatch(/\.body\) \{[^}]*flex: 1 1 calc\(2 \* var\(--scale-128\)\)/);
  expect(compiledStyle("alert")).toMatch(/\.content\) \{[^}]*flex: 1 1 auto;[^}]*min-inline-size: 0/);
});

test("any color works, without an icon", () => {
  render(<Alert color="brand">Text</Alert>);
  const alert = screen.getByRole("status");
  expect(alert.getAttribute("data-color")).toBe("brand");
  expect(alert.querySelector("svg")).toBeNull();
});

test("a title over its text, and its actions", () => {
  render(
    <Alert title="Couldn't Save" actions={<button>Try Again</button>}>
      The connection dropped.
    </Alert>,
  );
  const alert = screen.getByRole("status");
  expect(alert.querySelector("[data-alert-title]")!.textContent).toBe("Couldn't Save");
  expect(screen.getByRole("button", { name: "Try Again" }).closest("[data-alert-actions]")).not.toBeNull();
});

test("a close button (transparent, square, in the alert's color) only when it can close", () => {
  const onClose = vi.fn();
  const { rerender } = render(<Alert>Text</Alert>);
  expect(screen.queryByRole("button")).toBeNull();
  rerender(
    <Alert onClose={onClose} closeLabel="Dismiss">
      Text
    </Alert>,
  );
  const close = screen.getByRole("button", { name: "Dismiss" });
  expect(close.getAttribute("data-variant")).toBe("transparent");
  expect(close.getAttribute("data-color")).toBe("inherit");
  expect(close.hasAttribute("data-square")).toBe(true);
  fireEvent.click(close);
  expect(onClose).toHaveBeenCalledOnce();
});

test("on a filled alert its parts take the fill's text color", () => {
  render(
    <Alert variant="filled" color="error" onClose={() => {}} closeLabel="Dismiss" actions="A">
      Text
    </Alert>,
  );
  expect(screen.getByRole("button", { name: "Dismiss" }).getAttribute("data-color")).toBe("inherit");
});

test("a banner spans its container, with square corners unless given others", () => {
  const { rerender } = render(<Alert banner>Text</Alert>);
  const alert = screen.getByRole("status");
  expect(alert.hasAttribute("data-banner")).toBe(true);
  expect(alert.getAttribute("data-style-corner")).toBe("square");
  rerender(
    <Alert banner corner="circle">
      Text
    </Alert>,
  );
  expect(alert.getAttribute("data-style-corner")).toBe("circle");
  expect(compiledStyle("alert")).toMatch(/\.banner \{[^}]*inline-size: 100%/);
});

test("it builds on Box: every base property reaches it and wins over its defaults", () => {
  buildsOnBox(
    (base) => (
      <Alert title="T" actions="A" onClose={() => {}} closeLabel="Dismiss" {...base}>
        Text
      </Alert>
    ),
    (container) => container.firstElementChild!,
  );
});

test("its parts build on Box", () => {
  buildsOnBox(
    (contentBox) => <Alert contentBox={contentBox}>Text</Alert>,
    () => document.querySelector("[data-alert-content]")!,
  );
  buildsOnBox(
    (body) => <Alert body={body}>Text</Alert>,
    () => document.querySelector("[data-alert-body]")!,
  );
  buildsOnBox(
    (actionsBox) => (
      <Alert actions="A" actionsBox={actionsBox}>
        Text
      </Alert>
    ),
    () => document.querySelector("[data-alert-actions]")!,
  );
  buildsOnBox(
    (closeButton) => (
      <Alert onClose={() => {}} closeLabel="Dismiss" closeButton={closeButton}>
        Text
      </Alert>
    ),
    () => document.querySelector('[aria-label="Dismiss"]')!,
    { without: ["as"] },
  );
});

test("a property passed as undefined keeps its default", () => {
  render(<Alert variant={undefined}>Text</Alert>);
  expect(screen.getByRole("status").getAttribute("data-variant")).toBe("outlined");
});

test("it is enabled by default (nothing presses it), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <Alert {...base}>Text</Alert>,
    (container) => container.firstElementChild!,
  );
});
