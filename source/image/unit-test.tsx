import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { ImageProps } from "next/image";
import { Image } from "@sharadox/graphical-user-interface-web-library/image";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(cleanup);

const own = (element: Element) => {
  const style = (element as HTMLElement).style;
  return Object.fromEntries(
    Array.from({ length: style.length }, (_, index) => style.item(index)).map((name) => [
      name,
      style.getPropertyValue(name),
    ]),
  );
};

test("a picture through next/image in an outlined index frame, in its own shape, a skeleton until it loads", async () => {
  const { container } = render(<Image src="/garden.jpg" alt="The Garden" />);
  const frame = container.firstElementChild!;
  expect(frame.tagName).toBe("SPAN");
  expect(frame.hasAttribute("data-image")).toBe(true);
  expect(frame.getAttribute("data-variant")).toBe("outlined");
  expect(frame.getAttribute("data-color")).toBe("index");
  expect(frame.getAttribute("aria-busy")).toBe("true");
  expect(own(frame)).toEqual(
    expect.objectContaining({
      // No shape forced on it: the picture's own.
      "--image-ratio-base": "auto",
      "--image-fit-base": "cover",
      "--image-position-base": "center",
    }),
  );
  const picture = frame.querySelector("img")!;
  expect(picture.getAttribute("alt")).toBe("The Garden");
  // next/image's own: optimized, loaded at the screen's width, in the frame's flow at its own shape (as wide as the
  // frame, as tall as its own ratio makes it), not stretched over a shape.
  expect(picture.getAttribute("src")).toContain("/_next/image?url=%2Fgarden.jpg");
  expect(picture.getAttribute("sizes")).toBe("100vw");
  expect(picture.style.position).not.toBe("absolute");
  expect(frame.hasAttribute("data-natural")).toBe(true);
  // The library's skeleton, one block filling the frame, in the frame's look; unheard (the frame is busy).
  const skeleton = frame.querySelector("[data-part='skeleton']")!;
  expect(skeleton.getAttribute("role")).toBe("status");
  expect(skeleton.getAttribute("aria-hidden")).toBe("true");
  expect(skeleton.getAttribute("data-color")).toBe("index");
  expect(skeleton.querySelector("[data-part='block']")).not.toBeNull();
  // Its shape unknown yet (an address), the frame is a square until the picture tells it.
  expect(frame.hasAttribute("data-shape-unknown")).toBe(true);
  fireEvent.load(picture);
  await waitFor(() => expect(frame.querySelector("[data-part='skeleton']")).toBeNull());
  expect(frame.hasAttribute("data-shape-unknown")).toBe(false);
  expect(frame.hasAttribute("aria-busy")).toBe(false);
  expect(frame.hasAttribute("data-loaded")).toBe(true);
});

test("failing, its fallback (the image icon) in its place, still named; a new picture tries again", () => {
  const { container, rerender } = render(<Image src="/missing.jpg" alt="The Garden" />);
  const frame = container.firstElementChild!;
  fireEvent.error(frame.querySelector("img")!);
  expect(frame.querySelector("img")).toBeNull();
  expect(frame.querySelector("[data-part='skeleton']")).toBeNull();
  expect(frame.getAttribute("role")).toBe("img");
  expect(frame.getAttribute("aria-label")).toBe("The Garden");
  expect(frame.hasAttribute("aria-busy")).toBe(false);
  expect(frame.querySelector("[data-part='fallback'] svg")).not.toBeNull();
  rerender(<Image src="/missing.jpg" alt="The Garden" fallback={<b>No Picture</b>} />);
  expect(frame.querySelector("[data-part='fallback']")!.textContent).toBe("No Picture");
  rerender(<Image src="/other.jpg" alt="The Garden" />);
  expect(frame.querySelector("img")).not.toBeNull();
  expect(frame.hasAttribute("role")).toBe(false);
});

