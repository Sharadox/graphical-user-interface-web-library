import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { Progress } from "@sharadox/graphical-user-interface-web-library/progress";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(cleanup);

const track = (container: HTMLElement) => container.querySelector("[data-track]")!;
const fill = (container: HTMLElement) => container.querySelector("[data-fill]")!;

/** Gives the rail a size and a place on the page: 200 by 20, from (0, 0). */
function placeRail(container: HTMLElement, { width = 200, height = 20 } = {}) {
  const rail = container.querySelector("[data-rail]")!;
  rail.getBoundingClientRect = () =>
    ({ left: 0, top: 0, right: width, bottom: height, width, height, x: 0, y: 0 }) as DOMRect;
}

test("a progress bar: an outlined index 32 track, filled to its share in the filled index fill", () => {
  const { container } = render(<Progress label="Upload" value={40} />);
  const bar = screen.getByRole("progressbar", { name: "Upload" });
  expect(bar).toBe(track(container));
  expect(bar.getAttribute("aria-valuemin")).toBe("0");
  expect(bar.getAttribute("aria-valuemax")).toBe("100");
  expect(bar.getAttribute("aria-valuenow")).toBe("40");
  expect(bar.getAttribute("aria-valuetext")).toBe("40%");
  expect(bar.getAttribute("data-variant")).toBe("outlined");
  expect(bar.getAttribute("data-color")).toBe("index");
  expect(bar.getAttribute("data-size")).toBe("32");
  expect(bar.getAttribute("data-state")).toBe("enabled");
  expect(bar.getAttribute("data-orientation")).toBe("horizontal");
  expect((bar as HTMLElement).style.getPropertyValue("--track-start")).toBe("0");
  expect((bar as HTMLElement).style.getPropertyValue("--track-end")).toBe("0.4");
  expect((bar as HTMLElement).style.getPropertyValue("--track-thumb")).toBe("0");
  expect(fill(container).getAttribute("data-variant")).toBe("filled");
  expect(fill(container).getAttribute("data-color")).toBeNull();
  expect(container.querySelector('[role="slider"]')).toBeNull();
  expect(container.querySelector("input")).toBeNull();
});

test("any range: the share comes from the minimum and the maximum; a value outside it is held at its end", () => {
  const { container, rerender } = render(<Progress label="Score" minimum={10} maximum={20} value={15} />);
  expect((track(container) as HTMLElement).style.getPropertyValue("--track-end")).toBe("0.5");
  expect(track(container).getAttribute("aria-valuetext")).toBe("50%");
  rerender(<Progress label="Score" value={140} />);
  expect((track(container) as HTMLElement).style.getPropertyValue("--track-end")).toBe("1");
  cleanup();
  const { container: empty } = render(<Progress label="Score" />);
  expect(track(empty).getAttribute("aria-valuenow")).toBe("0");
});

test("the track builds on Box: every base property reaches it and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Progress label="Upload" value={40} {...(base as object)} />,
    (container) => track(container),
    { without: ["prefix", "suffix", "icon"] },
  );
});

test("each part builds on Box: the container, the fill, the thumb and the value's box", () => {
  const parts = ["container", "fill", "thumb", "valueBox"] as const;
  const marks = { container: "[data-progress]", fill: "[data-fill]", thumb: "[data-thumb]", valueBox: "[data-value]" };
  for (const part of parts)
    buildsOnBox(
      (base) => <Progress label="Volume" adjustable showValue value={40} {...{ [part]: base }} />,
      (container) => container.querySelector(marks[part])!,
      // The fill and the thumb hold no content; the value's box holds the value alone.
      { without: part === "container" || part === "valueBox" ? [] : ["prefix", "suffix", "icon"] },
    );
});

test("the parts take the track's look; the knob, beside the fill on the rail, its look", () => {
  const { container } = render(
    <Progress label="Volume" adjustable showValue value={40} color="brand" corner="square" size={48} />,
  );
  for (const part of ["[data-progress]", "[data-fill]", "[data-value]"])
    expect(container.querySelector(part)!.getAttribute("data-color")).toBe("brand");
  expect(fill(container).getAttribute("data-style-corner")).toBe("square");
  expect(fill(container).getAttribute("data-size")).toBe("48");
  const thumb = container.querySelector("[data-thumb]")!;
  expect(thumb.getAttribute("data-color")).toBe("brand");
  // The fill draws it (the bar's end): nothing painted of its own.
  expect(thumb.hasAttribute("data-variant")).toBe(false);
  expect(thumb.getAttribute("data-size")).toBe("48");
  expect(thumb.parentElement!.hasAttribute("data-rail")).toBe(true);
});

