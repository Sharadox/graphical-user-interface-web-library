import { expect, test } from "vitest";
import {
  CODE_LANGUAGES,
  highlightCode,
  parseHighlight,
  splitLines,
} from "@sharadox/graphical-user-interface-web-library/code-highlight";
import type { CodeToken } from "@sharadox/graphical-user-interface-web-library/code-highlight/type";

/** Every token's name and words, flattened, to look for one. */
const flat = (tokens: CodeToken[]): Array<[string, string]> =>
  tokens.flatMap((token) =>
    typeof token === "string" ? [] : [[token.token, text(token.children)] as [string, string], ...flat(token.children)],
  );
const text = (tokens: CodeToken[]): string =>
  tokens.map((token) => (typeof token === "string" ? token : text(token.children))).join("");

test("TypeScript, highlighted into tokens, line by line, the words unchanged", () => {
  const { language, lines } = highlightCode("const answer: number = 42; // the answer\nclass Box {}", {
    language: "ts",
  });
  expect(language).toBe("typescript");
  expect(lines).toHaveLength(2);
  expect(text(lines[0]!)).toBe("const answer: number = 42; // the answer");
  expect(flat(lines[0]!)).toEqual(
    expect.arrayContaining([
      ["keyword", "const"],
      ["built_in", "number"],
      ["number", "42"],
      ["comment", "// the answer"],
    ]),
  );
  // A dotted scope ("title.class") becomes its words.
  expect(flat(lines[1]!)).toEqual(expect.arrayContaining([["title class", "Box"]]));
});

test("a token over several lines is cut at each line and carried on to the next", () => {
  const { lines } = highlightCode("/* one\ntwo */\nconst x = 1;", { language: "javascript" });
  expect(lines).toHaveLength(3);
  expect(flat(lines[0]!)).toEqual([["comment", "/* one"]]);
  expect(flat(lines[1]!)).toEqual([["comment", "two */"]]);
  expect(text(lines[2]!)).toBe("const x = 1;");
});

test("characters HTML escapes come back as they were", () => {
  const source = `if (a < b && c > d) say("it's");`;
  const { lines } = highlightCode(source, { language: "js" });
  expect(text(lines[0]!)).toBe(source);
});

test("no language, or one it doesn't know: the words alone, line by line", () => {
  expect(highlightCode("a < b\nc")).toEqual({ lines: [["a < b"], ["c"]] });
  expect(highlightCode("x", { language: "klingon" })).toEqual({ lines: [["x"]] });
});

test("one final line break makes no empty line; empty code is one empty line", () => {
  expect(highlightCode("a\n").lines).toEqual([["a"]]);
  expect(highlightCode("").lines).toEqual([[]]);
  expect(highlightCode("a\n\nb").lines).toEqual([["a"], [], ["b"]]);
});

test("it detects the language only when asked, among its own", () => {
  const json = '{\n  "name": "Ana",\n  "age": 30\n}';
  expect(highlightCode(json).language).toBeUndefined();
  const detected = highlightCode(json, { detect: true });
  expect(detected.language).toBe("json");
  expect(flat(detected.lines.flat())).toEqual(expect.arrayContaining([["attr", '"name"']]));
  // Nothing it recognizes: the words alone.
  expect(highlightCode("hello", { detect: true })).toEqual({ lines: [["hello"]] });
});

test("the common languages and their aliases", () => {
  expect([...CODE_LANGUAGES].sort()).toEqual(
    [
      "bash",
      "css",
      "diff",
      "javascript",
      "json",
      "markdown",
      "python",
      "scss",
      "shell",
      "sql",
      "typescript",
      "xml",
      "yaml",
    ].sort(),
  );
  const aliases: Record<string, string> = {
    tsx: "typescript",
    jsx: "javascript",
    html: "xml",
    svg: "xml",
    sh: "bash",
    zsh: "bash",
    console: "shell",
    yml: "yaml",
    md: "markdown",
    py: "python",
    patch: "diff",
  };
  for (const [alias, name] of Object.entries(aliases))
    expect(highlightCode("x", { language: alias }).language, alias).toBe(name);
});

test("JSX and HTML: tags, names and attributes", () => {
  const { lines } = highlightCode('<a href="/">Home</a>', { language: "html" });
  expect(flat(lines[0]!)).toEqual(
    expect.arrayContaining([
      ["name", "a"],
      ["attr", "href"],
      ["string", '"/"'],
    ]),
  );
  const tsx = highlightCode("const x = <Box gap={8}>Hi</Box>;", { language: "tsx" });
  expect(text(tsx.lines[0]!)).toBe("const x = <Box gap={8}>Hi</Box>;");
});

test("diffs: additions and deletions", () => {
  const { lines } = highlightCode("- old\n+ new", { language: "diff" });
  expect(flat(lines[0]!)).toEqual([["deletion", "- old"]]);
  expect(flat(lines[1]!)).toEqual([["addition", "+ new"]]);
});

test("parseHighlight reads the highlighter's HTML, and splitLines cuts tokens at line breaks", () => {
  expect(parseHighlight('<span class="hljs-string">&quot;a&amp;b&quot;</span> &lt;&gt;&#x27;')).toEqual([
    { token: "string", children: ['"a&b"'] },
    " <>'",
  ]);
  expect(
    splitLines([{ token: "comment", children: ["a\n", { token: "doctag", children: ["@b"] }, "\nc"] }, "\n"]),
  ).toEqual([
    [{ token: "comment", children: ["a"] }],
    [{ token: "comment", children: [{ token: "doctag", children: ["@b"] }] }],
    [{ token: "comment", children: ["c"] }],
    [],
  ]);
});
