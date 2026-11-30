import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { CardProperties } from "@sharadox/graphical-user-interface-web-library/card/type";
import styles from "./index.module.scss";

/**
 * A card: one thing on its own (a picture, a name, an identifier). Its title, description and content on one side,
 * its action buttons on the other, centered on the card's height; they wrap under it when there is no room. It
 * builds on Box: every base property works and wins over its defaults (an outlined index `article`, its title in the
 * active color, glass once it has a background). Its parts, `body` (the title, description and content) and
 * `actionBox` (the action), take the card's color (on a filled card, the text on its fill: `inherit`), color style,
 * corner, line, size and glass, then their own.
 *
 * @example
 * <Card title="Email" description="Where sign-in codes go." action={<Button variant="outlined">Edit</Button>}>ana@example.com</Card>
 */
export function Card(properties: CardProperties) {
  const { title, headingLevel = 2, description, action, body, actionBox, children, className, ...base } = properties;
  const Heading = `h${headingLevel}` as const;
  const bodyBox = insidePartProperties(base, body);
  const actionPart = insidePartProperties(base, actionBox);
  return (
    <Box
      as="article"
      variant="outlined"
      color="index"
      padding={24}
      gap={16}
      justify="space-between"
      wrap="wrap"
      textAlign="start"
      {...defined(base)}
      className={classNames(styles.card, className)}
    >
      <Box
        direction="top-to-bottom"
        align="start"
        textAlign="start"
        gap={8}
        {...bodyBox}
        className={classNames(styles.body, bodyBox.className)}
      >
        {title !== undefined && <Heading className={styles.title}>{title}</Heading>}
        {description !== undefined && <p className={styles.description}>{description}</p>}
        {children}
      </Box>
      {action !== undefined && (
        <Box gap={8} wrap="wrap" {...actionPart} className={classNames(styles.action, actionPart.className)}>
          {action}
        </Box>
      )}
    </Box>
  );
}
