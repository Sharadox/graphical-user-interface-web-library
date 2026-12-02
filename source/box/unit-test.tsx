import { join } from "node:path";
import { compile } from "sass";
import type { ReactElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

afterEach(cleanup);
import { Box } from "@sharadox/graphical-user-interface-web-library/box";

test("a box is a div with nothing set: it takes its looks from where it sits, enabled (nothing to press)", () => {
  const { container } = render(<Box>Content</Box>);
  const box = container.firstElementChild!;
  expect(box.tagName).toBe("DIV");
  expect(box.textContent).toBe("Content");
  // A box nothing presses is enabled unless a state is set: no hand cursor, no hover or pressed look.
  expect([...box.attributes].map((attribute) => attribute.name)).toEqual(["class", "data-interactive", "data-state"]);
  expect(box.getAttribute("data-state")).toBe("enabled");
  expect(box.hasAttribute("data-pressable")).toBe(false);
  cleanup();
  const { container: set } = render(<Box state="index">Content</Box>);
  expect(set.firstElementChild!.getAttribute("data-state")).toBe("index");
});

test("a pressable box follows the pointer by default (state index); a state passed wins", () => {
  const state = (element: ReactElement) => {
    const { container, unmount } = render(element);
    const value = container.firstElementChild!.getAttribute("data-state");
    unmount();
    return value;
  };
  expect(state(<Box as="button" />)).toBe("index");
  expect(state(<Box as="a" href="/en" />)).toBe("index");
  expect(state(<Box role="tab" />)).toBe("index");
  expect(state(<Box onClick={() => {}} />)).toBe("index");
  expect(state(<Box field />)).toBe("index");
  expect(state(<Box as="a" />)).toBe("enabled");
  expect(state(<Box interactive>Go</Box>)).toBe("enabled");
  expect(state(<Box as="button" state="enabled" />)).toBe("enabled");
});

test("every look is an attribute, per breakpoint where given", () => {
  const { container } = render(
    <Box
      as="section"
      variant={{ base: "outlined", 960: "filled" }}
      background={{ base: "none", 640: "index" }}
      backgroundColor={{ base: "background", 960: "inherit" }}
      color="red"
      colorStyle="black"
      corner={{ base: "square", 640: "circle" }}
      line="dashed"
      outline={{ base: "none", 640: "index" }}
      size={48}
      direction="top-to-bottom"
      justify="start"
      align="stretch"
      textAlign="start"
      wrap="wrap"
      gap={{ base: 8, 960: 24 }}
      padding={16}
      className="custom"
      id="box"
    >
      Content
    </Box>,
  );
  const box = container.firstElementChild!;
  expect(box.tagName).toBe("SECTION");
  expect(box.id).toBe("box");
  expect(box.className).toContain("custom");
  expect(
    Object.fromEntries([...box.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value])),
  ).toEqual({
    "data-interactive": "",
    "data-state": "enabled",
    "data-variant": "outlined",
    "data-variant-960": "filled",
    "data-background": "none",
    "data-background-640": "index",
    "data-background-color": "background",
    "data-background-color-960": "inherit",
    "data-color": "red",
    "data-style-color": "black",
    "data-style-corner": "square",
    "data-style-corner-640": "circle",
    "data-style-line": "dashed",
    "data-outline": "none",
    "data-outline-640": "index",
    "data-size": "48",
    "data-direction": "top-to-bottom",
    "data-justify": "start",
    "data-align": "stretch",
    "data-text-align": "start",
    "data-wrap": "wrap",
    "data-gap": "8",
    "data-gap-960": "24",
    "data-padding": "16",
  });
});

test("a prefix and a suffix are sections of their own around the content", () => {
  const { container } = render(
    <Box prefix={<span>P</span>} suffix="S">
      Content
    </Box>,
  );
  const sections = [...container.firstElementChild!.children];
  expect(sections.map((section) => section.getAttribute("data-section"))).toEqual(["prefix", "content", "suffix"]);
  expect(sections.map((section) => section.textContent)).toEqual(["P", "Content", "S"]);
});

test("a square box holds one icon or character, with no padding", () => {
  const { container } = render(<Box square>×</Box>);
  const box = container.firstElementChild!;
  expect(box.getAttribute("data-square")).toBe("");
  expect(box.firstElementChild!.getAttribute("data-section")).toBe("content");
});

test("an interactive box nothing presses is enabled by default, and any state can be set", () => {
  const { container, rerender } = render(<Box interactive>Go</Box>);
  const box = container.firstElementChild!;
  expect(box.getAttribute("data-interactive")).toBe("");
  expect(box.getAttribute("data-state")).toBe("enabled");
  expect(box.firstElementChild!.getAttribute("data-section")).toBe("content");
  rerender(
    <Box interactive state="hover">
      Go
    </Box>,
  );
  expect(box.getAttribute("data-state")).toBe("hover");
  rerender(
    <Box interactive state="disabled">
      Go
    </Box>,
  );
  expect(box.getAttribute("aria-disabled")).toBe("true");
});

test("a box given a state takes the natural states without the interactive box's sections", () => {
  const { container, rerender } = render(<Box state="index">Card</Box>);
  const box = container.firstElementChild!;
  expect(box.getAttribute("data-interactive")).toBe("");
  expect(box.getAttribute("data-state")).toBe("index");
  expect(box.firstElementChild).toBeNull();
  expect(box.textContent).toBe("Card");
  rerender(<Box state="disabled">Card</Box>);
  expect(box.getAttribute("data-state")).toBe("disabled");
  expect(box.getAttribute("aria-disabled")).toBe("true");
});

