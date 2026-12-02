import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Range } from "@sharadox/graphical-user-interface-web-library/range";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(cleanup);

const track = (container: HTMLElement) => container.querySelector<HTMLElement>("[data-track]")!;

/** Gives the rail a size and a place on the page: 200 by 20, from (0, 0). */
function placeRail(container: HTMLElement) {
  container.querySelector("[data-rail]")!.getBoundingClientRect = () =>
    ({ left: 0, top: 0, right: 200, bottom: 20, width: 200, height: 20, x: 0, y: 0 }) as DOMRect;
}

const labels = { label: "Price", lowLabel: "Lowest Price", highLabel: "Highest Price" };

test("two thumbs on a fill between them, a group named by its label, each slider bounded by the other", () => {
  const { container } = render(<Range {...labels} defaultValue={[20, 60]} />);
  expect(screen.getByRole("group", { name: "Price" })).toBe(container.querySelector("[data-progress]"));
  const [low, high] = screen.getAllByRole("slider");
  expect(low!.getAttribute("aria-label")).toBe("Lowest Price");
  expect(high!.getAttribute("aria-label")).toBe("Highest Price");
  expect(low!.getAttribute("aria-valuemin")).toBe("0");
  expect(low!.getAttribute("aria-valuemax")).toBe("60");
  expect(high!.getAttribute("aria-valuemin")).toBe("20");
  expect(high!.getAttribute("aria-valuemax")).toBe("100");
  expect(low!.getAttribute("data-thumb-at")).toBe("start");
  expect(high!.getAttribute("data-thumb-at")).toBe("end");
  expect(track(container).style.getPropertyValue("--track-start")).toBe("0.2");
  expect(track(container).style.getPropertyValue("--track-end")).toBe("0.6");
  expect(track(container).getAttribute("data-variant")).toBe("outlined");
});

test("the whole range by default; the value shows low to high", () => {
  const { container } = render(<Range {...labels} showValue currency="EUR" maximum={500} />);
  expect(container.querySelector("[data-value]")!.textContent).toBe("€0.00 – €500.00");
});

test("the track builds on Box: every base property reaches it and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Range {...labels} {...(base as object)} />,
    (container) => track(container),
    // Its aria attributes go to the sliders.
    { without: ["prefix", "suffix", "icon", "aria-describedby"] },
  );
  render(<Range {...labels} aria-describedby="note" />);
  expect(screen.getAllByRole("slider").map((slider) => slider.getAttribute("aria-describedby"))).toEqual([
    "note",
    "note",
  ]);
});

test("the keyboard moves each thumb, never past the other; forms get both values", () => {
  const onChange = vi.fn();
  const { container } = render(<Range {...labels} defaultValue={[40, 50]} onChange={onChange} name="price" />);
  const [low, high] = screen.getAllByRole("slider");
  fireEvent.keyDown(low!, { key: "End" });
  expect(onChange).toHaveBeenLastCalledWith([50, 50]);
  fireEvent.keyDown(high!, { key: "Home" });
  expect(onChange).toHaveBeenCalledTimes(1);
  fireEvent.keyDown(high!, { key: "PageUp" });
  expect(onChange).toHaveBeenLastCalledWith([50, 60]);
  const inputs = [...container.querySelectorAll<HTMLInputElement>('input[type="hidden"]')];
  expect(inputs.map((input) => [input.name, input.value])).toEqual([
    ["price-low", "50"],
    ["price-high", "60"],
  ]);
});

test("controlled: the values given stay until the caller changes them", () => {
  const onChange = vi.fn();
  render(<Range {...labels} value={[10, 90]} onChange={onChange} />);
  const [low] = screen.getAllByRole("slider");
  fireEvent.keyDown(low!, { key: "ArrowRight" });
  expect(onChange).toHaveBeenCalledWith([11, 90]);
  expect(low!.getAttribute("aria-valuenow")).toBe("10");
});

test("a press moves the nearest thumb; where both meet, the one on the press's side", () => {
  const onChange = vi.fn();
  const { container } = render(<Range {...labels} defaultValue={[20, 80]} onChange={onChange} />);
  placeRail(container);
  const [low, high] = screen.getAllByRole("slider");
  // 200 long, a 20 thumb: the value v sits at 10 + 1.8 v.
  fireEvent.pointerDown(track(container), { clientX: 10 + 1.8 * 30, clientY: 10, button: 0, pointerId: 1 });
  expect(onChange).toHaveBeenLastCalledWith([30, 80]);
  expect(document.activeElement).toBe(low);
  fireEvent.pointerMove(track(container), { clientX: 10 + 1.8 * 95, clientY: 10, pointerId: 1 });
  // The low thumb stops at the high one.
  expect(onChange).toHaveBeenLastCalledWith([80, 80]);
  fireEvent.pointerUp(track(container), { pointerId: 1 });
  fireEvent.pointerDown(track(container), { clientX: 10 + 1.8 * 90, clientY: 10, button: 0, pointerId: 1 });
  expect(onChange).toHaveBeenLastCalledWith([80, 90]);
  expect(document.activeElement).toBe(high);
  fireEvent.pointerUp(track(container), { pointerId: 1 });
  fireEvent.pointerDown(track(container), { clientX: 10 + 1.8 * 87, clientY: 10, button: 0, pointerId: 1 });
  expect(onChange).toHaveBeenLastCalledWith([80, 87]);
});

