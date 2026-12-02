import { join } from "node:path";
import { compile } from "sass";
// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Skeleton } from "@sharadox/graphical-user-interface-web-library/skeleton";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

test("lines or a block, said once to screen readers", () => {
  const { rerender } = render(<Skeleton label="Loading devices…" lines={4} />);
  expect(screen.getByRole("status", { name: "Loading devices…" }).children).toHaveLength(4);
  rerender(<Skeleton label="Loading" />);
  expect(screen.getByRole("status").children).toHaveLength(3);
  rerender(<Skeleton label="Loading picture" height={120} />);
  const block = screen.getByRole("status").firstElementChild as HTMLElement;
  expect(block.style.height).toBe("120px");
});

test("a block: one shape filling the skeleton, its corners the skeleton's (a picture of any size and shape)", () => {
  const { container } = render(<Skeleton label="Loading picture" shape="block" corner="circle" />);
  const block = container.querySelector("[data-part='block']")!;
  expect(block.parentElement).toBe(screen.getByRole("status"));
  expect(block.getAttribute("data-color")).toBe("inherit");
  const sheet = compile(join(process.cwd(), "source/skeleton/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.fill\) \{[^}]*flex: 1 1 auto;[^}]*border-radius: inherit;/);
});

test("shaped like what comes: a card, a list of rows, a profile, a grid of cards", () => {
  const { rerender, container } = render(<Skeleton label="Loading" shape="list" rows={3} />);
  expect(container.querySelectorAll("[data-part='row']")).toHaveLength(3);
  rerender(<Skeleton label="Loading" shape="card" lines={2} />);
  expect(container.querySelectorAll("[data-part='card'] [data-part='line']")).toHaveLength(2);
  rerender(<Skeleton label="Loading" shape="profile" />);
  expect(container.querySelector("[data-part='circle']")).toBeTruthy();
  rerender(<Skeleton label="Loading" shape="cards" rows={4} />);
  expect(container.querySelectorAll("[data-part='card']")).toHaveLength(4);
  rerender(<Skeleton label="Loading" shape="list" />);
  expect(container.querySelectorAll("[data-part='row']")).toHaveLength(3);
});

test("its light is one band across the screen that loops without a seam, so it never seems to start again", () => {
  const sheet = compile(join(process.cwd(), "source/skeleton/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/background-attachment: fixed/);
  expect(sheet).toMatch(/background-size: 100vw 100%/);
  expect(sheet).toMatch(/from \{\s*background-position-x: 0\b/);
  expect(sheet).toMatch(/to \{\s*background-position-x: 100vw/);
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("takes a color, color style and corner: its shapes in that color's transparent color", () => {
  const { container } = render(<Skeleton label="Loading" color="red" colorStyle="black" corner="circle" />);
  expect(looks(container.firstElementChild!)).toEqual(
    expect.objectContaining({ "data-color": "red", "data-style-color": "black", "data-style-corner": "circle" }),
  );
  const sheet = compile(join(process.cwd(), "source/shimmer/_index.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).not.toContain("foreground");
});

test("it builds on Box: every base property reaches it and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Skeleton label="Loading" {...base} />,
    (container) => container.querySelector("[role=status]")!,
  );
});

test("its card is a part: every base property reaches each card, over its defaults; it takes the skeleton's looks", () => {
  for (const shape of ["card", "profile", "list", "cards"] as const)
    buildsOnBox(
      (base) => <Skeleton label="Loading" shape={shape} card={base} />,
      (container) => container.querySelector("[data-part=card]")!,
    );
  const { container } = render(
    <Skeleton label="Loading" shape="card" color="red" corner="circle" card={{ corner: "square" }} />,
  );
  const card = container.querySelector("[data-part=card]")!;
  expect(card.getAttribute("data-color")).toBe("red");
  expect(card.getAttribute("data-style-corner")).toBe("square");
});

test("a property passed as undefined keeps its default", () => {
  render(<Skeleton label="Loading" color={undefined} />);
  expect(screen.getByRole("status").getAttribute("data-color")).toBe("index");
});

test("it and each card are enabled by default (nothing presses them), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <Skeleton label="Loading" {...base} />,
    (container) => container.querySelector("[role=status]")!,
  );
  followsThePointer(
    (card) => <Skeleton label="Loading" shape="card" card={card} />,
    (container) => container.querySelector("[data-part=card]")!,
  );
});

test("every shape wears its box's color (inherit): the text on a filled skeleton's or card's fill", () => {
  const { container } = render(<Skeleton label="Loading" variant="filled" color="red" />);
  const shapes = container.querySelectorAll('[data-part="line"]');
  expect(shapes.length).toBe(3);
  for (const shape of shapes) expect(shape.getAttribute("data-color")).toBe("inherit");
  cleanup();
  const card = render(<Skeleton label="Loading" shape="card" variant="filled" color="red" />).container;
  expect(card.querySelector('[data-part="card"]')!.getAttribute("data-color")).toBe("inherit");
});