test("a box with states is pressable (the hand cursor) only where a click does something", () => {
  const pressable = (element: ReactElement) => {
    const { container, unmount } = render(element);
    const marked = container.firstElementChild!.hasAttribute("data-pressable");
    unmount();
    return marked;
  };
  expect(pressable(<Box interactive as="button" />)).toBe(true);
  expect(pressable(<Box state="index" as="a" href="/en" />)).toBe(true);
  expect(pressable(<Box state="index" as="label" />)).toBe(true);
  expect(pressable(<Box state="index" as="summary" />)).toBe(true);
  expect(pressable(<Box state="index" onClick={() => {}} />)).toBe(true);
  for (const role of ["button", "link", "tab", "option", "switch", "checkbox", "radio", "menuitem"])
    expect(pressable(<Box state="index" role={role} />)).toBe(true);
  expect(pressable(<Box field />)).toBe(true);
  expect(pressable(<Box state="index">Card</Box>)).toBe(false);
  expect(pressable(<Box state="index" as="a" />)).toBe(false);
  expect(pressable(<Box state="index" role="status" />)).toBe(false);
  expect(pressable(<Box interactive>Go</Box>)).toBe(false);
  // Without states, a box stays as it is: a button's own looks are its piece's.
  expect(pressable(<Box as="button" />)).toBe(true);
});

