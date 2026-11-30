import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Accordion } from "@sharadox/graphical-user-interface-web-library/accordion";
import type { AccordionProperties } from "@sharadox/graphical-user-interface-web-library/accordion/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

test("it builds on Box: every base property reaches the whole accordion and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Accordion items={ITEMS} {...(base as Partial<AccordionProperties>)} />,
    (container) => container.firstElementChild!,
  );
});

test("each of its parts builds on Box, taking the whole accordion's look first", () => {
  const item = (container: HTMLElement) => container.firstElementChild!.firstElementChild!;
  buildsOnBox(
    (item) => <Accordion items={ITEMS} item={item} />,
    (container) => item(container),
  );
  buildsOnBox(
    (heading) => <Accordion items={ITEMS} heading={heading} />,
    (container) => container.querySelector(".heading")!,
  );
  buildsOnBox(
    (summary) => <Accordion items={ITEMS} summary={summary} />,
    (container) => container.querySelector("[aria-expanded]")!,
    // A button it stays: it is what opens and closes its region.
    { without: ["as"] },
  );
  buildsOnBox(
    (contentBox) => <Accordion items={ITEMS} contentBox={contentBox} />,
    (container) => container.querySelector('[id$="-0-region"] > * > *')!,
  );
  render(<Accordion items={ITEMS} color="red" summary={{ size: "large" }} />);
  const summary = screen.getAllByRole("button")[0]!;
  expect(summary.getAttribute("data-color")).toBe("red");
  expect(summary.getAttribute("data-size")).toBe("large");
});
const ITEMS = [
  { value: "one", title: "What is it?", content: <p>An answer.</p> },
  { value: "two", title: "How long?", content: <p>A week.</p> },
];

test("each title is a button that opens its region, one at a time by default", () => {
  const change = vi.fn();
  render(<Accordion items={ITEMS} onChange={change} />);
  const [one, two] = screen.getAllByRole("button");
  expect(one!.getAttribute("aria-expanded")).toBe("false");
  const region = document.getElementById(one!.getAttribute("aria-controls")!)!;
  expect(region.getAttribute("role")).toBe("region");
  expect(region.getAttribute("aria-labelledby")).toBe(one!.id);
  expect(region.hasAttribute("inert")).toBe(true);
  expect(one!.closest("[data-color]")!.getAttribute("data-color")).toBe("index");
  expect(region.getAttribute("data-open")).toBeNull();
  fireEvent.click(one!);
  expect(one!.getAttribute("aria-expanded")).toBe("true");
  expect(region.hasAttribute("inert")).toBe(false);
  expect(region.getAttribute("data-open")).toBe("");
  expect(change).toHaveBeenLastCalledWith(["one"]);
  fireEvent.click(two!);
  expect(one!.getAttribute("aria-expanded")).toBe("false");
  expect(change).toHaveBeenLastCalledWith(["two"]);
  fireEvent.click(two!);
  expect(change).toHaveBeenLastCalledWith([]);
});

test("by default each item is outlined, index and medium; its summary fills it, with no variant of its own", () => {
  const { container } = render(<Accordion items={ITEMS} />);
  const item = container.firstElementChild!.firstElementChild!;
  // The summary fills its item to the item's edge (a 32 pixel item, not a 32 pixel summary inside it).
  expect(container.querySelector("[aria-expanded]")!.hasAttribute("data-variant")).toBe(false);
  for (const box of [item]) {
    expect(box.getAttribute("data-variant")).toBe("outlined");
    expect(box.getAttribute("data-color")).toBe("index");
    expect(box.getAttribute("data-size")).toBe("medium");
    expect(box.hasAttribute("data-style-corner")).toBe(false);
    expect(box.hasAttribute("data-style-line")).toBe(false);
  }
  expect(container.querySelector("[aria-expanded]")!.getAttribute("data-state")).toBe("index");
  // Its heading and content box are layout: no look of their own.
  expect(container.querySelector(".heading")!.hasAttribute("data-variant")).toBe(false);
  expect(container.querySelector('[id$="-0-region"] > * > *')!.hasAttribute("data-variant")).toBe(false);
});

