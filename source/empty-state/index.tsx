import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { EmptyStateProperties } from "@sharadox/graphical-user-interface-web-library/empty-state/type";
import styles from "./index.module.scss";

/**
 * Where there is nothing to show yet (an empty list, a search with no results, a table without rows): an icon or an
 * illustration, a title, a sentence and what to do about it, centered on both axes and in their text.
 *
 * It builds on Box: every base property works and wins over its defaults (an outlined index column, padding 32, gap
 * 16); its `icon` is drawn large in its illustration box (an `illustration` of its own replaces it). Its parts,
 * `illustrationBox`, `titleBox` (the heading), `textBox` (a paragraph) and `actionsBox` (a row of actions, wrapping),
 * take its color (on a filled one, the text on its fill), color style, corner, line, size and glass, then their own.
 *
 * @example
 * <EmptyState icon="users" title="No Members Yet" text="Invite someone to start." actions={<Button>Invite</Button>} />
 */
export function EmptyState(properties: EmptyStateProperties) {
  const {
    title,
    headingLevel = 2,
    text,
    actions,
    illustration,
    icon,
    illustrationBox,
    titleBox,
    textBox,
    actionsBox,
    className,
    children,
    ...base
  } = properties;
  const part = (own: EmptyStateProperties["titleBox"], name: string) => {
    const each = insidePartProperties(base, own);
    return { ...each, "data-part": name, className: classNames(styles[name], each.className) };
  };
  const picture = illustration ?? (icon && <Icon name={icon} />);
  return (
    <Box
      variant="outlined"
      color="index"
      direction="top-to-bottom"
      justify="center"
      align="center"
      textAlign="center"
      gap={16}
      padding={32}
      {...defined(base)}
      className={classNames(styles.emptyState, className)}
    >
      {picture && <Box {...part(illustrationBox, "illustration")}>{picture}</Box>}
      <Box as={`h${headingLevel}`} {...part(titleBox, "title")}>
        {title}
      </Box>
      {text !== undefined && (
        <Box as="p" {...part(textBox, "text")}>
          {text}
        </Box>
      )}
      {children}
      {actions !== undefined && (
        <Box gap={8} wrap="wrap" {...part(actionsBox, "actions")}>
          {actions}
        </Box>
      )}
    </Box>
  );
}
