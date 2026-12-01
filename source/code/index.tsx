import type { CSSProperties, ReactNode } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { highlightCode } from "@sharadox/graphical-user-interface-web-library/code-highlight";
import type { CodeToken } from "@sharadox/graphical-user-interface-web-library/code-highlight/type";
import { CopyButton } from "@sharadox/graphical-user-interface-web-library/copy-button";
import { floatingBackgroundColor } from "@sharadox/graphical-user-interface-web-library/floating-variant";
import { Text } from "@sharadox/graphical-user-interface-web-library/text";
import type { CodeProperties } from "@sharadox/graphical-user-interface-web-library/code/type";
import styles from "./index.module.scss";

/** Tokens as elements: each a span naming its token (`data-token`), which the style sheet colors. */
function tokens(pieces: CodeToken[]): ReactNode[] {
  return pieces.map((piece, index) =>
    typeof piece === "string" ? (
      piece
    ) : (
      <span key={index} data-token={piece.token}>
        {tokens(piece.children)}
      </span>
    ),
  );
}

/**
 * Code, highlighted on the server (synchronously, with highlight.js and its common languages: TypeScript, JavaScript,
 * JSX and TSX, JSON, HTML and XML, CSS, SCSS, shell, SQL, Markdown, YAML, Python and diffs), in monospace. A block by
 * default: a `figure` holding a `pre > code`, one line per line, 1.75 apart (numbered with `lineNumbers`, never copied), that
 * scrolls sideways (or wraps with `wrapLines`), under a header with its `title` (a file name) and, when `copyable`, a
 * copy button (without a title, no header: the button floats over the code at its top end corner, 8 from both edges,
 * so the lines and their scrollbar run from one edge of the piece to the other, the lines keeping room at their end
 * so none hides under it). What scrolls is clipped by the piece's corners, its scrollbar too (its focus ring on the
 * piece). With `inline`, code in running text (like `Text kind="code"`), its copy button after it. Its tokens take
 * the interface's code colors (`--code-*-color`, from the palette, so each color style has its own); on a fill, the
 * fill's text at an opacity per token, so they always show. It builds on Box: every base property works and wins over
 * its defaults (an outlined index medium block); its parts `header`, `block` and `copyButton` take its look (on a fill,
 * its text's color), then their own.
 *
 * @example
 * <Code language="tsx" title="page.tsx" copyable copyLabel="Copy" copiedLabel="Copied." lineNumbers>{source}</Code>
 * <Text>Run <Code inline language="sh">pnpm verify</Code> first.</Text>
 */
export function Code(properties: CodeProperties) {
  const {
    children,
    language,
    detect,
    inline,
    lineNumbers,
    wrapLines,
    title,
    label,
    header,
    block,
    copyButton,
    copyable,
    copyLabel,
    copiedLabel,
    className,
    ...base
  } = properties;
  const highlighted = highlightCode(children, { language, detect });
  const languageAttribute = highlighted.language && { "data-language": highlighted.language };
  const copy = (defaults: Record<string, unknown>, place?: string) => {
    const own = insidePartProperties(base, copyButton);
    return (
      copyable && (
        <CopyButton
          value={children}
          label={copyLabel}
          copiedLabel={copiedLabel}
          variant="transparent"
          {...defaults}
          {...own}
          className={classNames(place, own.className)}
        />
      )
    );
  };
  if (inline)
    return (
      <Text
        kind="code"
        {...(copyable && { suffix: copy({ size: "small" }) })}
        {...defined(base)}
        {...languageAttribute}
        aria-label={label}
        data-code=""
        className={classNames(styles.code, styles.tokens, className)}
      >
        {highlighted.lines.flatMap((line, index) => [...(index > 0 ? ["\n"] : []), ...tokens(line)])}
      </Text>
    );
  const headerBox = insidePartProperties(base, header);
  const blockBox = insidePartProperties(base, block);
  const lines = highlighted.lines;
  const name = label ?? (typeof title === "string" ? title : undefined);
  // Copyable without a title: no header, the button floating over the lines at their top end corner.
  const corner = copyable && title === undefined;
  return (
    <Box
      as="figure"
      variant="outlined"
      color="index"
      size="medium"
      direction="top-to-bottom"
      align="stretch"
      textAlign="start"
      {...defined(base)}
      data-code=""
      className={classNames(styles.code, styles.figure, className)}
    >
      {title !== undefined && (
        <Box
          as="figcaption"
          justify="space-between"
          gap={8}
          padding={8}
          {...headerBox}
          data-code-header=""
          className={classNames(styles.header, headerBox.className)}
        >
          <span className={styles.title}>{title}</span>
          {copy({})}
        </Box>
      )}
      <Box
        as="pre"
        justify="start"
        textAlign="start"
        padding={8}
        {...(!wrapLines && { tabIndex: 0 })}
        aria-label={name}
        {...blockBox}
        {...(wrapLines && { "data-wrap-lines": "" })}
        // Room at the lines' end for the copy button floating over them.
        {...(corner && { "data-copy-corner": "" })}
        data-code-block=""
        className={classNames(styles.block, blockBox.className)}
      >
        <code
          {...languageAttribute}
          {...(lineNumbers && {
            "data-line-numbers": "",
            style: { "--code-number-width": `${String(lines.length).length}ch` } as CSSProperties,
          })}
          className={styles.tokens}
        >
          {lines.map((line, index) => (
            <span key={index} data-line="">
              {tokens(line)}
              {index < lines.length - 1 && "\n"}
            </span>
          ))}
        </code>
      </Box>
      {corner &&
        // Floating over the lines: on the page's background color with opaque transparency, like every floating piece
        // (its own fill when filled), so a long first line scrolling under it never shows through.
        copy(
          {
            square: true,
            opaqueTransparency: true,
            backgroundColor: floatingBackgroundColor({
              variant: copyButton?.variant ?? "transparent",
              color: copyButton?.color,
              backgroundColor: copyButton?.backgroundColor,
            }),
          },
          styles.corner,
        )}
    </Box>
  );
}
