import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { TEXT_KINDS, Text } from "@sharadox/graphical-user-interface-web-library/text";
import type { TextKind } from "@sharadox/graphical-user-interface-web-library/text/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

const EXPECTED_ELEMENTS: Record<Exclude<TextKind, "heading">, string> = {
  title: "H1",
  "heading-1": "H1",
  "heading-2": "H2",
  "heading-3": "H3",
  "heading-4": "H4",
  "heading-5": "H5",
  "heading-6": "H6",
  subtitle: "P",
  lead: "P",
  paragraph: "P",
  label: "SPAN",
  caption: "P",
  quote: "BLOCKQUOTE",
  address: "ADDRESS",
  text: "SPAN",
  emphasis: "EM",
  strong: "STRONG",
  "inline-quote": "Q",
  citation: "CITE",
  definition: "DFN",
  abbreviation: "ABBR",
  time: "TIME",
  code: "CODE",
  keyboard: "KBD",
  sample: "SAMP",
  variable: "VAR",
  mark: "MARK",
  deleted: "DEL",
  inserted: "INS",
  "small-print": "SMALL",
  subscript: "SUB",
  superscript: "SUP",
};

test("each kind of text is drawn in the element that means it", () => {
  for (const [kind, tag] of Object.entries(EXPECTED_ELEMENTS)) {
    const { container } = render(<Text kind={kind as TextKind}>Words</Text>);
    const text = container.firstElementChild!;
    expect(text.tagName, kind).toBe(tag);
    expect(text.getAttribute("data-text-kind")).toBe(kind);
    expect(text.textContent).toBe("Words");
    cleanup();
  }
  expect(Object.keys(TEXT_KINDS).sort()).toEqual([...Object.keys(EXPECTED_ELEMENTS), "heading"].sort());
});

test("a paragraph by default: inline variant (no border, no padding), index, medium", () => {
  const { container } = render(<Text>Hello.</Text>);
  const text = container.firstElementChild!;
  expect(text.tagName).toBe("P");
  expect(text.getAttribute("data-text-kind")).toBe("paragraph");
  expect(text.getAttribute("data-variant")).toBe("inline");
  expect(text.getAttribute("data-color")).toBe("index");
  expect(text.getAttribute("data-size")).toBe("medium");
  expect(text.getAttribute("data-flow")).toBe("block");
});

test("text in running text follows the text around it: its color (inherit) and its size", () => {
  const { container } = render(<Text kind="strong">Now</Text>);
  const text = container.firstElementChild!;
  expect(text.getAttribute("data-color")).toBe("inherit");
  expect(text.hasAttribute("data-size")).toBe(false);
  expect(text.getAttribute("data-flow")).toBe("inline");
  expect(text.className).toMatch("relative");
  cleanup();
  const { container: sized } = render(
    <Text kind="strong" size="large">
      Now
    </Text>,
  );
  expect(sized.firstElementChild!.getAttribute("data-size")).toBe("large");
  expect(sized.firstElementChild!.className).not.toMatch("relative");
});

test("a heading takes its level (2 by default)", () => {
  const { container, rerender } = render(<Text kind="heading">Title</Text>);
  expect(container.firstElementChild!.tagName).toBe("H2");
  expect(container.firstElementChild!.getAttribute("data-text-kind")).toBe("heading-2");
  rerender(
    <Text kind="heading" level={4}>
      Title
    </Text>,
  );
  expect(container.firstElementChild!.tagName).toBe("H4");
  expect(container.firstElementChild!.getAttribute("data-text-kind")).toBe("heading-4");
});

test("a label labels its control with htmlFor (a label element), otherwise it is a span", () => {
  const { container, rerender } = render(
    <Text kind="label" htmlFor="email">
      Email
    </Text>,
  );
  const label = container.firstElementChild!;
  expect(label.tagName).toBe("LABEL");
  expect(label.getAttribute("for")).toBe("email");
  expect(label.hasAttribute("data-pressable")).toBe(true);
  rerender(<Text kind="label">Email</Text>);
  expect(container.firstElementChild!.tagName).toBe("SPAN");
});

test("the element can be chosen: as wins over the kind's", () => {
  const { container } = render(
    <Text kind="caption" as="figcaption">
      A photo.
    </Text>,
  );
  expect(container.firstElementChild!.tagName).toBe("FIGCAPTION");
  expect(container.firstElementChild!.getAttribute("data-text-kind")).toBe("caption");
});

test("a time, a quote's source and an abbreviation's meaning reach their element", () => {
  const { container } = render(
    <>
      <Text kind="time" dateTime="2026-11-30">
        Today
      </Text>
      <Text kind="quote" cite="https://example.com">
        Words.
      </Text>
      <Text kind="abbreviation" title="HyperText Markup Language">
        HTML
      </Text>
    </>,
  );
  expect(container.querySelector("time")!.getAttribute("datetime")).toBe("2026-11-30");
  expect(container.querySelector("blockquote")!.getAttribute("cite")).toBe("https://example.com");
  expect(container.querySelector("abbr")!.getAttribute("title")).toBe("HyperText Markup Language");
});

test("it builds on Box: every base property reaches it and wins over its defaults, in text and in running text", () => {
  for (const kind of ["paragraph", "emphasis", "code"] as const)
    buildsOnBox(
      (base) => (
        <Text kind={kind} {...base}>
          Words
        </Text>
      ),
      (container) => container.querySelector("[data-text-kind]")!,
    );
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(
    <Text color={undefined} variant={undefined} size={undefined} as={undefined}>
      Words
    </Text>,
  );
  const text = container.firstElementChild!;
  expect(text.tagName).toBe("P");
  expect(text.getAttribute("data-color")).toBe("index");
  expect(text.getAttribute("data-variant")).toBe("inline");
  expect(text.getAttribute("data-size")).toBe("medium");
});