test("on a filled track, the fill and the value inside it take the text on the track's fill", () => {
  const { container } = render(
    <Progress label="Volume" adjustable showValue valuePosition="inside" value={40} variant="filled" color="blue" />,
  );
  expect(fill(container).getAttribute("data-color")).toBe("inherit");
  expect(fill(container).getAttribute("data-variant")).toBe("filled");
  expect(container.querySelector("[data-rail] > [data-value]")!.getAttribute("data-color")).toBe("inherit");
  // The knob is drawn like the fill: the text on the track's fill.
  expect(container.querySelector("[data-thumb]")!.getAttribute("data-color")).toBe("inherit");
  cleanup();
  // A value beside a filled track keeps the track's color.
  const { container: beside } = render(<Progress label="Volume" showValue value={40} variant="filled" color="blue" />);
  expect(beside.querySelector("[data-value]")!.getAttribute("data-color")).toBe("blue");
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<Progress label="Upload" value={40} color={undefined} variant={undefined} />);
  expect(track(container).getAttribute("data-color")).toBe("index");
  expect(track(container).getAttribute("data-variant")).toBe("outlined");
});

test("aria attributes go to the progress bar, or to the slider", () => {
  const { container, rerender } = render(<Progress label="Upload" value={40} aria-describedby="note" />);
  expect(track(container).getAttribute("aria-describedby")).toBe("note");
  rerender(<Progress label="Upload" adjustable value={40} aria-describedby="note" />);
  expect(screen.getByRole("slider").getAttribute("aria-describedby")).toBe("note");
  expect(track(container).hasAttribute("aria-describedby")).toBe(false);
});

test("the value shows as a percent, a currency, a unit or a format of its own, in the locale", () => {
  const { container, rerender } = render(<Progress label="Upload" value={40} showValue />);
  const value = () => container.querySelector("[data-value]")!;
  expect(value().textContent).toBe("40%");
  expect(value().getAttribute("aria-hidden")).toBe("true");
  // Beside the track, it takes its place in the line, not a place over the track.
  expect(value().classList).not.toContain("under");
  expect(value().classList).not.toContain("over");
  rerender(<Progress label="Raised" value={1250} maximum={5000} showValue currency="EUR" locale="pt-PT" />);
  expect(value().textContent).toBe("1250,00 €");
  expect(track(container).getAttribute("aria-valuetext")).toBe("1250,00 €");
  rerender(<Progress label="Load" value={80} showValue unit="kilogram" />);
  expect(value().textContent).toBe("80 kg");
  rerender(<Progress label="Steps" value={3} maximum={5} showValue format={(step) => `Step ${step} of 5`} />);
  expect(value().textContent).toBe("Step 3 of 5");
});

test("the value sits at the end by default, or at the start, above, below or inside the track", () => {
  const { container, rerender } = render(<Progress label="Upload" value={40} showValue />);
  const progress = () => container.querySelector("[data-progress]")!;
  const order = () => [...progress().children].map((child) => (child.hasAttribute("data-track") ? "track" : "value"));
  expect(order()).toEqual(["track", "value"]);
  expect(progress().getAttribute("data-direction")).toBe("left-to-right");
  expect(progress().getAttribute("data-align")).toBe("center");
  rerender(<Progress label="Upload" value={40} showValue valuePosition="start" />);
  expect(order()).toEqual(["value", "track"]);
  rerender(<Progress label="Upload" value={40} showValue valuePosition="above" />);
  expect(order()).toEqual(["value", "track"]);
  expect(progress().getAttribute("data-direction")).toBe("top-to-bottom");
  expect(progress().getAttribute("data-align")).toBe("stretch");
  rerender(<Progress label="Upload" value={40} showValue valuePosition="below" />);
  expect(order()).toEqual(["track", "value"]);
  rerender(<Progress label="Upload" value={40} showValue valuePosition="inside" />);
  expect(order()).toEqual(["track"]);
  // Twice: in the track's color over the track, and in the fill's text over the fill (clipped to it).
  const words = container.querySelectorAll("[data-value]");
  expect(words).toHaveLength(2);
  expect(words[0]!.parentElement!.hasAttribute("data-rail")).toBe(true);
  expect(words[1]!.parentElement).toBe(fill(container));
  expect(words[1]!.getAttribute("data-over-fill")).toBe("");
  expect([...words].map((word) => word.textContent)).toEqual(["40%", "40%"]);
});

