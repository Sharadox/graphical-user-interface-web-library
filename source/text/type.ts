import type { JSX } from "react";
import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** A heading's level, from 1 (the page's title) to 6. */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * What a text is, read aloud: each kind has the element that means it and a look of its own.
 *
 * Text on its own (a block): `title`, `heading` (with `level`), `heading-1`…`heading-6`, `subtitle`, `lead`,
 * `paragraph`, `label`, `caption`, `quote`, `address`. Running text (inline, inside other text): `text`, `emphasis`,
 * `strong`, `inline-quote`, `citation`, `definition`, `abbreviation`, `time`, `code`, `keyboard`, `sample`,
 * `variable`, `mark`, `deleted`, `inserted`, `small-print`, `subscript`, `superscript`.
 */
export type TextKind =
  | "title"
  | "heading"
  | "heading-1"
  | "heading-2"
  | "heading-3"
  | "heading-4"
  | "heading-5"
  | "heading-6"
  | "subtitle"
  | "lead"
  | "paragraph"
  | "label"
  | "caption"
  | "quote"
  | "address"
  | "text"
  | "emphasis"
  | "strong"
  | "inline-quote"
  | "citation"
  | "definition"
  | "abbreviation"
  | "time"
  | "code"
  | "keyboard"
  | "sample"
  | "variable"
  | "mark"
  | "deleted"
  | "inserted"
  | "small-print"
  | "subscript"
  | "superscript";

/** Whether a kind of text stands on its own (a block) or runs inside other text (inline). */
export type TextFlow = "block" | "inline";

/** A kind's element and flow, and whether it sits on its color's opaque tint, padded (code, keys, highlights). */
export interface TextKindDefinition {
  element: keyof JSX.IntrinsicElements;
  flow: TextFlow;
  /** Sits on its color's opaque tint (`background="opaque"`) until another background is given. */
  tinted?: boolean;
  /** Keeps a padding of its own until one is given. */
  padded?: boolean;
}

/** A text builds on Box: it takes every base property, and what kind of text it is. */
export interface TextProperties extends BaseProperties {
  /** What the text is (`paragraph` by default): it picks the element and the look; `as` picks another element. */
  kind?: TextKind;
  /** A `heading`'s level (2 by default). */
  level?: HeadingLevel;
  /** A `time`'s machine-readable date or time (`2026-11-30`, `14:30`, `PT2H`). */
  dateTime?: string;
  /** The address a `quote`, `inline-quote`, `deleted` or `inserted` text comes from or explains it. */
  cite?: string;
  /** The control a `label` names: it is then a `label` element, pressing it focuses the control. */
  htmlFor?: string;
}