test("decorative: an empty alt, and nothing said when it fails", () => {
  const { container } = render(<Image src="/pattern.png" decorative />);
  const frame = container.firstElementChild!;
  expect(frame.querySelector("img")!.getAttribute("alt")).toBe("");
  fireEvent.error(frame.querySelector("img")!);
  expect(frame.getAttribute("aria-hidden")).toBe("true");
  expect(frame.hasAttribute("role")).toBe(false);
});

test("its shape, fit and crop per breakpoint; a fixed size gives its ratio and the width it loads at", () => {
  const { container, rerender } = render(
    <Image
      src="/garden.jpg"
      alt="The Garden"
      ratio={{ base: 1, 960: "4 / 3" }}
      fit={{ base: "cover", 640: "contain" }}
      position="top"
    />,
  );
  const frame = () => container.firstElementChild!;
  expect(own(frame())).toEqual(
    expect.objectContaining({
      "--image-ratio-base": "1",
      "--image-ratio-960": "4 / 3",
      "--image-fit-640": "contain",
      "--image-position-base": "top",
    }),
  );
  expect(frame().hasAttribute("data-image-ratio-960")).toBe(true);
  rerender(<Image src="/garden.jpg" alt="The Garden" width={320} height={200} style={{ margin: "4px" }} />);
  expect(own(frame())).toEqual(
    expect.objectContaining({
      "--image-ratio-base": "320 / 200",
      "inline-size": "320px",
      "block-size": "200px",
      "margin-top": "4px",
    }),
  );
  expect(frame().querySelector("img")!.getAttribute("sizes")).toBe("320px");
  expect(frame().querySelector("img")!.style.position).toBe("absolute");
  expect(frame().hasAttribute("data-natural")).toBe(false);
  // A width alone: the picture's own shape at that width.
  rerender(<Image src="/garden.jpg" alt="The Garden" width={320} sizes="50vw" />);
  expect(own(frame())["--image-ratio-base"]).toBe("auto");
  expect(frame().hasAttribute("data-natural")).toBe(true);
  expect(frame().querySelector("img")!.getAttribute("sizes")).toBe("50vw");
  // A height alone: as wide as its container, that tall, the picture covering it.
  rerender(<Image src="/garden.jpg" alt="The Garden" height={200} />);
  expect(frame().hasAttribute("data-natural")).toBe(false);
  expect(frame().querySelector("img")!.style.position).toBe("absolute");
});

test("next/image's own settings pass through, and a site's own image component draws it", () => {
  const drawn = vi.fn((properties: ImageProps) => <img data-own="" alt={properties.alt} />);
  const { container } = render(
    <Image src="/garden.jpg" alt="The Garden" picture={{ quality: 90, unoptimized: true }} image={drawn} />,
  );
  expect(container.querySelector("[data-own]")).not.toBeNull();
  expect(drawn.mock.calls[0]![0]).toEqual(
    expect.objectContaining({
      src: "/garden.jpg",
      alt: "The Garden",
      width: 0,
      height: 0,
      quality: 90,
      unoptimized: true,
    }),
  );
});

test("its style: the picture inside the border's corners, filling and cropped as told; sections over it", () => {
  const sheet = compiledStyle("image");
  expect(sheet).toContain("aspect-ratio: var(--image-ratio)");
  expect(sheet).toContain("object-fit: var(--image-fit)");
  expect(sheet).toContain("object-position: var(--image-position)");
  expect(sheet).toContain("--image-ratio: var(--image-ratio-base)");
  expect(sheet).toContain("max(0px, calc(var(--corner-radius) - var(--box-border-thickness)))");
  // The skeleton covers the frame inside its border, in its corners there.
  expect(sheet).toMatch(
    /\.skeleton \{[^}]*position: absolute;[^}]*inset: 0;[^}]*border-radius: var\(--image-radius\);/,
  );
});

