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