test("several open at once when allowed, starting open when told; headings at a chosen level", () => {
  render(
    <Accordion
      items={ITEMS}
      multiple
      defaultOpen={["two"]}
      headingLevel={4}
      item={{ variant: "filled" }}
      color="blue"
    />,
  );
  const [one, two] = screen.getAllByRole("button");
  expect(two!.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(one!);
  expect(one!.getAttribute("aria-expanded")).toBe("true");
  expect(two!.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getAllByRole("heading", { level: 4 })).toHaveLength(2);
  // The item around the heading takes the variant; its summary fills it, with none of its own.
  expect(screen.getAllByRole("heading", { level: 4 })[0]!.parentElement!.getAttribute("data-variant")).toBe("filled");
  expect(one!.hasAttribute("data-variant")).toBe(false);
});

test("controlled: shows what it is given", () => {
  const change = vi.fn();
  render(<Accordion items={ITEMS} open={["one"]} onChange={change} />);
  const [one] = screen.getAllByRole("button");
  fireEvent.click(one!);
  expect(change).toHaveBeenLastCalledWith([]);
  expect(one!.getAttribute("aria-expanded")).toBe("true");
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("takes every look for its items: size, color style, glass and glow too", () => {
  const { container } = render(
    <Accordion
      items={ITEMS}
      color="red"
      colorStyle="black"
      corner="circle"
      line="dashed"
      size="large"
      glass={false}
      item={{ glow: true }}
    />,
  );
  const item = container.firstElementChild!.firstElementChild!;
  expect(looks(item)).toEqual(
    expect.objectContaining({
      "data-color": "red",
      "data-style-color": "black",
      "data-style-corner": "circle",
      "data-style-line": "dashed",
      "data-size": "large",
      "data-glass": "false",
    }),
  );
  expect(item.nextElementSibling!.hasAttribute("data-glow")).toBe(true);
});

test("a summary's own click joins the caller's; a prevented click opens nothing", () => {
  const click = vi.fn();
  const { unmount } = render(<Accordion items={ITEMS} summary={{ onClick: click }} />);
  fireEvent.click(screen.getByRole("button", { name: "What is it?" }));
  expect(click).toHaveBeenCalledOnce();
  expect(screen.getByRole("button", { name: "What is it?" }).getAttribute("aria-expanded")).toBe("true");
  unmount();
  render(
    <Accordion
      items={ITEMS}
      summary={{ onClick: (event: { preventDefault: () => void }) => event.preventDefault() }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "What is it?" }));
  expect(screen.getByRole("button", { name: "What is it?" }).getAttribute("aria-expanded")).toBe("false");
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<Accordion items={ITEMS} direction={undefined} />);
  expect(container.firstElementChild!.getAttribute("data-direction")).toBe("top-to-bottom");
});

test("the whole, each item, heading and content box are enabled by default; each summary follows the pointer with the hand cursor", () => {
  followsThePointer(
    (base) => <Accordion items={ITEMS} {...(base as Partial<AccordionProperties>)} />,
    (container) => container.firstElementChild!,
  );
  followsThePointer(
    (item) => <Accordion items={ITEMS} item={item} />,
    (container) => container.firstElementChild!.firstElementChild!,
  );
  followsThePointer(
    (summary) => <Accordion items={ITEMS} summary={summary} />,
    (container) => container.querySelector("[aria-expanded]")!,
    { pressable: true },
  );
  followsThePointer(
    (heading) => <Accordion items={ITEMS} heading={heading} />,
    (container) => container.querySelector(".heading")!,
  );
  followsThePointer(
    (contentBox) => <Accordion items={ITEMS} contentBox={contentBox} />,
    (container) => container.querySelector('[id$="-0-region"] > * > *')!,
  );
});

import { join as joinPath } from "node:path";
import { compile as compileSass } from "sass";

test("a closed item is exactly its size (16, 32 or 48): its summary is the size less the item's edge, padded like a section", () => {
  const sheet = compileSass(joinPath(process.cwd(), "source/accordion/index.module.scss"), {
    loadPaths: [joinPath(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /\.button\) \{[^}]*min-block-size: calc\(var\(--current-minimum-size\) - 2 \* var\(--line-thickness\)\);/,
  );
  expect(sheet).toMatch(/\.button\) \{[^}]*padding: 0 var\(--current-section-padding\);/);
  expect(sheet).not.toMatch(/--large-minimum-size/);
  // Its line of text fits inside it, so a small item is 16 too.
  expect(sheet).toMatch(
    /\.button\) \{[^}]*--box-line-limit: calc\(var\(--current-minimum-size\) - 2 \* var\(--line-thickness\)\);/,
  );
  // After its `font: inherit`, which would bring its parent's line height back.
  expect(sheet).toMatch(/font: inherit;[^}]*line-height: min\(var\(--line-height\) \* 1em, var\(--box-line-limit\)\);/);
});

test("on a filled accordion, or a filled item, what is drawn on the fill takes the text on it", () => {
  const parts = (container: HTMLElement) => {
    const item = container.firstElementChild!.firstElementChild!;
    const heading = item.firstElementChild!;
    return {
      item,
      inside: [
        heading,
        heading.firstElementChild!,
        item.querySelector('[role="region"]')!.firstElementChild!.firstElementChild!,
      ],
    };
  };
  const whole = render(<Accordion items={ITEMS} variant="filled" color="red" />).container;
  expect(parts(whole).item.getAttribute("data-color")).toBe("inherit");
  for (const part of parts(whole).inside) expect(part.getAttribute("data-color")).toBe("inherit");
  cleanup();
  const item = render(<Accordion items={ITEMS} color="red" item={{ variant: "filled" }} />).container;
  expect(parts(item).item.getAttribute("data-color")).toBe("red");
  for (const part of parts(item).inside) expect(part.getAttribute("data-color")).toBe("inherit");
  cleanup();
  const outlined = render(<Accordion items={ITEMS} color="red" />).container;
  for (const part of parts(outlined).inside) expect(part.getAttribute("data-color")).toBe("red");
});