test("its skeleton takes the image's look (color, color style, corner, line, size, glass), then its own part's", () => {
  const { container } = render(
    <Image
      src="/garden.jpg"
      alt="The Garden"
      color="brand"
      colorStyle="black"
      corner="circle"
      size="large"
      skeleton={{ line: "dashed" }}
    />,
  );
  const skeleton = container.querySelector("[data-part='skeleton']")!;
  expect(skeleton.getAttribute("data-color")).toBe("brand");
  expect(skeleton.getAttribute("data-style-color")).toBe("black");
  expect(skeleton.getAttribute("data-style-corner")).toBe("circle");
  expect(skeleton.getAttribute("data-size")).toBe("large");
  expect(skeleton.getAttribute("data-style-line")).toBe("dashed");
  cleanup();
  // On a filled frame, the text on its fill, so it shows there.
  const { container: filled } = render(<Image src="/garden.jpg" alt="The Garden" variant="filled" color="brand" />);
  expect(filled.querySelector("[data-part='skeleton']")!.getAttribute("data-color")).toBe("inherit");
});

test("it builds on Box: every base property reaches its frame and wins", () => {
  buildsOnBox(
    (base) => <Image src="/garden.jpg" alt="The Garden" {...base} />,
    (container) => container.querySelector("[data-image]")!,
  );
});

test("its frame is enabled like every box nothing presses, unless given a state", () => {
  followsThePointer(
    (base) => <Image src="/garden.jpg" alt="The Garden" {...base} />,
    (container) => container.firstElementChild!,
  );
});

test("a static import shows in its own shape at once: its width and height", () => {
  const { container } = render(<Image src={{ src: "/garden.jpg", width: 640, height: 480 }} alt="The Garden" />);
  const picture = container.querySelector("img")!;
  expect(picture.getAttribute("width")).toBe("640");
  expect(picture.getAttribute("height")).toBe("480");
  expect(picture.style.position).not.toBe("absolute");
});

test("its own shape: the picture in the frame's flow, as wide as it; unknown yet, a square of 128 (or of its width)", () => {
  const sheet = compiledStyle("image");
  expect(sheet).toMatch(/\.image\[data-natural\]\) :where\(\.picture\) \{[^}]*inline-size: 100%;[^}]*block-size: auto/);
  expect(sheet).toMatch(/\.image\[data-shape-unknown\]\) \{[^}]*inline-size: var\(--scale-128\);[^}]*aspect-ratio: 1;/);
  // A static import knows its shape at once; a given shape or height is known too.
  const { container, rerender } = render(<Image src={{ src: "/garden.jpg", width: 640, height: 480 }} alt="Garden" />);
  const frame = container.firstElementChild!;
  expect(frame.hasAttribute("data-shape-unknown")).toBe(false);
  rerender(<Image src="/garden.jpg" alt="Garden" ratio={1} />);
  expect(frame.hasAttribute("data-shape-unknown")).toBe(false);
  // A width alone: a square of that width (its own inline size wins over 128).
  rerender(<Image src="/garden.jpg" alt="Garden" width={320} />);
  expect(frame.hasAttribute("data-shape-unknown")).toBe(true);
  expect((frame as HTMLElement).style.inlineSize).toBe("320px");
  // Failing, the fallback shows in that square too.
  fireEvent.error(frame.querySelector("img")!);
  expect(frame.hasAttribute("data-shape-unknown")).toBe(true);
});

test("a static import loads and fails as its own picture, whether a module or its default", () => {
  const garden = { src: "/garden.jpg", width: 640, height: 480 };
  const { container, rerender } = render(<Image src={garden} alt="The Garden" />);
  const frame = container.firstElementChild!;
  fireEvent.error(frame.querySelector("img")!);
  expect(frame.querySelector("img")).toBeNull();
  rerender(<Image src={{ default: { src: "/other.jpg", width: 640, height: 480 } }} alt="The Garden" />);
  expect(frame.querySelector("img")!.getAttribute("src")).toContain("other.jpg");
});
