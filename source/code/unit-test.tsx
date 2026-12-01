// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Code } from "@sharadox/graphical-user-interface-web-library/code";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

const SOURCE = "const answer = 42;\n// done\n";

test("a block of code by default: an outlined index medium figure, its lines in pre > code, highlighted", () => {
  const { container } = render(<Code language="ts">{SOURCE}</Code>);
  const figure = container.firstElementChild!;
  expect(figure.tagName).toBe("FIGURE");
  expect(figure.getAttribute("data-variant")).toBe("outlined");
  expect(figure.getAttribute("data-color")).toBe("index");
  expect(figure.getAttribute("data-size")).toBe("medium");
  expect(figure.getAttribute("data-direction")).toBe("top-to-bottom");
  const pre = figure.querySelector("pre")!;
  expect(pre.getAttribute("data-text-align")).toBe("start");
  // A box that scrolls on its own takes the keyboard's focus, so it scrolls with the keys too.
  expect(pre.getAttribute("tabindex")).toBe("0");
  const code = pre.querySelector("code")!;
  expect(code.getAttribute("data-language")).toBe("typescript");
  // Its words exactly, line breaks included (the final one makes no empty line).
  expect(code.textContent).toBe("const answer = 42;\n// done");
  const lines = code.querySelectorAll(":scope > [data-line]");
  expect(lines).toHaveLength(2);
  expect(lines[0]!.querySelector('[data-token="keyword"]')!.textContent).toBe("const");
  expect(lines[0]!.querySelector('[data-token="number"]')!.textContent).toBe("42");
  expect(lines[1]!.querySelector('[data-token="comment"]')!.textContent).toBe("// done");
  // Neither a header nor numbers unless asked.
  expect(figure.querySelector("[data-code-header]")).toBeNull();
  expect(code.hasAttribute("data-line-numbers")).toBe(false);
});

test("no language: the words alone, unless asked to detect it", () => {
  const { container, rerender } = render(<Code>{'{ "a": 1 }'}</Code>);
  expect(container.querySelector("[data-token]")).toBeNull();
  expect(container.querySelector("code")!.hasAttribute("data-language")).toBe(false);
  rerender(<Code detect>{'{\n  "name": "Ana",\n  "age": 30\n}'}</Code>);
  expect(container.querySelector("code")!.getAttribute("data-language")).toBe("json");
  expect(container.querySelector("[data-token]")).not.toBeNull();
});

test("line numbers: drawn by the style sheet (never copied), as wide as the last number", () => {
  const source = Array.from({ length: 12 }, (_, index) => `line ${index}`).join("\n");
  const { container } = render(<Code lineNumbers>{source}</Code>);
  const code = container.querySelector("code")!;
  expect(code.hasAttribute("data-line-numbers")).toBe(true);
  expect(code.getAttribute("style")).toContain("--code-number-width: 2ch");
  expect(code.textContent).toBe(source);
});

test("a title (a file name) in a caption above, naming the code; a label wins", () => {
  const { container, rerender } = render(<Code title="index.ts">{SOURCE}</Code>);
  const header = container.querySelector("[data-code-header]")!;
  expect(header.tagName).toBe("FIGCAPTION");
  expect(header.textContent).toBe("index.ts");
  expect(header.getAttribute("data-justify")).toBe("space-between");
  expect(container.querySelector("pre")!.getAttribute("aria-label")).toBe("index.ts");
  rerender(
    <Code title="index.ts" label="The answer">
      {SOURCE}
    </Code>,
  );
  expect(container.querySelector("pre")!.getAttribute("aria-label")).toBe("The answer");
  rerender(<Code label="The answer">{SOURCE}</Code>);
  expect(container.querySelector("pre")!.getAttribute("aria-label")).toBe("The answer");
});

