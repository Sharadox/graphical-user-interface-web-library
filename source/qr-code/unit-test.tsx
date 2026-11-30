import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { QrCode } from "@sharadox/graphical-user-interface-web-library/qr-code";
import {
  centerHole,
  QR_CORNER_RADII,
  qrMatrix,
  qrModules,
  qrOutlinePath,
  qrOutlines,
} from "@sharadox/graphical-user-interface-web-library/qr-code-matrix";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";
import { insidePolygons, pathPolygons } from "@sharadox/graphical-user-interface-web-library/test-fixture/path-raster";

afterEach(cleanup);

const VALUE = "https://sharadox.com";

const shape = (container: HTMLElement, name: string) =>
  container.querySelector(`[data-module-shape="${name}"]`)!.getAttribute("d")!;

/** The modules a path draws (whether each module's middle is inside it): what a reader sees. */
function drawnModules(path: string, size: number): boolean[][] {
  const polygons = pathPolygons(path);
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (__, x) => insidePolygons(polygons, [x + 0.5, y + 0.5])),
  );
}

test("a QR code as one image, named by its label: an outlined index medium box holding its SVG", () => {
  render(<QrCode value={VALUE} label="Our site" />);
  const image = screen.getByRole("img", { name: "Our site" });
  expect(image.getAttribute("data-variant")).toBe("outlined");
  expect(image.getAttribute("data-color")).toBe("index");
  expect(image.getAttribute("data-size")).toBe("medium");
  const svg = image.querySelector("svg")!;
  expect(svg.getAttribute("aria-hidden")).toBe("true");
  // Medium correction, and the quiet zone of 4 modules all around.
  const matrix = qrMatrix(VALUE, "medium");
  const side = matrix.length + 8;
  expect(svg.getAttribute("viewBox")).toBe(`-4 -4 ${side} ${side}`);
  // Each shape draws exactly the code's dark modules, merged where they touch, its outside corners rounded by its
  // corner style's radius (the corner style shows one).
  for (const [name, radius] of [
    ["square", QR_CORNER_RADII.square],
    ["rounded", QR_CORNER_RADII.rounded],
    ["circle", QR_CORNER_RADII.circle],
  ] as const) {
    expect(shape(image, name)).toBe(qrOutlinePath(qrOutlines(matrix), radius));
    expect(drawnModules(shape(image, name), matrix.length)).toEqual(matrix);
  }
});

test("any error correction level, any quiet zone", () => {
  const { container } = render(<QrCode value={VALUE} label="Site" errorCorrection="high" quietZone={0} />);
  const matrix = qrMatrix(VALUE, "high");
  expect(container.querySelector("svg")!.getAttribute("viewBox")).toBe(`0 0 ${matrix.length} ${matrix.length}`);
  expect(drawnModules(shape(container, "square"), matrix.length)).toEqual(matrix);
});

test("a center (a logo) over a hole in the modules, raising the correction to high unless one is given", () => {
  const { container, rerender } = render(<QrCode value={VALUE} label="Site" center={<b data-logo="">S</b>} />);
  const matrix = qrMatrix(VALUE, "high");
  const hole = centerHole(matrix.length);
  const drawn = drawnModules(shape(container, "circle"), matrix.length);
  expect(drawn).toEqual(qrModules(matrix, hole));
  expect(drawn[hole.start]![hole.start]).toBe(false);
  const center = container.querySelector("[data-qr-code-center]") as HTMLElement;
  expect(center.querySelector("[data-logo]")).not.toBeNull();
  const side = matrix.length + 8;
  expect(center.style.insetInlineStart).toBe(`${((hole.start + 4) / side) * 100}%`);
  expect(center.style.insetBlockStart).toBe(`${((hole.start + 4) / side) * 100}%`);
  expect(center.style.inlineSize).toBe(`${(hole.size / side) * 100}%`);
  rerender(<QrCode value={VALUE} label="Site" center="S" errorCorrection="quartile" />);
  expect(drawnModules(shape(container, "square"), qrMatrix(VALUE, "quartile").length).length).toBe(
    qrMatrix(VALUE, "quartile").length,
  );
  rerender(<QrCode value={VALUE} label="Site" />);
  expect(container.querySelector("[data-qr-code-center]")).toBeNull();
});

test("it builds on Box: the code and its center take every base property", () => {
  buildsOnBox(
    (base) => <QrCode value={VALUE} label="Site" {...base} />,
    (container) => container.querySelector("[data-qr-code]")!,
  );
  buildsOnBox(
    (base) => <QrCode value={VALUE} label="Site" center="S" centerBox={base} />,
    (container) => container.querySelector("[data-qr-code-center]")!,
  );
});

test("a property passed as undefined keeps its default", () => {
  render(<QrCode value={VALUE} label="Site" variant={undefined} color={undefined} size={undefined} />);
  const image = screen.getByRole("img");
  expect(image.getAttribute("data-variant")).toBe("outlined");
  expect(image.getAttribute("data-color")).toBe("index");
  expect(image.getAttribute("data-size")).toBe("medium");
});

test("its center wears its look; on a fill, its text's color", () => {
  const { container } = render(<QrCode value={VALUE} label="Site" variant="filled" color="blue" center="S" />);
  expect(container.querySelector("[data-qr-code-center]")!.getAttribute("data-color")).toBe("inherit");
});

test("it is enabled by default (nothing presses it); a set state stays", () => {
  followsThePointer(
    (base) => <QrCode value={VALUE} label="Site" {...base} />,
    (container) => container.firstElementChild!,
  );
});

test("its look: square, eight times its size, modules filled in its color, shaped by the corner style", () => {
  const sheet = compiledStyle("qr-code");
  expect(sheet).toMatch(/\.qr-code\)? \{[^}]*aspect-ratio: 1/);
  expect(sheet).toMatch(/\.qr-code\)? \{[^}]*inline-size: calc\(var\(--current-minimum-size\) \* 8\)/);
  expect(sheet).toMatch(/\.modules\)? \{[^}]*fill: currentcolor;[^}]*stroke: none/);
  for (const name of ["square", "rounded", "circle"])
    expect(sheet).toMatch(
      new RegExp(`\\[data-module-shape=${name}\\]\\)? \\{[^}]*display: var\\(--icon-corner-${name}\\)`),
    );
  expect(sheet).toMatch(/\[data-module-shape=square\]\)? \{[^}]*shape-rendering: crispEdges/);
});
