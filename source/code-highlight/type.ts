/**
 * A piece of highlighted code: words, or a token (`keyword`, `string`, `title class`…: the highlighter's scope, its
 * dots as spaces) holding more pieces.
 */
export type CodeToken = string | { token: string; children: CodeToken[] };

/** A language the highlighter knows, by name or alias, or any other (shown as plain words). */
export type CodeLanguage =
  | "typescript"
  | "ts"
  | "tsx"
  | "javascript"
  | "js"
  | "jsx"
  | "json"
  | "xml"
  | "html"
  | "svg"
  | "css"
  | "scss"
  | "bash"
  | "sh"
  | "zsh"
  | "shell"
  | "console"
  | "sql"
  | "markdown"
  | "md"
  | "yaml"
  | "yml"
  | "python"
  | "py"
  | "diff"
  | "patch"
  | (string & {});

export interface HighlightOptions {
  /** The code's language (a name or an alias); without one, or one it doesn't know, the words stay plain. */
  language?: CodeLanguage;
  /** Detects the language among the known ones when none is given (off by default). */
  detect?: boolean;
}

/** Highlighted code: the language it was read as (none when plain), and its lines of tokens. */
export interface HighlightedCode {
  language?: string;
  lines: CodeToken[][];
}