test("vertical: it fills upward, its value below it by default", () => {
  const { container } = render(<Progress label="Level" orientation="vertical" value={40} showValue adjustable />);
  expect(track(container).getAttribute("data-orientation")).toBe("vertical");
  expect(container.querySelector("[data-progress]")!.getAttribute("data-orientation")).toBe("vertical");
  expect(container.querySelector("[data-progress]")!.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(screen.getByRole("slider").getAttribute("aria-orientation")).toBe("vertical");
});

test("indeterminate: no value, the fill sweeps along the track", () => {
  const { container } = render(<Progress label="Loading" indeterminate showValue />);
  const bar = screen.getByRole("progressbar");
  expect(bar.hasAttribute("aria-valuenow")).toBe(false);
  expect(bar.hasAttribute("aria-valuetext")).toBe(false);
  expect(bar.getAttribute("data-indeterminate")).toBe("");
  expect(container.querySelector("[data-value]")).toBeNull();
});

test("adjustable: a slider thumb on the fill, moved by the keyboard, telling its value; the track is pressable", () => {
  const onChange = vi.fn();
  const { container } = render(
    <Progress label="Volume" adjustable defaultValue={50} onChange={onChange} name="volume" />,
  );
  const slider = screen.getByRole("slider", { name: "Volume" });
  expect(slider.getAttribute("tabindex")).toBe("0");
  expect(slider.getAttribute("aria-valuenow")).toBe("50");
  expect(slider.getAttribute("aria-valuemin")).toBe("0");
  expect(slider.getAttribute("aria-valuemax")).toBe("100");
  expect(slider.getAttribute("aria-valuetext")).toBe("50%");
  expect(slider.getAttribute("aria-orientation")).toBe("horizontal");
  expect(slider.getAttribute("data-state")).toBe("index");
  expect(track(container).hasAttribute("role")).toBe(false);
  expect(track(container).getAttribute("data-state")).toBe("index");
  expect(track(container).getAttribute("data-adjustable")).toBe("");
  // Like a switch, a slider is 16 by default.
  expect(track(container).getAttribute("data-size")).toBe("16");
  expect((track(container) as HTMLElement).style.getPropertyValue("--track-thumb")).toBe("1");
  const input = container.querySelector<HTMLInputElement>('input[type="hidden"]')!;
  expect(input.name).toBe("volume");
  expect(input.value).toBe("50");
  fireEvent.keyDown(slider, { key: "ArrowRight" });
  expect(onChange).toHaveBeenLastCalledWith(51);
  expect(slider.getAttribute("aria-valuenow")).toBe("51");
  expect(input.value).toBe("51");
  fireEvent.keyDown(slider, { key: "End" });
  expect(slider.getAttribute("aria-valuenow")).toBe("100");
  // Already at its end: nothing changes, nothing is called.
  onChange.mockClear();
  fireEvent.keyDown(slider, { key: "End" });
  expect(onChange).not.toHaveBeenCalled();
  // A key that moves nothing is left alone.
  fireEvent.keyDown(slider, { key: "Enter" });
  expect(onChange).not.toHaveBeenCalled();
});

test("a key the slider takes doesn't scroll the page; a step of its own", () => {
  render(<Progress label="Volume" adjustable defaultValue={0.5} minimum={0} maximum={1} step={0.1} />);
  const slider = screen.getByRole("slider");
  const event = new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true });
  act(() => void slider.dispatchEvent(event));
  expect(event.defaultPrevented).toBe(true);
  expect(slider.getAttribute("aria-valuenow")).toBe("0.6");
});

test("controlled: the value given stays until the caller changes it", () => {
  const onChange = vi.fn();
  render(<Progress label="Volume" adjustable value={50} onChange={onChange} />);
  const slider = screen.getByRole("slider");
  fireEvent.keyDown(slider, { key: "ArrowLeft" });
  expect(onChange).toHaveBeenCalledWith(49);
  expect(slider.getAttribute("aria-valuenow")).toBe("50");
  function Controlled() {
    const [value, setValue] = useState(10);
    return <Progress label="Controlled" adjustable value={value} onChange={setValue} />;
  }
  render(<Controlled />);
  const controlled = screen.getByRole("slider", { name: "Controlled" });
  fireEvent.keyDown(controlled, { key: "PageUp" });
  expect(controlled.getAttribute("aria-valuenow")).toBe("20");
});

