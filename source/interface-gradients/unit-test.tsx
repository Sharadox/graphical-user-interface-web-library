import { cleanup, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test } from "vitest";
import { defineInterface } from "@sharadox/graphical-user-interface-web-library/interface-configuration";
import { InterfaceGradients } from "@sharadox/graphical-user-interface-web-library/interface-gradients";

afterEach(cleanup);

test("draws every gradient color's paint server once, hidden, at the end of the page's body", () => {
  render(
    <head>
      <InterfaceGradients configuration={defineInterface()} />
    </head>,
  );
  const drawing = document.body.querySelector<SVGSVGElement>(":scope > svg[data-interface-gradients]")!;
  expect(drawing.getAttribute("aria-hidden")).toBe("true");
  expect(drawing.getAttribute("width")).toBe("0");
  expect(drawing.style.position).toBe("absolute");
  const gradient = drawing.querySelector("linearGradient#interface-gradient-rainbow")!;
  expect(["x1", "y1", "x2", "y2"].map((name) => gradient.getAttribute(name))).toEqual(["0", "0.5", "1", "0.5"]);
  const stops = [...gradient.querySelectorAll("stop")];
  expect(stops.map((stop) => stop.getAttribute("offset"))).toEqual(["0", "0.2", "0.4", "0.6", "0.8", "1"]);
  expect(stops[0]!.style.getPropertyValue("stop-color")).toBe(
    "rgb(var(--red-color-rgb) / var(--rainbow-color-rgb-alpha))",
  );
});

test("nothing on the server (the head holds no drawing), and nothing without a gradient color", () => {
  expect(renderToString(<InterfaceGradients configuration={defineInterface()} />)).toBe("");
  render(<InterfaceGradients configuration={defineInterface({ colors: { rainbow: { of: "foreground" } } })} />);
  expect(document.body.querySelector("svg[data-interface-gradients]")).toBeNull();
});