test("the hand cursor, the pressed weight and the unselectable text are a pressable box's; the states are any box's", () => {
  const sheet = compile(join(process.cwd(), "source/box/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /:where\(\.box\[data-pressable\]\) \{\s*cursor: pointer;\s*font-weight: var\(--current-font-weight\);\s*user-select: none;/,
  );
  // Active (set, or while pressed) keeps the hand like hover; only loading and disabled take the default cursor.
  expect(sheet).not.toMatch(/:where\(\.box\[data-pressable\]\):active \{\s*cursor: default;/);
  expect(sheet).not.toMatch(/data-state="?active"?\][^{]*\{\s*cursor: default/);
  expect(sheet).toMatch(
    /:where\(\.box\[data-state="?loading"?\], \.box\[data-state="?disabled"?\]\) \{\s*cursor: default;/,
  );
  expect(sheet).not.toMatch(/:where\(\.box\[data-interactive\]\) \{[^}]*cursor: pointer/);
  expect(sheet).toMatch(/:where\(\.box\[data-interactive\]\):focus-visible \{\s*outline:/);
  // A field's text cursor comes after, so it wins over the hand.
  expect(sheet.indexOf("data-pressable]) {")).toBeLessThan(sheet.indexOf("data-field]) {"));
});

test("while loading it shows the spinner over its content, which keeps its size and its name", () => {
  render(
    <Box interactive state="loading" as="button" aria-label="Save">
      Save
    </Box>,
  );
  const button = screen.getByRole("button", { name: "Save" });
  expect(button.getAttribute("aria-busy")).toBe("true");
  expect(button.getAttribute("data-state")).toBe("loading");
  expect(button.querySelector("[data-spinner]")).not.toBeNull();
  expect(button.querySelector('[data-section="content"]')!.textContent).toBe("Save");
});

test("a field box holds a form control: marked, interactive, and its sections apart", () => {
  const { container } = render(
    <Box field prefix="€">
      <input aria-label="Price" />
    </Box>,
  );
  const box = container.firstElementChild!;
  expect(box.getAttribute("data-field")).toBe("");
  expect(box.getAttribute("data-interactive")).toBe("");
  expect(box.getAttribute("data-state")).toBe("index");
  expect([...box.children].map((section) => section.getAttribute("data-section"))).toEqual(["prefix", "content"]);
});

test("glass is on by default; glass={false} takes it away", () => {
  const { container, rerender } = render(<Box variant="outlined">Glass</Box>);
  expect(container.firstElementChild!.hasAttribute("data-glass")).toBe(false);
  rerender(
    <Box variant="outlined" glass={false}>
      Plain
    </Box>,
  );
  expect(container.firstElementChild!.getAttribute("data-glass")).toBe("false");
});

test("an icon sits first in the content", () => {
  const { container } = render(
    <Box icon="plus" prefix="P">
      Add
    </Box>,
  );
  const content = container.querySelector('[data-section="content"]')!;
  expect(content.firstElementChild!.tagName.toLowerCase()).toBe("svg");
  expect(content.textContent).toBe("Add");
});

test("a glow is a layer right after the box (outside, by default), wearing the box's color, color style and position", () => {
  const { container } = render(
    <Box
      variant="filled"
      color="red"
      colorStyle="black"
      glow={{ horizontal: { base: "start", 960: "end" }, vertical: "start" }}
    >
      Glowing
    </Box>,
  );
  const [box, glow] = [...container.children];
  expect(box!.getAttribute("data-glow-boundary")).toBe("outside");
  expect(glow!.getAttribute("aria-hidden")).toBe("true");
  expect(
    Object.fromEntries([...glow!.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value])),
  ).toEqual({
    "data-glow": "",
    "data-glow-boundary": "outside",
    "data-color": "red",
    "data-style-color": "black",
    "data-glow-horizontal": "start",
    "data-glow-horizontal-960": "end",
    "data-glow-vertical": "start",
  });
});

test("glow alone takes every default; glow={false} draws none", () => {
  const { container, rerender } = render(<Box glow>Glowing</Box>);
  expect(container.children).toHaveLength(2);
  expect([...container.children[1]!.attributes].map((a) => a.name).filter((name) => name.startsWith("data-"))).toEqual([
    "data-glow",
    "data-glow-boundary",
  ]);
  rerender(<Box glow={false}>Plain</Box>);
  expect(container.children).toHaveLength(1);
});

test("a glow inside the box is its first child, under its sections; at the cursor it waits hidden", () => {
  const { container } = render(
    <Box interactive glow={{ boundary: "inside", cursor: true }} prefix="€">
      Glowing
    </Box>,
  );
  expect(container.children).toHaveLength(1);
  const box = container.firstElementChild!;
  expect(box.getAttribute("data-glow-boundary")).toBe("inside");
  const [glow, ...sections] = [...box.children];
  expect(glow!.getAttribute("data-glow")).toBe("");
  expect(glow!.getAttribute("data-glow-boundary")).toBe("inside");
  expect(glow!.getAttribute("data-glow-cursor")).toBe("");
  expect(sections.map((section) => section.getAttribute("data-section"))).toEqual(["prefix", "content"]);
});

test("an indicator is the box's last child, a dot by default, in its own defaults with the box's corner, line, color style and glass", () => {
  const { container, rerender } = render(
    <Box as="button" color="red" size={48} corner="square" line="dashed" colorStyle="black" glass={false} indicator>
      Inbox
    </Box>,
  );
  const box = container.firstElementChild!;
  const indicator = box.lastElementChild!;
  expect(indicator.getAttribute("data-indicator")).toBe("");
  expect(indicator.hasAttribute("data-dot")).toBe(true);
  // Its host's color (inherit: what the box hands down), its own size (16); the box's corner, line, color style
  // and glass.
  expect(indicator.getAttribute("data-color")).toBe("inherit");
  expect(indicator.getAttribute("data-size")).toBe("16");
  expect(indicator.getAttribute("data-style-corner")).toBe("square");
  expect(indicator.getAttribute("data-style-line")).toBe("dashed");
  expect(indicator.getAttribute("data-style-color")).toBe("black");
  expect(indicator.getAttribute("data-glass")).toBe("false");
  // Its own properties win; with sections, it stays outside them.
  rerender(
    <Box interactive corner="square" prefix="€" indicator={{ count: 3, corner: "circle", horizontal: "start" }}>
      Inbox
    </Box>,
  );
  const sectioned = container.firstElementChild!;
  expect([...sectioned.children].map((child) => child.getAttribute("data-section") ?? "indicator")).toEqual([
    "prefix",
    "content",
    "indicator",
  ]);
  expect(sectioned.lastElementChild!.textContent).toBe("3");
  expect(sectioned.lastElementChild!.getAttribute("data-style-corner")).toBe("circle");
  expect(sectioned.lastElementChild!.getAttribute("data-indicator-horizontal")).toBe("start");
  // false (or nothing) draws none.
  rerender(<Box indicator={false}>Inbox</Box>);
  expect(container.querySelector("[data-indicator]")).toBeNull();
  // A box holding nothing else still holds its indicator.
  rerender(<Box indicator />);
  expect(container.firstElementChild!.firstElementChild!.getAttribute("data-indicator")).toBe("");
});

test("a void element holds nothing, not even an indicator", () => {
  const { container } = render(<Box as="hr" indicator />);
  expect(container.querySelector("[data-indicator]")).toBeNull();
  expect(container.firstElementChild!.tagName).toBe("HR");
});

const css = () =>
  compile(join(process.cwd(), "source/box/index.module.scss"), { loadPaths: [join(process.cwd(), "source")] }).css;

test("the edge is a border on outlined boxes and padding on the others, around the box and between its sections", () => {
  const box = css();
  expect(box).toMatch(
    /padding: calc\(var\(--box-padding\) \+ var\(--box-edge-thickness\) - var\(--box-border-thickness\)\)/,
  );
  // The sections hold the edge's padding (only an outlined box's border stays outside them), so they are as tall as
  // the box less its border.
  expect(box).toMatch(/--section-minimum-size: calc\(var\(--box-minimum-size\) - 2 \* var\(--box-border-thickness\)\)/);
  expect(box).toMatch(/--section-edge: calc\(var\(--box-edge-thickness\) - var\(--box-border-thickness\)\)/);
  expect(box).toMatch(
    /\[data-section=prefix\]\)[^{]*\{[^}]*border-style: var\(--line-style\);[^}]*border-color: var\(--section-border-color\)/,
  );
  // A prefix and a suffix pad by the edge on every side, the one parting them from the content too, less the room
  // the line between them takes there (a filled box's line replaces its edge's padding, so it adds no size).
  expect(box.replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")")).toMatch(
    /\.section\)[^{]*\{[^}]*--control-padding-block-start: calc\(var\(--section-box-padding\) \+ var\(--section-edge\) - var\(--section-room-block-start\)\);[^}]*--control-padding-inline-end: calc\(var\(--section-box-padding\) \+ var\(--section-edge\) - var\(--section-room-inline-end\)\)/,
  );
});

test("the line between sections is the box's separator: outlined's border, filled's text color, in the edge's place", () => {
  const box = css().replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")");
  expect(box).toContain("--section-border-thickness: var(--box-separator-thickness);");
  expect(box).toContain("--section-border-color: var(--box-separator-color);");
  expect(box).toContain("--section-border-paint: var(--box-separator-paint);");
  expect(box).toContain("--section-border-gradient-weight: var(--box-separator-gradient-weight);");
  // The part of the edge the line takes: none on outlined (its border is the edge), all of it on filled.
  expect(box).toContain(
    "--section-separator-room: calc(var(--box-separator-thickness) - var(--box-border-thickness));",
  );
  const room = (side: string, leading: string) =>
    `--section-room-${side}: calc(var(--section-separator-room) * var(--section-leading-${leading}));`;
  // A prefix's line is on the side away from where the direction leads, a suffix's toward it.
  expect(box).toMatch(
    new RegExp(
      `\\[data-section=prefix\\]\\) \\{[^}]*${[
        room("block-start", "block-end"),
        room("block-end", "block-start"),
        room("inline-start", "inline-end"),
        room("inline-end", "inline-start"),
      ]
        .join(" ")
        .replace(/[()*+]/g, "\\$&")}`,
    ),
  );
  expect(box).toMatch(
    new RegExp(
      `\\[data-section=suffix\\]\\) \\{[^}]*${[
        room("block-start", "block-start"),
        room("block-end", "block-end"),
        room("inline-start", "inline-start"),
        room("inline-end", "inline-end"),
      ]
        .join(" ")
        .replace(/[()*+]/g, "\\$&")}`,
    ),
  );
  // A control's corners follow the box's own border, not the line between sections.
  expect(box).toContain("--section-outer-border-thickness: var(--box-border-thickness);");
});