test("copyable: a copy button in the header copies the code as it was given", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  const { container } = render(
    <Code copyable copyLabel="Copy" copiedLabel="Copied.">
      {SOURCE}
    </Code>,
  );
  // Without a title, no header: the button floats over the code at its top end corner, so the lines (and their
  // scrollbar) run from one edge of the piece to the other.
  expect(container.querySelector("[data-code-header]")).toBeNull();
  const figure = container.querySelector("figure")!;
  expect(figure.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(figure.getAttribute("data-align")).toBe("stretch");
  const button = screen.getByRole("button", { name: "Copy" });
  expect(button.parentElement).toBe(figure);
  expect(button.previousElementSibling!.tagName).toBe("PRE");
  expect(button.getAttribute("data-variant")).toBe("transparent");
  // There, only its icon (its words are its name), floating like every floating piece: on the page's background color
  // with opaque transparency, so a long first line scrolling under it never shows through.
  expect(button.hasAttribute("data-square")).toBe(true);
  expect(button.getAttribute("data-background-color")).toBe("background");
  expect(button.getAttribute("data-opaque-transparency")).toBe("");
  const css = compiledStyle("code");
  // Absolutely placed in the corner, the standard gap (8) from both edges.
  expect(css).toMatch(
    /:where\(\.corner\) \{\s*position: absolute;\s*inset-block-start: var\(--scale-8\);\s*inset-inline-end: var\(--scale-8\);/,
  );
  expect(css).not.toMatch(/\.corner\) \{[^}]*(flex|margin)/);
  // The lines fill the piece and keep clear of it: room at their end as wide as the button and its gaps, so no code is
  // ever hidden under it (scrolled to the end, or wrapped).
  const pre = container.querySelector("pre")!;
  expect(pre.hasAttribute("data-copy-corner")).toBe(true);
  expect(css).toMatch(
    /\.block\[data-copy-corner\] \{\s*padding-inline-end: calc\(var\(--box-padding\) \+ var\(--current-minimum-size\) \+ 2 \* var\(--scale-8\)\);/,
  );
  expect(css).not.toMatch(/\.figure\) > :where\(\.block\)/);
  await act(async () => fireEvent.click(button));
  expect(writeText).toHaveBeenCalledWith(SOURCE);
  // With a title, in the header after it.
  render(
    <Code copyable copyLabel="Copy" copiedLabel="Copied." title="a.ts">
      {SOURCE}
    </Code>,
  );
  const header = document.querySelectorAll("[data-code-header]")[0]!;
  expect(header.querySelector("button")).not.toBeNull();
  expect(document.querySelectorAll("pre")[1]!.hasAttribute("data-copy-corner")).toBe(false);
});