test("where both thumbs meet, a press below them moves the low one", () => {
  const onChange = vi.fn();
  const { container } = render(<Range {...labels} defaultValue={[50, 50]} onChange={onChange} />);
  placeRail(container);
  fireEvent.pointerDown(track(container), { clientX: 10 + 1.8 * 40, clientY: 10, button: 0, pointerId: 1 });
  expect(onChange).toHaveBeenLastCalledWith([40, 50]);
});

test("its visible label names the group; the value at the end of its row reads low to high", () => {
  const { container } = render(<Range {...labels} defaultValue={[20, 60]} currency="EUR" />);
  const label = container.querySelector("[data-header] [data-label]")!;
  expect(label.textContent).toBe("Price");
  expect(screen.getByRole("group", { name: "Price" }).getAttribute("aria-labelledby")).toBe(label.id);
  expect(container.querySelector("[data-header-value]")!.textContent).toBe("€20.00 – €60.00");
});

test("like a switch: an outlined index 16 track left to the pointer; the chosen area one filled bar, its ends the knobs", () => {
  const { container } = render(<Range {...labels} defaultValue={[20, 60]} />);
  const bar = track(container);
  expect(bar.getAttribute("data-variant")).toBe("outlined");
  expect(bar.getAttribute("data-color")).toBe("index");
  expect(bar.getAttribute("data-size")).toBe("16");
  expect(bar.getAttribute("data-state")).toBe("index");
  const fill = container.querySelector("[data-fill]")!;
  expect(fill.getAttribute("data-variant")).toBe("filled");
  expect(fill.getAttribute("data-state")).toBe("index");
  for (const knob of screen.getAllByRole("slider")) {
    // The fill draws the knobs (its ends): a knob paints nothing of its own over it, so there is no second fill, no
    // corner of its own and no seam, in any color style (see-through, a gradient).
    expect(knob.hasAttribute("data-variant")).toBe(false);
    expect(knob.getAttribute("data-state")).toBe("index");
    expect(knob.getAttribute("data-color")).toBe(fill.getAttribute("data-color"));
    expect(knob.parentElement!.hasAttribute("data-rail")).toBe(true);
  }
  const [low, high] = screen.getAllByRole("slider");
  expect(low!.style.getPropertyValue("--thumb-share")).toBe("0.2");
  expect(high!.style.getPropertyValue("--thumb-share")).toBe("0.6");
  cleanup();
  // A knob given a look of its own wears it.
  render(<Range {...labels} thumb={{ variant: "filled", color: "brand" }} />);
  for (const knob of screen.getAllByRole("slider")) {
    expect(knob.getAttribute("data-variant")).toBe("filled");
    expect(knob.getAttribute("data-color")).toBe("brand");
  }
});

test("pressed: the track is active while a knob is dragged, then left to the pointer again; a state passed stays", () => {
  const { container } = render(<Range {...labels} defaultValue={[20, 80]} />);
  placeRail(container);
  fireEvent.pointerDown(track(container), { clientX: 60, clientY: 10, button: 0, pointerId: 1 });
  expect(track(container).getAttribute("data-state")).toBe("active");
  fireEvent.pointerUp(track(container), { pointerId: 1 });
  expect(track(container).getAttribute("data-state")).toBe("index");
  cleanup();
  const { container: set } = render(<Range {...labels} state="hover" />);
  placeRail(set);
  fireEvent.pointerDown(track(set), { clientX: 60, clientY: 10, button: 0, pointerId: 1 });
  expect(track(set).getAttribute("data-state")).toBe("hover");
  cleanup();
  const { container: disabled } = render(<Range {...labels} disabled />);
  expect(track(disabled).getAttribute("data-state")).toBe("disabled");
  expect(disabled.querySelector("[data-fill]")!.getAttribute("data-state")).toBe("disabled");
});

test("its knobs' look: the switch's knob, a square of the track's inner height a line inside it, in the corner style", () => {
  const sheet = compiledStyle("track");
  // Adjustable, the rail sits a line inside the track's border, the switch's inner gap.
  expect(sheet).toMatch(/\.track\[data-adjustable\] \.rail \{[^}]*inset: var\(--line-thickness\)/);
  // A knob as tall as the rail, square, rounded like the switch's knob, placed by its own share.
  expect(sheet).toMatch(/\.track\[data-adjustable\] \.thumb \{[^}]*border-radius: var\(--corner-radius\)/);
  expect(sheet).toMatch(/\.track\[data-adjustable\] \.thumb \{[^}]*inset-inline-start: calc\(var\(--thumb-share\)/);
});

test("one bar: the chosen area runs from the first knob's outer edge to the last's, as tall as they are, in their corners", () => {
  const sheet = compiledStyle("track");
  // From the low knob's start (the track's start with one knob) to the high knob's end: the knobs are its ends.
  expect(sheet).toMatch(
    /\.rail \{[^}]*--fill-from: calc\(var\(--track-start\) \* \(var\(--rail-length\) - var\(--thumb-room\)\)\);/,
  );
  expect(sheet).toMatch(
    /\.rail \{[^}]*--fill-to: calc\(var\(--track-end\) \* \(var\(--rail-length\) - var\(--thumb-room\)\) \+ var\(--thumb-room\)\);/,
  );
  // No gap: nothing moves its ends back from the knobs.
  expect(sheet).not.toMatch(/--fill-(from|to):[^;]*--line-thickness/);
  // As tall as the rail (the knobs' height), its ends rounded like the knobs (the rail's corners, the corner style).
  expect(sheet).toMatch(/\.fill \{[^}]*inset-block: 0;[^}]*border-radius: inherit;/);
  expect(sheet).toMatch(/\.track\[data-adjustable\] \.rail \{[^}]*border-radius: var\(--corner-radius\)/);
});