test("the elements inside a section sit 8 pixels apart, 4 in running text, where the sections also sit 4 from the text; a gap given wins", () => {
  const box = css().replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")");
  const chosen = "var(--box-gap-chosen) * var(--box-gap) + (1 - var(--box-gap-chosen))";
  // Between the box's own children: its gap when given; nothing by default, but 4 pixels in running text.
  expect(box).toMatch(
    new RegExp(
      `:where\\(\\.box\\) \\{[^}]*gap: ${`calc(${chosen} * var(--box-inline) * var(--inline-element-gap));`.replace(/[()*+]/g, "\\$&")}`,
    ),
  );
  // Between the elements inside the content, a prefix or a suffix (an icon and its words): the box's gap when given,
  // otherwise 8 pixels, or 4 in running text.
  expect(box).toContain(
    `--section-element-gap: calc(${chosen} * (var(--box-inline) * var(--inline-element-gap) + (1 - var(--box-inline)) * var(--element-gap)));`,
  );
  expect(box).toMatch(/:where\(\.content\) \{[^}]*gap: var\(--section-element-gap\);/);
  expect(box).toMatch(/:where\(\.section\) \{[^}]*gap: var\(--section-element-gap\);/);
  expect(box).not.toMatch(/gap: inherit/);
});

test("color inherit is an attribute like any color, at every breakpoint", () => {
  render(
    <Box variant="filled" color="red">
      <Box as="span" color={{ base: "inherit", 960: "blue" }}>
        Inside
      </Box>
    </Box>,
  );
  const inside = screen.getByText("Inside");
  expect(inside.getAttribute("data-color")).toBe("inherit");
  expect(inside.getAttribute("data-color-960")).toBe("blue");
});

test("the line between a section and the content follows the box's direction, at every breakpoint", () => {
  const box = css();
  // The box passes down the side its direction leads from (set with the direction, per breakpoint, by the style
  // sheet), which its own non-inheriting values don't do.
  for (const side of ["inline-start", "inline-end", "block-start", "block-end"])
    expect(box).toContain(`--section-leading-${side}: var(--box-leading-${side});`);
  const line = (side: string) => `calc(var(--section-border-thickness) * var(--section-leading-${side}))`;
  // A prefix parts on the side away from where the direction leads (inline end left to right, block end top to
  // bottom…), a suffix on the side toward it.
  expect(box).toContain(
    `border-block-width: ${line("block-end")} ${line("block-start")};\n  border-inline-width: ${line("inline-end")} ${line("inline-start")};`,
  );
  expect(box).toContain(
    `border-block-width: ${line("block-start")} ${line("block-end")};\n  border-inline-width: ${line("inline-start")} ${line("inline-end")};`,
  );
  // Logical sides only.
  expect(box).not.toMatch(/left|right/);
});

test("the content pads by the edge on every side but those a section parts it on, whatever the direction", () => {
  // Custom properties keep their source's line breaks.
  const box = css().replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")");
  expect(box).toMatch(/\[data-section=prefix\] \+ \.content\)[^{]*\{\s*--content-after-prefix: 1;/);
  expect(box).toMatch(/\.content:has\(\+ \[data-section=suffix\]\)\)[^{]*\{\s*--content-before-suffix: 1;/);
  const edge = (side: string, prefixSide: string, suffixSide: string) =>
    `--section-edge-${side}: calc(var(--section-edge) * (1 - var(--content-after-prefix) * var(--section-leading-${prefixSide}) - var(--content-before-suffix) * var(--section-leading-${suffixSide})));`;
  expect(box).toContain(edge("block-start", "block-start", "block-end"));
  expect(box).toContain(edge("block-end", "block-end", "block-start"));
  expect(box).toContain(edge("inline-start", "inline-start", "inline-end"));
  expect(box).toContain(edge("inline-end", "inline-end", "inline-start"));
  expect(box).toContain(
    "--control-padding-inline-start: calc(var(--section-padding) + var(--section-box-padding) + var(--section-edge-inline-start));",
  );
  expect(box).toContain(
    "--control-padding-block-end: calc(var(--section-box-padding) + var(--section-edge-block-end));",
  );
  // A square box's content keeps only the edge across.
  expect(box).toMatch(
    /\.box\[data-square\]\) > :where\(\.content\) \{[^}]*--control-padding-inline-start: var\(--section-edge-inline-start\);[^}]*--control-padding-inline-end: var\(--section-edge-inline-end\)/,
  );
});

