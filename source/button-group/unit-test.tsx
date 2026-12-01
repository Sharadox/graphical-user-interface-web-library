import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { ButtonDefault } from "@sharadox/graphical-user-interface-web-library/button-default";
import { ButtonGroup } from "@sharadox/graphical-user-interface-web-library/button-group";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(cleanup);

const three = (
  <>
    <Button>Bold</Button>
    <Button>Italic</Button>
    <Button>Underline</Button>
  </>
);

test("a segmented group: named, side by side and stretched, no gap, each button its own tab stop", () => {
  render(<ButtonGroup label="Text Formatting">{three}</ButtonGroup>);
  const group = screen.getByRole("group", { name: "Text Formatting" });
  expect(group.hasAttribute("data-button-group")).toBe(true);
  expect(group.getAttribute("data-direction")).toBe("left-to-right");
  expect(group.getAttribute("data-align")).toBe("stretch");
  expect(group.hasAttribute("data-gap")).toBe(false);
  // No look of its own: its buttons are drawn, not the group.
  expect(group.hasAttribute("data-variant")).toBe(false);
  expect(group.hasAttribute("aria-orientation")).toBe(false);
  const buttons = screen.getAllByRole("button");
  expect(buttons.map((button) => button.getAttribute("data-variant"))).toEqual(["outlined", "outlined", "outlined"]);
  expect(buttons.map((button) => button.getAttribute("tabindex"))).toEqual([null, null, null]);
  fireEvent.keyDown(buttons[0]!, { key: "ArrowRight" });
  expect(document.activeElement).not.toBe(buttons[1]);
});

test("its look goes to every button, over a piece's around it, unless a button passes its own", () => {
  render(
    <ButtonDefault.Provider value={{ variant: "transparent", size: "large" }}>
      <ButtonGroup label="View" variant="filled" color="brand" corner="circle" background="none" backgroundColor="red">
        <Button>Grid</Button>
        <Button variant="outlined">List</Button>
      </ButtonGroup>
    </ButtonDefault.Provider>,
  );
  const [grid, list] = screen.getAllByRole("button");
  expect(grid!.getAttribute("data-variant")).toBe("filled");
  expect(grid!.getAttribute("data-color")).toBe("brand");
  expect(grid!.getAttribute("data-style-corner")).toBe("circle");
  expect(grid!.getAttribute("data-background")).toBe("none");
  expect(grid!.getAttribute("data-background-color")).toBe("red");
  expect(grid!.getAttribute("data-size")).toBe("large");
  expect(list!.getAttribute("data-variant")).toBe("outlined");
  const group = screen.getByRole("group");
  // The group keeps its color, color style, corner, line and size as scopes, but draws nothing itself.
  expect(group.getAttribute("data-style-corner")).toBe("circle");
  expect(group.hasAttribute("data-variant")).toBe(false);
  expect(group.hasAttribute("data-background")).toBe(false);
  expect(group.hasAttribute("data-background-color")).toBe(false);
});

test("vertical, per breakpoint too; a direction passed wins; a toolbar says its orientation when it has one", () => {
  const { rerender } = render(
    <ButtonGroup label="Zoom" toolbar orientation="vertical">
      {three}
    </ButtonGroup>,
  );
  const group = () => screen.getByRole("toolbar");
  expect(group().getAttribute("data-direction")).toBe("top-to-bottom");
  expect(group().getAttribute("aria-orientation")).toBe("vertical");
  rerender(
    <ButtonGroup label="Zoom" toolbar orientation={{ base: "vertical", 960: "horizontal" }}>
      {three}
    </ButtonGroup>,
  );
  expect(group().getAttribute("data-direction")).toBe("top-to-bottom");
  expect(group().getAttribute("data-direction-960")).toBe("left-to-right");
  expect(group().hasAttribute("aria-orientation")).toBe(false);
  rerender(
    <ButtonGroup label="Zoom" toolbar orientation="vertical" direction="bottom-to-top">
      {three}
    </ButtonGroup>,
  );
  expect(group().getAttribute("data-direction")).toBe("bottom-to-top");
  cleanup();
  // A group (not a toolbar) has no orientation to say.
  render(
    <ButtonGroup label="Zoom" orientation="vertical">
      {three}
    </ButtonGroup>,
  );
  expect(screen.getByRole("group").hasAttribute("aria-orientation")).toBe(false);
});