test("inside, the value reads whole: in the fill's text over the whole bar, its knobs too; the knobs hold nothing", () => {
  const { container } = render(<Range {...labels} defaultValue={[20, 60]} showValue valuePosition="inside" />);
  expect(container.querySelector("[data-over-fill]")!.textContent).toContain("20%");
  expect(screen.getAllByRole("slider").map((knob) => knob.childElementCount)).toEqual([0, 0]);
  const sheet = compiledStyle("track");
  // Clipped to the bar, which holds the knobs.
  expect(sheet).toMatch(/\.over \{[^}]*clip-path: inset\(0 calc\(100% - var\(--fill-to\)\) 0 var\(--fill-from\)\)/);
  expect(sheet).not.toContain("on-thumb");
});

test("each value is isolated (bdi), so the two read from start to end in either direction", () => {
  const { container } = render(<Range {...labels} defaultValue={[20, 50]} currency="EUR" />);
  const value = container.querySelector("[data-header-value]")!;
  expect([...value.querySelectorAll("bdi")].map((each) => each.textContent)).toEqual(["€20.00", "€50.00"]);
  expect(value.textContent).toBe("€20.00 – €50.00");
  // In one line of text (not a flex item each, which would lose the spaces around the dash).
  expect(value.childElementCount).toBe(1);
  expect(value.firstElementChild!.tagName).toBe("SPAN");
});

test("on a filled track, the value over the chosen area and the knobs is in the contrast of their own fill", () => {
  const sheet = compiledStyle("track");
  // The fill says what it is filled with, for the words on it.
  expect(sheet).toMatch(/\.fill \{\s*--track-part-background: var\(--box-background\);/);
  // There they are filled in the text on the track (no color of their own, so no text of their own to pair with):
  // the words take white or black, whichever reads on that fill.
  expect(sheet).toMatch(
    /\.track\[data-variant=filled\] \.over \{[^}]*color: oklch\(from var\(--track-part-background\) clamp\(0, \(0\.6 - l\) \* 1000, 1\) 0 0\);[^}]*-webkit-text-fill-color: currentcolor;/,
  );
});

test("its value never resizes the bar: each value keeps the room of the widest one the range can show", () => {
  const { container } = render(
    <Range {...labels} showValue maximum={1000} format={(value) => `${value} €`} defaultValue={[0, 999]} />,
  );
  const value = container.querySelector("[data-value]")!;
  const reserved = () => [...value.querySelectorAll("[data-reserve]")].map((each) => each.getAttribute("data-reserve"));
  // Unseen, stacked with the value in one cell: every shape of text the range can show, the widest first.
  expect(reserved()).toEqual(["1000 €\n100 €\n10 €\n0 €", "1000 €\n100 €\n10 €\n0 €"]);
  expect(value.textContent).toBe("0 € – 999 €");
  // 999 € becomes 1000 €: the same room.
  fireEvent.keyDown(screen.getAllByRole("slider")[1]!, { key: "End" });
  expect(value.textContent).toBe("0 € – 1000 €");
  expect(reserved()).toEqual(["1000 €\n100 €\n10 €\n0 €", "1000 €\n100 €\n10 €\n0 €"]);
  // In the label's row too.
  cleanup();
  const { container: header } = render(<Range {...labels} currency="EUR" maximum={500} />);
  expect(header.querySelector("[data-header-value] [data-reserve]")!.getAttribute("data-reserve")).toBe(
    "€100.00\n€10.00\n€0.00",
  );
  const sheet = compiledStyle("track");
  // One cell for the value and its unseen room (tabular digits, so a shape is as wide whatever its digits).
  expect(sheet).toMatch(/\.reserve \{[^}]*display: inline-grid;/);
  expect(sheet).toMatch(/\.reserve > \* \{[^}]*grid-area: 1\/1;/);
  expect(sheet).toMatch(
    /\.reserve::after \{[^}]*grid-area: 1\/1;[^}]*content: attr\(data-reserve\);[^}]*block-size: 0;[^}]*overflow: hidden;[^}]*white-space: pre;[^}]*visibility: hidden;/,
  );
  expect(sheet).toMatch(/\.value \{[^}]*font-variant-numeric: tabular-nums;/);
});