test("it is enabled by default (nothing presses it), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <Text {...base}>Words</Text>,
    (container) => container.firstElementChild!,
  );
});

test("it follows its container's text alignment until one is given", () => {
  const { container, rerender } = render(<Text>Words</Text>);
  expect(container.firstElementChild!.className).toMatch("follows-alignment");
  rerender(<Text textAlign="center">Words</Text>);
  expect(container.firstElementChild!.className).not.toMatch("follows-alignment");
  expect(container.firstElementChild!.getAttribute("data-text-align")).toBe("center");
});

test("code, keys, samples, highlights and quotes keep their padding until one is given", () => {
  for (const kind of ["code", "keyboard", "sample", "mark", "quote"] as const) {
    const { container, rerender } = render(<Text kind={kind}>x</Text>);
    expect(container.firstElementChild!.className, kind).toMatch("padded");
    rerender(
      <Text kind={kind} padding={8}>
        x
      </Text>,
    );
    expect(container.firstElementChild!.className).not.toMatch("padded");
    cleanup();
  }
  const { container } = render(<Text kind="emphasis">x</Text>);
  expect(container.firstElementChild!.className).not.toMatch("padded");
});

test("code, keys, samples and highlights sit on their color's 15% tint until no background is asked for", () => {
  for (const kind of ["code", "keyboard", "sample", "mark"] as const) {
    const { container } = render(<Text kind={kind}>x</Text>);
    expect(container.firstElementChild!.hasAttribute("data-background"), kind).toBe(false);
    expect(container.firstElementChild!.getAttribute("data-tinted"), kind).toBe("");
    cleanup();
  }
  const { container } = render(
    <Text kind="code" background="none">
      x
    </Text>,
  );
  expect(container.firstElementChild!.getAttribute("data-background")).toBe("none");
  cleanup();
  const { container: plain } = render(<Text>x</Text>);
  expect(plain.firstElementChild!.hasAttribute("data-background")).toBe(false);
});

test("each kind's look: sizes from the piece's size (running text from the text around it), titles in the title color", () => {
  const sheet = compiledStyle("text");
  // Text keeps its flow: block kinds are blocks, running text is inline; with sections, flex again.
  expect(sheet).toMatch(/\.text\[data-flow=block\][^{]*\{[^}]*display: block/);
  expect(sheet).toMatch(/\.text\[data-flow=inline\][^{]*\{[^}]*display: inline;/);
  expect(sheet).toMatch(/\.text\[data-flow=block\]:has\(> \[data-section\]\)[^{]*\{[^}]*display: flex/);
  expect(sheet).toMatch(/\.text\[data-flow=inline\]:has\(> \[data-section\]\)[^{]*\{[^}]*display: inline-flex/);
  expect(sheet).toMatch(/\.text > \[data-section=content\] \{[^}]*display: block/);
  expect(fontSizes(sheet, ".text")).toContain("calc(var(--current-font-size) * var(--text-scale))");
  expect(fontSizes(sheet, ".relative")).toContain("calc(1em * var(--text-scale))");
  expect(sheet).toMatch(/\.follows-alignment \{[^}]*text-align: inherit/);
  for (const kind of ["title", "heading-1", "heading-6", "strong"])
    expect(sheet).toMatch(new RegExp(`\\[data-text-kind=${kind}\\][^{]*\\{[^}]*color: var\\(--title-color`));
  expect(sheet).toMatch(/\[data-text-kind=title\][^{]*\{[^}]*--text-scale: 2\.25/);
  expect(sheet).toMatch(/\[data-text-kind=code\][^{]*\{[^}]*font-family: var\(--monospace-font-family\)/);
  expect(sheet).toMatch(/\[data-text-kind=deleted\][^{]*\{[^}]*text-decoration: line-through/);
  expect(sheet).toMatch(/\[data-text-kind=emphasis\][^{]*\{[^}]*font-style: italic/);
  expect(sheet).toMatch(
    /\.text\[data-tinted\]:not\(\[data-background=none\]\)[^{]*\{[^}]*background-color: var\(--current-transparent-color\)/,
  );
  expect(sheet).toMatch(/\[data-text-kind=quote\][^{]*\{[^}]*border-inline-start/);
  // A mark highlights with its color's highlight: its 15% tint, the brand's for index.
  expect(sheet).toMatch(
    /\.text\[data-text-kind=mark\]\[data-tinted\]:not\(\[data-background=none\]\)[^{]*\{[^}]*background-color: var\(--current-highlight-color\)/,
  );
});

test("a quote's line is never curved, whatever corner it is given: only outlines follow the corner style", () => {
  const sheet = compiledStyle("text");
  // While it draws its line (the inline variant, its default), a plain rule beats the box's own corners.
  expect(sheet).toMatch(/\.text\[data-text-kind=quote\]\[data-variant=inline\] \{\s*border-radius: 0;/);
  const { container } = render(
    <Text kind="quote" corner="circle">
      Words
    </Text>,
  );
  const quote = container.firstElementChild!;
  expect([quote.getAttribute("data-text-kind"), quote.getAttribute("data-variant")]).toEqual(["quote", "inline"]);
  expect(quote.className).toMatch("text");
});