test("right to left, a horizontal slider's left arrow raises it", () => {
  render(
    <div dir="rtl" style={{ direction: "rtl" }}>
      <Progress label="Volume" adjustable defaultValue={50} />
    </div>,
  );
  const slider = screen.getByRole("slider");
  fireEvent.keyDown(slider, { key: "ArrowLeft" });
  expect(slider.getAttribute("aria-valuenow")).toBe("51");
});

test("the pointer: a press on the track moves the thumb there, a drag follows it, a release lets go", () => {
  const onChange = vi.fn();
  const { container } = render(<Progress label="Volume" adjustable defaultValue={0} onChange={onChange} />);
  placeRail(container);
  const bar = track(container);
  const slider = screen.getByRole("slider");
  // 200 long, the thumb as wide as the rail is high (20): its center travels from 10 to 190.
  fireEvent.pointerDown(bar, { clientX: 100, clientY: 10, button: 0, pointerId: 1 });
  expect(onChange).toHaveBeenLastCalledWith(50);
  expect(document.activeElement).toBe(slider);
  expect(slider.getAttribute("data-state")).toBe("active");
  expect(bar.getAttribute("data-dragging")).toBe("");
  fireEvent.pointerMove(bar, { clientX: 190, clientY: 10, pointerId: 1 });
  expect(onChange).toHaveBeenLastCalledWith(100);
  fireEvent.pointerUp(bar, { clientX: 190, clientY: 10, pointerId: 1 });
  expect(bar.hasAttribute("data-dragging")).toBe(false);
  expect(slider.getAttribute("data-state")).toBe("index");
  onChange.mockClear();
  // Moving without a press does nothing; nor does any button but the main one.
  fireEvent.pointerMove(bar, { clientX: 10, clientY: 10, pointerId: 1 });
  fireEvent.pointerDown(bar, { clientX: 10, clientY: 10, button: 2, pointerId: 1 });
  expect(onChange).not.toHaveBeenCalled();
  // A cancelled press lets go too.
  fireEvent.pointerDown(bar, { clientX: 10, clientY: 10, button: 0, pointerId: 1 });
  expect(onChange).toHaveBeenLastCalledWith(0);
  fireEvent.pointerCancel(bar, { pointerId: 1 });
  expect(bar.hasAttribute("data-dragging")).toBe(false);
});

test("the pointer right to left measures from the right; vertical, from the bottom", () => {
  const onChange = vi.fn();
  const { container: rightToLeft } = render(
    <div dir="rtl" style={{ direction: "rtl" }}>
      <Progress label="Volume" adjustable defaultValue={0} onChange={onChange} />
    </div>,
  );
  placeRail(rightToLeft);
  fireEvent.pointerDown(track(rightToLeft), { clientX: 10, clientY: 10, button: 0, pointerId: 1 });
  expect(onChange).toHaveBeenLastCalledWith(100);
  const { container: vertical } = render(
    <Progress label="Level" orientation="vertical" adjustable defaultValue={0} onChange={onChange} />,
  );
  placeRail(vertical, { width: 20, height: 200 });
  fireEvent.pointerDown(track(vertical), { clientX: 10, clientY: 10, button: 0, pointerId: 1 });
  expect(onChange).toHaveBeenLastCalledWith(100);
});

test("disabled: faded, the thumb out of the tab order, refusing the keyboard and the pointer", () => {
  const onChange = vi.fn();
  const { container } = render(
    <Progress label="Volume" adjustable defaultValue={50} onChange={onChange} disabled name="volume" />,
  );
  placeRail(container);
  const slider = screen.getByRole("slider");
  expect(slider.getAttribute("aria-disabled")).toBe("true");
  expect(slider.hasAttribute("tabindex")).toBe(false);
  expect(track(container).getAttribute("data-state")).toBe("disabled");
  expect(container.querySelector<HTMLInputElement>("input")!.disabled).toBe(true);
  fireEvent.keyDown(slider, { key: "ArrowRight" });
  fireEvent.pointerDown(track(container), { clientX: 100, clientY: 10, button: 0, pointerId: 1 });
  expect(onChange).not.toHaveBeenCalled();
});

test("a state passed stays on the track", () => {
  const { container } = render(<Progress label="Volume" adjustable value={5} state="hover" />);
  expect(track(container).getAttribute("data-state")).toBe("hover");
});

