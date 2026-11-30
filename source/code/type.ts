import type { ReactNode } from "react";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { CodeLanguage } from "@sharadox/graphical-user-interface-web-library/code-highlight/type";

/** Code's own properties, beside every base property (its content is the code, its title a caption). */
export interface CodeOwnProperties extends Omit<BaseProperties, "children" | "title"> {
  /** The code, exactly as it is copied. */
  children: string;
  /** Its language (a name or an alias: `ts`, `tsx`, `html`, `sh`…); without one, its words stay plain. */
  language?: CodeLanguage;
  /** Detects the language among the known ones when none is given (off by default). */
  detect?: boolean;
  /** Code in running text (a highlighted `code`, like `Text kind="code"`) instead of a block. */
  inline?: boolean;
  /** Numbers each line of a block (never copied with it). */
  lineNumbers?: boolean;
  /** Wraps long lines instead of scrolling sideways. */
  wrapLines?: boolean;
  /** A block's title above it (a file name), in its caption; it names the code too, unless a `label` is given. */
  title?: ReactNode;
  /** What the code is, for screen readers. */
  label?: string;
  /** The box above a block holding its title and copy button (`padding` 8, `gap` 8). */
  header?: PartProperties;
  /** The box holding a block's lines: a `pre` (`padding` 8, its text from the start). */
  block?: PartProperties;
  /** The copy button (transparent; small inline). */
  copyButton?: PartProperties;
}

/** Copyable code needs its button's words: what it says, then what it says once copied. */
export type CodeCopy =
  | { copyable?: false; copyLabel?: never; copiedLabel?: never }
  | {
      /** Shows a copy button: in a block's header, after inline code. */
      copyable: true;
      copyLabel: string;
      copiedLabel: string;
    };

/** Code builds on Box: every base property, its own, its parts' and its copy button's words. */
export type CodeProperties = CodeOwnProperties & CodeCopy;
