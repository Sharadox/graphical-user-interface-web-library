import { fireEvent } from "@testing-library/react";

/** A point of a chart's drawing, in its pixels. */
export interface DrawingPoint {
  x: number;
  y: number;
}

/** A chart's drawing (its SVG image). */
const drawingOf = (container: HTMLElement) => container.querySelector('[role="img"]')!;

/**
 * Moves the pointer over a chart's drawing to a point, in its pixels (the test page lays nothing out, so they are the
 * page's pixels too).
 *
 * @example
 * pointTo(container, { x: 120, y: 80 });
 */
export function pointTo(container: HTMLElement, { x, y }: DrawingPoint) {
  fireEvent.pointerMove(drawingOf(container), { clientX: x, clientY: y });
}

/**
 * Moves the pointer onto a mark drawn in SVG: the middle of a box, the center of a circle.
 *
 * @example
 * hover(container, container.querySelector("[data-chart-item]")!);
 */
export function hover(container: HTMLElement, mark: Element) {
  const number = (name: string) => Number(mark.getAttribute(name));
  pointTo(
    container,
    mark.tagName.toLowerCase() === "rect"
      ? { x: number("x") + number("width") / 2, y: number("y") + number("height") / 2 }
      : { x: number("cx"), y: number("cy") },
  );
}

/**
 * Takes the pointer off a chart's drawing.
 *
 * @example
 * leave(container);
 */
export function leave(container: HTMLElement) {
  fireEvent.pointerLeave(drawingOf(container));
}

/**
 * The element carrying a mark's look: the group it is drawn in (its overlay's while it is hovered or reached), or the
 * element itself for anything else (a legend swatch, the figure).
 *
 * @example
 * lookOf(container.querySelector("[data-chart-item]")!).getAttribute("data-variant"); // "transparent"
 */
export function lookOf(element: Element): Element {
  const item = element.getAttribute("data-chart-item");
  const overlay = item === null ? null : element.closest("svg")?.querySelector(`[data-chart-overlay-item="${item}"]`);
  return (overlay ?? element).closest("[data-chart-group]") ?? element;
}

/**
 * A chart's marks drawn in SVG that the pointer and the keyboard reach, in their order (groups draw them by look).
 *
 * @example
 * items(container)[0]; // the first bar
 */
export function items(container: Element): Element[] {
  return [...container.querySelectorAll("[data-chart-item]")].sort(
    (first, second) => Number(first.getAttribute("data-chart-item")) - Number(second.getAttribute("data-chart-item")),
  );
}