test("its style: logical sides, sized by its size, a percent fill and thumb from the rail, motion it can do without", () => {
  const sheet = compiledStyle("track");
  expect(sheet).toMatch(/container-type: size/);
  expect(sheet).toMatch(/--fill-from: calc\(var\(--track-start\) \* \(var\(--rail-length\) - var\(--thumb-room\)\)\)/);
  expect(sheet).toMatch(/inset-inline-start: var\(--fill-from\)/);
  expect(sheet).toMatch(/inset-block-end: var\(--fill-from\)/);
  expect(sheet).toMatch(/:dir\(rtl\)/);
  expect(sheet).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  expect(sheet).toMatch(/cursor: grab/);
  expect(fontSizes(sheet, ".value")).toEqual(["var(--current-font-size)"]);
});

const header = (container: HTMLElement) => container.querySelector<HTMLElement>("[data-header]")!;

test("a visible label above the bar, like a field's: its words at the start, the value at the end; it names the bar", () => {
  const { container } = render(<Progress label="Upload" value={40} />);
  const column = container.firstElementChild!;
  expect(column.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(column.getAttribute("data-align")).toBe("stretch");
  expect(column.firstElementChild).toBe(header(container));
  expect(header(container).nextElementSibling).toBe(container.querySelector("[data-progress]"));
  expect(header(container).getAttribute("data-justify")).toBe("space-between");
  const label = header(container).querySelector("[data-label]")!;
  expect(label.textContent).toBe("Upload");
  const value = header(container).querySelector("[data-header-value]")!;
  expect(value.textContent).toBe("40%");
  // The bar says its value itself (aria-valuetext): the words shown are for the eyes.
  expect(value.getAttribute("aria-hidden")).toBe("true");
  const bar = screen.getByRole("progressbar", { name: "Upload" });
  expect(bar.getAttribute("aria-labelledby")).toBe(label.id);
  expect(bar.hasAttribute("aria-label")).toBe(false);
});

test("hideLabel hides the label's row from sight; it still names the bar", () => {
  const { container } = render(<Progress label="Upload" value={40} hideLabel />);
  expect(header(container).getAttribute("data-hidden")).toBe("");
  expect(screen.getByRole("progressbar", { name: "Upload" })).toBeTruthy();
  expect(compiledStyle("track")).toMatch(/\.header\[data-hidden\][^{]*\{[^}]*clip/);
});

test("its label's row takes the size's text, its value tabular; indeterminate, only the label", () => {
  expect(fontSizes(compiledStyle("track"), ".label")).toEqual(["var(--current-font-size)"]);
  const { container } = render(<Progress label="Loading" indeterminate />);
  expect(header(container).querySelector("[data-label]")!.textContent).toBe("Loading");
  expect(header(container).querySelector("[data-header-value]")).toBeNull();
});

test("its value shows once: in the label's row, or only where showValue puts it (beside or inside the bar)", () => {
  const { container, rerender } = render(<Progress label="Upload" value={40} />);
  expect(container.querySelectorAll("[data-header-value]")).toHaveLength(1);
  expect(container.querySelectorAll("[data-value]")).toHaveLength(0);
  for (const valuePosition of ["end", "start", "above", "below", "inside"] as const) {
    rerender(<Progress label="Upload" value={40} showValue valuePosition={valuePosition} />);
    expect(container.querySelector("[data-header-value]")).toBeNull();
    expect([...container.querySelectorAll("[data-value]")].every((each) => each.textContent === "40%")).toBe(true);
  }
});

test("an adjustable bar's slider is named by the visible label", () => {
  render(<Progress label="Volume" adjustable defaultValue={30} />);
  expect(screen.getByRole("slider", { name: "Volume" }).hasAttribute("aria-label")).toBe(false);
});

test("its label's row, the label and the value in it, and the column are parts, each building on Box", () => {
  const marks = {
    column: ":scope > *",
    header: "[data-header]",
    labelBox: "[data-label]",
    headerValueBox: "[data-header-value]",
  };
  for (const part of Object.keys(marks) as (keyof typeof marks)[])
    buildsOnBox(
      (base) => <Progress label="Volume" value={40} {...{ [part]: base }} />,
      (container) => container.querySelector(marks[part])!,
    );
});

test("its label and value take the track's color, corner and size first, then their own", () => {
  const { container } = render(
    <Progress label="Upload" value={40} color="brand" size={48} labelBox={{ color: "blue" }} />,
  );
  const label = header(container).querySelector("[data-label]")!;
  expect(label.getAttribute("data-color")).toBe("blue");
  expect(label.getAttribute("data-size")).toBe("48");
  const value = header(container).querySelector("[data-header-value]")!;
  expect(value.getAttribute("data-color")).toBe("brand");
});