test("a control alone in a section fills it to the box's edge, taking the section's padding, its corners rounded like the box's", () => {
  const box = css();
  const controls = ":is(input, textarea, select, button)";
  expect(box).toContain(`:where(.box > :is(.content, .section):has(> ${controls}:only-child)) {\n  padding: 0;\n}`);
  expect(box).toMatch(
    new RegExp(
      `:where\\(\\.box > :is\\(\\.content, \\.section\\) > ${controls.replace(/[()]/g, "\\$&")}:only-child\\) \\{[^}]*align-self: stretch;[^}]*flex: 1 1 auto;[^}]*min-block-size: 0;[^}]*min-inline-size: 0;[^}]*padding-block: var\\(--control-padding-block-start\\) var\\(--control-padding-block-end\\);[^}]*padding-inline: var\\(--control-padding-inline-start\\) var\\(--control-padding-inline-end\\);[^}]*border-radius: var\\(--control-radius\\)`,
    ),
  );
  // The radius comes from the section (the box's corner inside its border): a control that is a box itself (a
  // Button) would read its own values otherwise.
  expect(box).toMatch(
    /\.content, \.section\) \{\s*--control-radius: max\(0px, calc\(var\(--corner-radius\) - var\(--section-outer-border-thickness\)\)\);/,
  );
  // A control beside others (an icon) takes none of the browser's padding.
  expect(box).toMatch(
    /:where\(\.box > :is\(\.content, \.section\) > :is\(input, textarea, select, button\):not\(\.box\)\) \{\s*padding: 0;/,
  );
  // Sections hold their padding inside their size.
  expect(box).toMatch(/\.content\)[^{]*\{[^}]*box-sizing: border-box;/);
  expect(box).toMatch(/\.section\)[^{]*\{[^}]*box-sizing: border-box;/);
});

test("the focus ring shows only for the keyboard, outside the box with a gap, in the focus color, following its corners", () => {
  const box = css();
  expect(box).toMatch(
    /:where\(\.box\[data-interactive\]\):focus-visible \{\s*outline: var\(--focus-thickness\) solid var\(--focus-color\);\s*outline-offset: var\(--focus-offset\);/,
  );
  // A field's ring circles the whole field while its control has the keyboard's focus, never after a click (a text
  // input matches :focus-visible even when clicked).
  expect(box).toMatch(
    /:where\(\.box\[data-field\]\):has\(:focus-visible\):not\(\[data-pointer-focus\]\) \{\s*outline: var\(--focus-thickness\) solid var\(--focus-color\);\s*outline-offset: var\(--focus-offset\);/,
  );
  expect(box).not.toMatch(/box-focus-color|:focus-within/);
  expect(box).toMatch(/--glow-paint: var\(--box-glow-paint\)/);
  // Only a box with a variant decides its titles' color, so the plain boxes inside a card keep the card's.
  expect(box).toMatch(/\.box\[data-variant\]\) \{\s*--title-color: var\(--box-title-color\)/);
});

test("the gradient ring reads values the box passes down (its own don't reach its pseudo-element), and loading hides gradient text", () => {
  const sheet = css();
  expect(sheet).toMatch(/--ring-display: var\(--box-ring-display\)/);
  expect(sheet).toMatch(/--ring-paint: var\(--box-border-paint\)/);
  expect(sheet).toMatch(/display: var\(--ring-display\)/);
  expect(sheet).toMatch(/--ring-thickness: var\(--box-border-thickness\)/);
  expect(sheet).toMatch(/inset: calc\(-1 \* var\(--ring-thickness\)\)/);
  expect(sheet).toMatch(/border: var\(--ring-thickness\) solid transparent/);
  expect(sheet).toMatch(/background: var\(--ring-paint\) border-box/);
  expect(sheet).toMatch(/\[data-state=loading\]\)[^{]*\{[^}]*background-image: none, var\(--box-background-image\)/);
});

test("a line of text fits inside the box's minimum size, so the box is exactly its size", () => {
  const box = css();
  expect(box).toMatch(/--section-line-limit: var\(--box-line-limit\)/);
  expect(box).toMatch(
    /\.content\)[^{]*\{[^}]*line-height: min\(var\(--line-height\) \* 1em, var\(--section-line-limit\)\)/,
  );
  expect(box).toMatch(
    /\.section\)[^{]*\{[^}]*line-height: min\(var\(--line-height\) \* 1em, var\(--section-line-limit\)\)/,
  );
});

test("a box with sections pads inside them, so the lines between them run from edge to edge", () => {
  const box = css();
  expect(box).toMatch(/\.box:has\(> \[data-section\]\)\)[^{]*\{\s*padding: 0;/);
  expect(box).toMatch(/--section-box-padding: var\(--box-padding\)/);
  const padding =
    "padding-block: var(--control-padding-block-start) var(--control-padding-block-end);[^}]*padding-inline: var(--control-padding-inline-start) var(--control-padding-inline-end)".replace(
      /[()]/g,
      "\\$&",
    );
  expect(box).toMatch(new RegExp(`\\.content\\)[^{]*\\{[^}]*align-self: stretch;[^}]*${padding}`));
  // As tall as the box, a prefix or a suffix sits where the box aligns its content.
  expect(box).toMatch(
    new RegExp(`\\.section\\)[^{]*\\{[^}]*align-items: inherit;[^}]*align-self: stretch;[^}]*${padding}`),
  );
});

test("a field's typed text is never clipped from a gradient (the browser draws it unscrolled): it is the flat color", () => {
  expect(css()).toMatch(
    /\.box\[data-field\]\)[^{]*\{[^}]*background-image: none, var\(--box-background-image\);[^}]*-webkit-text-fill-color: currentcolor/,
  );
});

test("where a background clips to a border's dots and dashes, a gradient color's border and section lines are its gradient in every line style", () => {
  const sheet = css().replace(/\s+/g, " ");
  const supported = sheet.split("@supports (background-clip: border-area)").slice(1).join(" ");
  // Elsewhere only a whole line shows the gradient; dotted and dashed ones keep the flat color.
  expect(sheet).toMatch(/transparent calc\(var\(--box-border-gradient-weight\) \* var\(--line-solid\)\)/);
  // The box's flat border hides whole for a gradient color (a flat color's weight is 0%: its native border stays).
  expect(supported).toMatch(
    /:where\(\.box\) \{ border-color: color-mix\(in srgb, transparent var\(--box-border-gradient-weight\), var\(--box-border-color\)\); \}/,
  );
  // Its ring is drawn in the line style, its gradient clipped to the dots and dashes the browser draws along the
  // corners, instead of masked to a whole ring.
  expect(supported).toMatch(
    /:where\(\.box\)::after \{ border-color: color-mix\(in srgb, transparent 100%, transparent\); background: var\(--ring-paint\) border-box; background-clip: border-area; border-style: var\(--line-style\); mask: none; opacity: 1; \}/,
  );
  // The lines between sections take the box's gradient the same way, where it's drawn.
  expect(sheet).toMatch(/--section-border-paint: var\(--box-separator-paint\);/);
  expect(sheet).toMatch(/--section-border-gradient-weight: var\(--box-separator-gradient-weight\);/);
  for (const section of ["prefix", "suffix"])
    expect(supported).toContain(
      `:where(.box) > :where([data-section=${section}]) { border-color: color-mix(in srgb, transparent var(--section-border-gradient-weight), var(--section-border-color)); background: var(--section-border-paint) border-box; background-clip: border-area; }`,
    );
});

test("a box without glass never blurs, even where a component glasses its own background", () => {
  expect(css()).toMatch(/\n\.box\[data-glass=false\] \{\s*-webkit-backdrop-filter: none;\s*backdrop-filter: none/);
});

test("a field is pressable on its whole surface: anywhere outside its control focuses or presses the control", () => {
  const { container, rerender } = render(
    <Box field prefix="€" suffix={<button aria-label="Clear" />}>
      <input aria-label="Price" />
    </Box>,
  );
  const box = container.firstElementChild as HTMLElement;
  fireEvent.click(box.querySelector('[data-section="prefix"]')!);
  expect(document.activeElement).toBe(screen.getByLabelText("Price"));
  (document.activeElement as HTMLElement).blur();
  fireEvent.click(box);
  expect(document.activeElement).toBe(screen.getByLabelText("Price"));
  // A control of its own (the suffix's button) keeps its click.
  (document.activeElement as HTMLElement).blur();
  fireEvent.click(screen.getByLabelText("Clear"));
  expect(document.activeElement).not.toBe(screen.getByLabelText("Price"));
  // A button as the control (a select's) is pressed, and takes the focus as a press on it would, so the keyboard goes
  // on from it (a select's list opened from its chevron closes with Escape).
  const pressed = vi.fn();
  rerender(
    <Box field suffix="▾">
      <button onClick={pressed}>Choose</button>
    </Box>,
  );
  (document.activeElement as HTMLElement).blur();
  fireEvent.click(box.querySelector('[data-section="suffix"]')!);
  expect(pressed).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Choose" }));
  // Its own click handler still runs; a box with no control does nothing more.
  const clicked = vi.fn();
  rerender(
    <Box field onClick={clicked}>
      Nothing
    </Box>,
  );
  fireEvent.click(box);
  expect(clicked).toHaveBeenCalled();
  // A click handler that prevents the default keeps the press its own (a tag input focuses its input, past its tags).
  rerender(
    <Box field onClick={(event: { preventDefault: () => void }) => event.preventDefault()}>
      <input aria-label="Price" />
    </Box>,
  );
  (document.activeElement as HTMLElement).blur();
  fireEvent.click(box);
  expect(document.activeElement).not.toBe(screen.getByLabelText("Price"));
});

test("a field focused by a pointer is marked, so its ring shows only for the keyboard; leaving it clears the mark", () => {
  const focused = vi.fn();
  const blurred = vi.fn();
  render(
    <>
      <Box field suffix={<button aria-label="Clear" />} onFocus={focused} onBlur={blurred}>
        <input aria-label="Name" />
      </Box>
      <button>Elsewhere</button>
    </>,
  );
  const input = screen.getByLabelText("Name");
  const box = input.closest("[data-field]")!;
  // A click (a pointer pressed first) focuses it: marked.
  fireEvent.pointerDown(input);
  fireEvent.focus(input);
  expect(box.hasAttribute("data-pointer-focus")).toBe(true);
  // Typing keeps the mark: the focus came from the pointer.
  fireEvent.keyDown(input, { key: "a" });
  expect(box.hasAttribute("data-pointer-focus")).toBe(true);
  // Moving inside the field (to its own button) keeps the field, and the keyboard's move unmarks it.
  fireEvent.blur(input, { relatedTarget: screen.getByLabelText("Clear") });
  expect(box.hasAttribute("data-pointer-focus")).toBe(true);
  fireEvent.keyDown(input, { key: "Tab" });
  fireEvent.focus(screen.getByLabelText("Clear"));
  expect(box.hasAttribute("data-pointer-focus")).toBe(false);
  // Leaving the field clears it; the keyboard coming back finds it unmarked.
  fireEvent.pointerDown(input);
  fireEvent.focus(input);
  fireEvent.blur(input, { relatedTarget: screen.getByText("Elsewhere") });
  expect(box.hasAttribute("data-pointer-focus")).toBe(false);
  fireEvent.keyDown(document.body, { key: "Tab" });
  fireEvent.focus(input);
  expect(box.hasAttribute("data-pointer-focus")).toBe(false);
  fireEvent.blur(input);
  expect(box.hasAttribute("data-pointer-focus")).toBe(false);
  // The caller's own handlers still run.
  expect(focused).toHaveBeenCalled();
  expect(blurred).toHaveBeenCalled();
});

/** Lays a section out at a rectangle (happy-dom has no layout). */
const place = (element: Element, left: number, top: number, right: number, bottom: number) => {
  element.getBoundingClientRect = () =>
    ({ left, top, right, bottom, x: left, y: top, width: right - left, height: bottom - top }) as DOMRect;
};

test("a click on the box itself goes to the control of the section under the pointer, along any direction", () => {
  const decrease = vi.fn();
  const increase = vi.fn();
  const { container } = render(
    <Box
      field
      prefix={<button aria-label="Fewer" onClick={decrease} />}
      suffix={<button aria-label="More" onClick={increase} />}
    >
      <input aria-label="Amount" />
    </Box>,
  );
  const box = container.firstElementChild as HTMLElement;
  const [prefix, content, suffix] = [...box.children];
  // Left to right: 0–32, 32–100, 100–132, inside a one-pixel border.
  place(prefix!, 1, 1, 32, 31);
  place(content!, 32, 1, 100, 31);
  place(suffix!, 100, 1, 131, 31);
  // On the border beside the suffix, and above it.
  fireEvent.click(box, { clientX: 131.5, clientY: 16 });
  expect(increase).toHaveBeenCalledTimes(1);
  fireEvent.click(box, { clientX: 110, clientY: 0.5 });
  expect(increase).toHaveBeenCalledTimes(2);
  fireEvent.click(box, { clientX: 0.5, clientY: 16 });
  expect(decrease).toHaveBeenCalledTimes(1);
  fireEvent.click(box, { clientX: 60, clientY: 31.5 });
  expect(document.activeElement).toBe(screen.getByLabelText("Amount"));
  // Top to bottom: the prefix above, the suffix below.
  place(prefix!, 1, 1, 99, 32);
  place(content!, 1, 32, 99, 64);
  place(suffix!, 1, 64, 99, 95);
  fireEvent.click(box, { clientX: 50, clientY: 95.5 });
  expect(increase).toHaveBeenCalledTimes(3);
  // A spot inside a section but outside its control (its padding) presses the section's control too.
  fireEvent.click(prefix!);
  expect(decrease).toHaveBeenCalledTimes(2);
});

test("a section without a control of its own (an icon, a sign) leaves the click to the content's control", () => {
  const { container } = render(
    <Box field prefix="€" suffix={<svg role="img" aria-label="Euro" />}>
      <input aria-label="Price" />
    </Box>,
  );
  const box = container.firstElementChild as HTMLElement;
  const [prefix, content, suffix] = [...box.children];
  place(prefix!, 1, 1, 32, 31);
  place(content!, 32, 1, 100, 31);
  place(suffix!, 100, 1, 131, 31);
  fireEvent.click(box, { clientX: 131.5, clientY: 16 });
  expect(document.activeElement).toBe(screen.getByLabelText("Price"));
});

test("loading fades the content out (the spinner fades in), and back the same way", () => {
  expect(css()).toMatch(/\.content\)[^{]*\{[^}]*transition: opacity var\(--quick-duration\) var\(--easing\)/);
});

import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { partProperties } from "@sharadox/graphical-user-interface-web-library/box";

test("the box is the base every piece builds on: every base property reaches it", () => {
  buildsOnBox(
    (base) => <Box {...base}>Content</Box>,
    (container) => container.querySelector("[data-section='content']")?.parentElement ?? container.firstElementChild!,
  );
});

test("a part takes its piece's look (color, color style, corner, line, size, glass), then its own properties win", () => {
  expect(
    partProperties(
      {
        variant: "filled",
        color: "red",
        colorStyle: "black",
        corner: "circle",
        line: "dashed",
        size: 48,
        glass: false,
        gap: 8,
      },
      { color: "blue", padding: 4 },
    ),
  ).toEqual({
    color: "blue",
    colorStyle: "black",
    corner: "circle",
    line: "dashed",
    size: 48,
    glass: false,
    padding: 4,
  });
  expect(partProperties({}, undefined)).toEqual({});
});

import { insideLook, insidePartProperties, isFilled } from "@sharadox/graphical-user-interface-web-library/box";

test("a variant is filled for every width or at any breakpoint", () => {
  expect(isFilled("filled")).toBe(true);
  expect(isFilled({ base: "outlined", 960: "filled" })).toBe(true);
  expect(isFilled({ base: "filled" })).toBe(true);
  expect(isFilled("outlined")).toBe(false);
  expect(isFilled({ base: "outlined", 960: "transparent" })).toBe(false);
  expect(isFilled(undefined)).toBe(false);
});

test("a part drawn on its piece takes the text on a filled piece's fill (color inherit), else the piece's color", () => {
  // On a filled piece (at any breakpoint: inherit follows the piece's look at each), the text on its fill.
  expect(insidePartProperties({ variant: "filled", color: "red", size: 48 }, { padding: 4 })).toEqual({
    color: "inherit",
    size: 48,
    padding: 4,
  });
  expect(insidePartProperties({ variant: { base: "outlined", 960: "filled" } }, undefined)).toEqual({
    color: "inherit",
  });
  // A color of the part's own wins.
  expect(insidePartProperties({ variant: "filled", color: "red" }, { color: "blue" })).toEqual({ color: "blue" });
  // On any other piece, like any part.
  expect(insidePartProperties({ variant: "outlined", color: "red" }, undefined)).toEqual({ color: "red" });
  expect(insidePartProperties({}, undefined)).toEqual({});
  // The look itself, for parts drawn some other way.
  expect(insideLook({ variant: "filled", color: "red", gap: 8 })).toEqual({
    variant: "filled",
    color: "inherit",
    gap: 8,
  });
  expect(insideLook({ variant: "outlined", color: "red" })).toEqual({ variant: "outlined", color: "red" });
});

test("a click outside a rounded corner misses the box: its content and sections leave the pointer to it, only controls inside take it", () => {
  const sheet = compile(join(process.cwd(), "source/box/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  // The box's own hit area follows its corners; its rectangular children would take clicks beyond the curve.
  expect(sheet).toMatch(/\.box\[data-interactive\]\) > :where\(\.content, \.section\) \{\s*pointer-events: none;/);
  expect(sheet).toMatch(
    /\.box\[data-interactive\]\) > :where\(\.content, \.section\) :where\(input, textarea, select, button, a\[href\], label, \[role\], \[tabindex\]\) \{\s*pointer-events: auto;/,
  );
});

import { ownProperties } from "@sharadox/graphical-user-interface-web-library/box";

test("a piece's own handlers join the caller's: the caller's runs first, and the piece's unless it was prevented", () => {
  const calls: string[] = [];
  const merged = ownProperties(
    { onClick: () => calls.push("caller"), onFocus: () => calls.push("caller focus"), title: "passed" },
    { onClick: () => calls.push("own"), onKeyDown: () => calls.push("own key"), role: "tab" },
  );
  expect(merged.title).toBe("passed");
  expect(merged.role).toBe("tab");
  (merged.onClick as (event: { defaultPrevented: boolean }) => void)({ defaultPrevented: false });
  (merged.onFocus as () => void)();
  (merged.onKeyDown as () => void)();
  expect(calls).toEqual(["caller", "own", "caller focus", "own key"]);
  calls.length = 0;
  const prevented = ownProperties(
    { onClick: (event: { preventDefault: () => void }) => event.preventDefault() },
    { onClick: () => calls.push("own") },
  );
  const event: { defaultPrevented: boolean; preventDefault: () => void } = {
    defaultPrevented: false,
    preventDefault: () => (event.defaultPrevented = true),
  };
  (prevented.onClick as (event: unknown) => void)(event);
  expect(calls).toEqual([]);
});

test("a box holding nothing passes no children, so it can be a void element (an hr, an img)", () => {
  const { container } = render(<Box as="hr" color="red" />);
  expect(container.firstElementChild!.tagName).toBe("HR");
  expect(container.firstElementChild!.getAttribute("data-color")).toBe("red");
});

test("a void element can't hold its glow: it glows outside, behind it", () => {
  const { container } = render(<Box as="hr" glow={{ boundary: "inside" }} />);
  expect(container.querySelector("hr")!.getAttribute("data-glow-boundary")).toBe("outside");
  expect(container.querySelector("hr + [data-glow]")).not.toBeNull();
});

import { defined } from "@sharadox/graphical-user-interface-web-library/box";

test("defined copies the properties without the ones set to undefined", () => {
  const properties = { color: undefined, corner: "circle", size: 0, glass: false, title: null };
  const copy = defined(properties);
  expect(copy).toEqual({ corner: "circle", size: 0, glass: false, title: null });
  expect("color" in copy).toBe(false);
  expect(copy).not.toBe(properties);
  expect("color" in properties).toBe(true);
});

test("an undefined property keeps a box's default where the caller's props are spread over it", () => {
  const forwarded: { color?: string } = { color: undefined };
  const { container } = render(<Box variant="filled" color="index" {...defined(forwarded)} />);
  expect(container.firstElementChild!.getAttribute("data-color")).toBe("index");
});

test("an undefined part property doesn't wipe what the part inherits", () => {
  expect(partProperties({ color: "blue", corner: "circle" }, { color: undefined, size: 48 })).toEqual({
    color: "blue",
    corner: "circle",
    size: 48,
  });
  expect("color" in partProperties({}, { color: undefined })).toBe(false);
});

test("an undefined caller property is dropped by ownProperties; the piece's own undefined stays its choice", () => {
  const merged = ownProperties({ color: undefined, corner: "square" }, { role: "tab", "aria-current": undefined });
  expect("color" in merged).toBe(false);
  expect(merged.corner).toBe("square");
  expect("aria-current" in merged).toBe(true);
});

test("a box's line height is a factor, so a heading inside follows its own text size", () => {
  const sheet = compile(join(process.cwd(), "source/box/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.box\) \{[^}]*line-height: var\(--line-height\);/);
});

test("icons inside a box take its icon paint, as its text does: a gradient color's gradient, else the flat color", () => {
  const box = css();
  // Handed down like its other values, to the icons in it (a plain box inside sets its own again, like its text's).
  expect(box).toMatch(/:where\(\.box\) \{[^}]*--icon-paint: var\(--box-icon-paint\);/);
  // What is drawn in the current color (every icon) is drawn in that paint instead.
  expect(box).toMatch(
    /:where\(\.box\) :where\(svg\[fill=currentColor\]\) \{\s*fill: var\(--icon-paint, currentcolor\);/,
  );
});

test("opaque transparency mirrors the see-through alphas the box's background uses, off by default", () => {
  const { container } = render(
    <>
      <Box variant="transparent">Plain</Box>
      <Box variant="transparent" opaqueTransparency>
        Opaque
      </Box>
      <Box variant="outlined" opaqueTransparency={false}>
        Off
      </Box>
    </>,
  );
  const [plain, opaque, off] = [...container.children];
  expect(plain!.hasAttribute("data-opaque-transparency")).toBe(false);
  expect(opaque!.getAttribute("data-opaque-transparency")).toBe("");
  // The variant stays the one given: only its alphas turn.
  expect(opaque!.getAttribute("data-variant")).toBe("transparent");
  expect(off!.hasAttribute("data-opaque-transparency")).toBe(false);
});