test("its scrollbar is cut by its corners: the piece clips what scrolls inside it, its focus ring on the piece", () => {
  const css = compiledStyle("code");
  // The lines scroll inside the piece, whose outline (and its corners) clips them and their scrollbar; the scrollbar
  // itself stays square.
  expect(css).toMatch(/:where\(\.figure\) \{[^}]*overflow: clip;/);
  // Clipped there, the lines' own focus ring moves to the piece, outside its edge.
  expect(css).toMatch(
    /:where\(\.figure\):has\(> \.block:focus-visible\) \{\s*outline: var\(--focus-thickness\) solid var\(--focus-color\);\s*outline-offset: var\(--focus-offset\);/,
  );
  expect(css).toMatch(/:where\(\.block\):focus-visible \{\s*outline: none;/);
});

test("long lines scroll sideways, or wrap when asked (then nothing scrolls, so no focus)", () => {
  const { container } = render(<Code wrapLines>{SOURCE}</Code>);
  const pre = container.querySelector("pre")!;
  expect(pre.hasAttribute("data-wrap-lines")).toBe(true);
  expect(pre.hasAttribute("tabindex")).toBe(false);
});

test("inline: code in running text, highlighted, with a small copy button after it when copyable", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  const { container, rerender } = render(
    <p>
      Write{" "}
      <Code inline language="js">
        {"let x = 1;"}
      </Code>
    </p>,
  );
  const code = container.querySelector("code")!;
  expect(code.parentElement!.tagName).toBe("P");
  expect(code.getAttribute("data-text-kind")).toBe("code");
  expect(code.getAttribute("data-language")).toBe("javascript");
  expect(code.querySelector('[data-token="keyword"]')!.textContent).toBe("let");
  expect(code.textContent).toBe("let x = 1;");
  expect(container.querySelector("figure, pre")).toBeNull();
  rerender(
    <Code inline copyable copyLabel="Copy" copiedLabel="Copied.">
      {"a\nb"}
    </Code>,
  );
  const button = screen.getByRole("button", { name: "Copy" });
  expect(button.closest('[data-section="suffix"]')).not.toBeNull();
  expect(button.getAttribute("data-size")).toBe("small");
  expect(button.getAttribute("data-variant")).toBe("transparent");
  expect(container.querySelector('[data-section="content"]')!.textContent).toBe("a\nb");
  await act(async () => fireEvent.click(button));
  expect(writeText).toHaveBeenCalledWith("a\nb");
});

test("it builds on Box: the code (block or inline) and each part take every base property", () => {
  buildsOnBox(
    (base) => <Code {...base}>{SOURCE}</Code>,
    (container) => container.querySelector("[data-code]")!,
  );
  buildsOnBox(
    (base) => (
      <Code inline {...base}>
        {SOURCE}
      </Code>
    ),
    (container) => container.querySelector("[data-code]")!,
  );
  buildsOnBox(
    (base) => (
      <Code title="a.ts" header={base}>
        {SOURCE}
      </Code>
    ),
    (container) => container.querySelector("[data-code-header]")!,
  );
  buildsOnBox(
    (base) => <Code block={base}>{SOURCE}</Code>,
    (container) => container.querySelector("[data-code-block]")!,
    { as: "div" },
  );
  buildsOnBox(
    (base) => (
      <Code copyable copyLabel="Copy" copiedLabel="Copied." copyButton={base}>
        {SOURCE}
      </Code>
    ),
    (container) => container.querySelector("button")!,
    { without: ["as", "icon"] },
  );
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(
    <Code variant={undefined} color={undefined} size={undefined}>
      {SOURCE}
    </Code>,
  );
  const figure = container.firstElementChild!;
  expect(figure.getAttribute("data-variant")).toBe("outlined");
  expect(figure.getAttribute("data-color")).toBe("index");
  expect(figure.getAttribute("data-size")).toBe("medium");
});

test("its parts wear its look; on a fill, its text's color", () => {
  const { container } = render(
    <Code variant="filled" color="red" corner="circle" title="a.ts">
      {SOURCE}
    </Code>,
  );
  for (const part of ["[data-code-header]", "[data-code-block]"]) {
    const box = container.querySelector(part)!;
    expect(box.getAttribute("data-color")).toBe("inherit");
    expect(box.getAttribute("data-style-corner")).toBe("circle");
  }
});

test("it is enabled by default (nothing presses it); a set state stays", () => {
  followsThePointer(
    (base) => <Code {...base}>{SOURCE}</Code>,
    (container) => container.firstElementChild!,
  );
});

test("its look: monospace, scrolling or wrapping lines, numbers from a counter, tokens in the palette or the fill's text", () => {
  const sheet = compiledStyle("code");
  expect(sheet).toMatch(/\.block[^{]*\{[^}]*font-family: var\(--monospace-font-family\)/);
  expect(sheet).toMatch(/\.block[^{]*\{[^}]*overflow-x: auto/);
  expect(sheet).toMatch(/\.block\[data-wrap-lines\][^{]*\{[^}]*white-space: pre-wrap/);
  expect(sheet).toMatch(/\[data-line-numbers\][^{]*\{[^}]*counter-reset: code-line/);
  expect(sheet).toMatch(/\[data-line\]\)::before \{[^}]*content: counter\(code-line\)/);
  // The code says whether it is filled; its tokens take the palette's colors, or on a fill its text at an opacity.
  expect(sheet).toMatch(/\.code[^{]*\{[^}]*--code-on-fill: var\(--box-on-fill\)/);
  expect(sheet).toMatch(
    /\[data-token~=keyword\][^{]*\{[^}]*color: color-mix\(in srgb, var\(--code-keyword-color\) calc\(\(1 - var\(--code-on-fill, 0\)\) \* 100%\), color-mix\(in srgb, currentcolor 100%, transparent\)\)/,
  );
  expect(sheet).toMatch(/\[data-token~=comment\][^{]*\{[^}]*currentcolor 60%/);
  expect(sheet).toMatch(/\[data-token~=string\][^{]*\{[^}]*currentcolor 80%/);
});

test("the line under its header is never curved, whatever corner it is given: only outlines follow the corner style", () => {
  // While it has no variant of its own (no outline), a plain rule beats the box's own corners.
  expect(compiledStyle("code")).toMatch(/\.header:not\(\[data-variant\]\) \{\s*border-radius: 0;/);
});

test("a block's lines are 1.75 apart (empty ones too); inline code keeps the running text's", () => {
  expect(compiledStyle("code")).toMatch(/:where\(\.block\) \{[^}]*--line-height: 1\.75;/);
  expect(compiledStyle("code")).not.toMatch(/\.code \{[^}]*line-height/);
});
