import core from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import diff from "highlight.js/lib/languages/diff";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdown from "highlight.js/lib/languages/markdown";
import python from "highlight.js/lib/languages/python";
import scss from "highlight.js/lib/languages/scss";
import shell from "highlight.js/lib/languages/shell";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";
import type {
  CodeToken,
  HighlightOptions,
  HighlightedCode,
} from "@sharadox/graphical-user-interface-web-library/code-highlight/type";

/** The languages it knows (each with its own aliases: ts, tsx, jsx, html, svg, sh, yml, md, py, patch…). */
const LANGUAGES = { bash, css, diff, javascript, json, markdown, python, scss, shell, sql, typescript, xml, yaml };

/** Its own highlighter, so a site's own highlight.js (and its languages) never mixes with it. */
const highlighter = core.newInstance();
for (const [name, language] of Object.entries(LANGUAGES)) highlighter.registerLanguage(name, language);
// JSX and TSX are JavaScript and TypeScript (whose grammars read JSX).
highlighter.registerAliases(["tsx", "mts", "cts"], { languageName: "typescript" });
highlighter.registerAliases(["jsx"], { languageName: "javascript" });

/**
 * Every language the highlighter knows, by name.
 *
 * @example
 * CODE_LANGUAGES.includes("typescript"); // true
 */
export const CODE_LANGUAGES: readonly string[] = Object.keys(LANGUAGES);

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#x27": "'" };

/** A highlighter class (`hljs-title class_`) as a token's name: its scope's words (`title class`). */
const tokenName = (className: string) =>
  className
    .split(" ")
    .map((word) => word.replace(/^hljs-/, "").replace(/_+$/, ""))
    .join(" ");

/**
 * The highlighter's HTML (spans with a class, and escaped words) as tokens, so they are drawn as elements, never as
 * HTML.
 *
 * @example
 * parseHighlight('<span class="hljs-keyword">const</span> x'); // [{ token: "keyword", children: ["const"] }, " x"]
 */
export function parseHighlight(html: string): CodeToken[] {
  const root: CodeToken[] = [];
  const stack: CodeToken[][] = [root];
  for (const [, className, closing, words] of html.matchAll(/<span class="([^"]*)">|(<\/span>)|([^<]+)/g)) {
    const current = stack.at(-1)!;
    if (words !== undefined) current.push(words.replace(/&(amp|lt|gt|quot|#x27);/g, (_, name) => ENTITIES[name]!));
    else if (closing) stack.pop();
    else {
      const token = { token: tokenName(className!), children: [] };
      current.push(token);
      stack.push(token.children);
    }
  }
  return root;
}

/**
 * Tokens cut into lines: a token over several lines is cut at each line break and carried on to the next.
 *
 * @example
 * splitLines(["a\nb"]); // [["a"], ["b"]]
 */
export function splitLines(tokens: CodeToken[]): CodeToken[][] {
  const lines: CodeToken[][] = [[]];
  for (const token of tokens) {
    const parts =
      typeof token === "string"
        ? token.split("\n")
        : splitLines(token.children).map((children) => ({ token: token.token, children }));
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (typeof part === "string" ? part !== "" : part.children.length > 0) lines.at(-1)!.push(part);
    });
  }
  return lines;
}

/**
 * Code highlighted, line by line, synchronously (so it renders on the server): in its language (a name or an alias),
 * or the one detected among the known ones when asked (`detect`); plain words otherwise. One final line break makes no
 * empty line.
 *
 * @example
 * highlightCode("const x = 1;", { language: "ts" }).lines; // [[{ token: "keyword", children: ["const"] }, " x = ", …]]
 */
export function highlightCode(code: string, { language, detect = false }: HighlightOptions = {}): HighlightedCode {
  const source = code.replace(/\n$/, "");
  const known = language === undefined ? undefined : highlighter.getLanguage(language);
  const result = known
    ? highlighter.highlight(source, { language: language!, ignoreIllegals: true })
    : language === undefined && detect
      ? highlighter.highlightAuto(source, [...CODE_LANGUAGES])
      : undefined;
  if (!result?.language) return { lines: source.split("\n").map((line) => (line === "" ? [] : [line])) };
  return { language: canonical(result.language), lines: splitLines(parseHighlight(result.value)) };
}

/** A language's own name, from any of its names or aliases. */
function canonical(name: string): string {
  const language = highlighter.getLanguage(name)!;
  return CODE_LANGUAGES.find((known) => highlighter.getLanguage(known) === language)!;
}
