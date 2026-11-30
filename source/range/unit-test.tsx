import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Range } from "@sharadox/graphical-user-interface-web-library/range";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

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