test("a toolbar: one tab stop, arrows move (wrapping, either axis), Home and End jump, disabled buttons skipped", () => {
  render(
    <ButtonGroup label="Text Formatting" toolbar>
      <Button>Bold</Button>
      <Button disabled>Strike</Button>
      <Button>Italic</Button>
      <Button>Underline</Button>
    </ButtonGroup>,
  );
  const toolbar = screen.getByRole("toolbar", { name: "Text Formatting" });
  expect(toolbar.getAttribute("aria-orientation")).toBe("horizontal");
  const [bold, , italic, underline] = screen.getAllByRole("button");
  expect([bold, italic, underline].map((button) => button!.tabIndex)).toEqual([0, -1, -1]);
  bold!.focus();
  fireEvent.keyDown(bold!, { key: "ArrowRight" });
  expect(document.activeElement).toBe(italic);
  expect([bold, italic, underline].map((button) => button!.tabIndex)).toEqual([-1, 0, -1]);
  fireEvent.keyDown(italic!, { key: "ArrowDown" });
  expect(document.activeElement).toBe(underline);
  fireEvent.keyDown(underline!, { key: "ArrowRight" });
  expect(document.activeElement).toBe(bold);
  fireEvent.keyDown(bold!, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(underline);
  fireEvent.keyDown(underline!, { key: "ArrowUp" });
  expect(document.activeElement).toBe(italic);
  fireEvent.keyDown(italic!, { key: "Home" });
  expect(document.activeElement).toBe(bold);
  fireEvent.keyDown(bold!, { key: "End" });
  expect(document.activeElement).toBe(underline);
  fireEvent.keyDown(underline!, { key: "a" });
  expect(document.activeElement).toBe(underline);
  // A click moves the tab stop too.
  fireEvent.focusIn(italic!);
  expect([bold, italic, underline].map((button) => button!.tabIndex)).toEqual([-1, 0, -1]);
});

test("a toolbar read right to left: the arrows across follow the reading direction", () => {
  render(
    <div dir="rtl" style={{ direction: "rtl" }}>
      <ButtonGroup label="Text Formatting" toolbar>
        {three}
      </ButtonGroup>
    </div>,
  );
  const [bold, italic] = screen.getAllByRole("button");
  bold!.focus();
  fireEvent.keyDown(bold!, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(italic);
  fireEvent.keyDown(italic!, { key: "ArrowRight" });
  expect(document.activeElement).toBe(bold);
});

test("a toolbar's keys of a nested toolbar stay its own; a toolbar of nothing focusable does nothing", () => {
  render(
    <ButtonGroup label="Outer" toolbar>
      <Button>One</Button>
      <ButtonGroup label="Inner" toolbar>
        <Button>Two</Button>
        <Button>Three</Button>
      </ButtonGroup>
    </ButtonGroup>,
  );
  const [one, two, three] = screen.getAllByRole("button");
  // Each toolbar is its own stop: the outer's first, the inner's first.
  expect([one, two, three].map((button) => button!.tabIndex)).toEqual([0, 0, -1]);
  two!.focus();
  fireEvent.keyDown(two!, { key: "ArrowRight" });
  expect(document.activeElement).toBe(three);
  cleanup();
  render(
    <ButtonGroup label="Empty" toolbar>
      <span>Nothing</span>
    </ButtonGroup>,
  );
  fireEvent.keyDown(screen.getByText("Nothing"), { key: "ArrowRight" });
  expect(document.activeElement).toBe(document.body);
});

test("its style: joined, the inner corners square, the outer the corner style's, one line between buttons", () => {
  const sheet = compiledStyle("button-group");
  // The side each button faces a neighbor on, from the group's direction (which hands down where it leads from).
  expect(sheet).toContain("--group-leading-inline-start: var(--box-leading-inline-start)");
  expect(sheet).toMatch(/\.group > :not\(:first-child\) \{\s*--group-previous: 1/);
  expect(sheet).toMatch(/\.group > :not\(:last-child\) \{\s*--group-next: 1/);
  // A corner is square where either of its sides faces a neighbor.
  expect(sheet).toContain(
    "border-start-start-radius: calc(var(--corner-radius) * (1 - var(--group-facing-block-start)) * (1 - var(--group-facing-inline-start)))",
  );
  // Borders collapse: a button overlaps its previous neighbor by its border.
  expect(sheet).toContain(
    "margin-inline-start: calc(-1 * var(--box-border-thickness) * var(--group-leading-inline-start) * var(--group-previous))",
  );
  // A button without a border (filled) is parted by a straight line in its separator color, inside its edge.
  expect(sheet).toMatch(/::before \{[^}]*border-radius: 0/);
  expect(sheet).toContain("--group-separator-color: var(--box-separator-color)");
  // The one hovered or focused shows whole over its neighbors.
  expect(sheet).toMatch(/:focus-visible[^{]*\{\s*z-index: 2/);
});

test("it builds on Box: every base property reaches the group or, for its look, its buttons", () => {
  buildsOnBox(
    (base) => (
      <ButtonGroup label="Group" {...base}>
        <Button>One</Button>
      </ButtonGroup>
    ),
    (container) => container.querySelector("[data-button-group]")!,
    { without: ["variant", "background", "backgroundColor"] },
  );
});

test("it is a layout box, enabled like every box nothing presses, unless given a state", () => {
  followsThePointer(
    (base) => <ButtonGroup label="Group" {...base} />,
    (container) => container.firstElementChild!,
  );
});

test("inline buttons aren't joined: each keeps its own corners, no shared line, the normal gap between them", () => {
  render(
    <ButtonGroup label="Links" variant="inline">
      {three}
    </ButtonGroup>,
  );
  expect(screen.getAllByRole("button").map((button) => button.getAttribute("data-variant"))).toEqual([
    "inline",
    "inline",
    "inline",
  ]);
  const sheet = compiledStyle("button-group");
  // Neither a previous nor a next neighbor to face: whole corners, no overlap, and no line.
  expect(sheet).toMatch(/\.group > \[data-variant=inline\] \{\s*--group-previous: 0;\s*--group-next: 0;/);
  expect(sheet).toMatch(/\.group > \[data-variant=inline\]::before \{\s*content: none;/);
  // The normal gap between elements, unless a gap is passed.
  expect(sheet).toMatch(/\.group:not\(\[data-gap\]\):has\(> \[data-variant=inline\]\) \{\s*gap: var\(--element-gap\);/);
});
