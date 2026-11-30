import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import type {
  TextKind,
  TextKindDefinition,
  TextProperties,
} from "@sharadox/graphical-user-interface-web-library/text/type";
import styles from "./index.module.scss";

const block = (element: TextKindDefinition["element"]): TextKindDefinition => ({ element, flow: "block" });
const inline = (
  element: TextKindDefinition["element"],
  extra: Partial<TextKindDefinition> = {},
): TextKindDefinition => ({
  element,
  flow: "inline",
  ...extra,
});

/**
 * Every kind of text, with the element that means it and its flow (the design site shows each). A `label` is a `span`
 * until it names a control (`htmlFor`), then a `label`; a `heading` is `h2` until given a `level`.
 *
 * @example
 * TEXT_KINDS.quote.element; // "blockquote"
 */
export const TEXT_KINDS: Record<TextKind, TextKindDefinition> = {
  title: block("h1"),
  heading: block("h2"),
  "heading-1": block("h1"),
  "heading-2": block("h2"),
  "heading-3": block("h3"),
  "heading-4": block("h4"),
  "heading-5": block("h5"),
  "heading-6": block("h6"),
  subtitle: block("p"),
  lead: block("p"),
  paragraph: block("p"),
  label: block("span"),
  caption: block("p"),
  quote: { ...block("blockquote"), padded: true },
  address: block("address"),
  text: inline("span"),
  emphasis: inline("em"),
  strong: inline("strong"),
  "inline-quote": inline("q"),
  citation: inline("cite"),
  definition: inline("dfn"),
  abbreviation: inline("abbr"),
  time: inline("time"),
  code: inline("code", { tinted: true, padded: true }),
  keyboard: inline("kbd", { tinted: true, padded: true }),
  sample: inline("samp", { tinted: true, padded: true }),
  variable: inline("var"),
  mark: inline("mark", { tinted: true, padded: true }),
  deleted: inline("del"),
  inserted: inline("ins"),
  "small-print": inline("small"),
  subscript: inline("sub"),
  superscript: inline("sup"),
};

/**
 * Text of any kind: say what it is (`kind`) and it is drawn in the element that means it (`title` an `h1`, `quote` a
 * `blockquote`, `keyboard` a `kbd`…) with that kind's look; `as` picks another element. It builds on Box: every base
 * property works and wins over its defaults. Text sits in the inline variant (no border, no padding, no minimum
 * size), keeps its flow (a block, or inline in running text) and follows its container's text alignment until a
 * `textAlign` is given. Text on its own is index and medium; titles and headings are in the title color (the
 * color's active color, the text on a fill when filled), the rest in the color itself (middleground on index). Running
 * text (`emphasis`, `code`…) takes the color and the size of the text around it (`inherit`) until given its own.
 *
 * @example
 * <Text kind="title">Account</Text>
 * <Text>Press <Text kind="keyboard">Enter</Text> to <Text kind="strong">save</Text>.</Text>
 */
export function Text({ kind = "paragraph", level = 2, className, ...box }: TextProperties) {
  const own = kind === "heading" ? (`heading-${level}` as const) : kind;
  const definition = TEXT_KINDS[own];
  const element = own === "label" && box.htmlFor !== undefined ? "label" : definition.element;
  const inlineFlow = definition.flow === "inline";
  return (
    <Box
      as={element}
      variant="inline"
      color={inlineFlow ? "inherit" : "index"}
      {...(!inlineFlow && { size: "medium" })}
      {...(definition.tinted && { background: "opaque" })}
      {...defined(box)}
      data-text-kind={own}
      data-flow={definition.flow}
      className={classNames(
        styles.text,
        inlineFlow && box.size === undefined && styles.relative,
        box.textAlign === undefined && styles["follows-alignment"],
        definition.padded && box.padding === undefined && styles.padded,
        className,
      )}
    />
  );
}
