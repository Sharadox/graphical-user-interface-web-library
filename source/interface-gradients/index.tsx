"use client";
import { useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { interfaceGradients } from "@sharadox/graphical-user-interface-web-library/interface-gradient";
import type { InterfaceGradientsProperties } from "@sharadox/graphical-user-interface-web-library/interface-gradients/type";

const unsubscribed = () => () => {};

/**
 * The paint servers of the interface's gradient colors (`interfaceGradients`): an SVG of linear gradients, hidden,
 * at the end of the page's body, which icons in a gradient color are filled with (`fill: url(#…)`) as its text is
 * painted with its gradient. Drawn once the page runs (the head it is rendered in holds no drawing): until then, and
 * wherever one is missing, icons take the flat color. `InterfaceStyle` draws it.
 *
 * @example
 * <InterfaceGradients configuration={INTERFACE} />
 */
export function InterfaceGradients({ configuration }: InterfaceGradientsProperties) {
  const running = useSyncExternalStore(
    unsubscribed,
    () => true,
    () => false,
  );
  const gradients = interfaceGradients(configuration);
  if (!running || gradients.length === 0) return null;
  return createPortal(
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      style={{ position: "absolute", overflow: "hidden" }}
      data-interface-gradients=""
    >
      <defs>
        {gradients.map(({ id, line, stops }) => (
          <linearGradient key={id} id={id} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}>
            {stops.map((color, index) => (
              <stop
                key={index}
                offset={index / Math.max(1, stops.length - 1)}
                style={{ stopColor: color } as CSSProperties}
              />
            ))}
          </linearGradient>
        ))}
      </defs>
    </svg>,
    document.body,
  );
}
