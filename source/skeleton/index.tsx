import type { ReactNode } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import type { BoxLook, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { SkeletonProperties } from "@sharadox/graphical-user-interface-web-library/skeleton/type";
import styles from "./index.module.scss";

/** Every shape wears the color of the box it sits in (on a fill, the text on it), so it shows there. */
const SHAPE = { "data-color": "inherit" };

const Line = ({ short }: { short?: boolean }) => (
  <span data-part="line" {...SHAPE} className={classNames(styles.shape, styles.line, short && styles.short)} />
);
/** A card as the interface draws them: an outlined foreground box, a column unless told otherwise. */
const Card = ({
  children,
  part,
  ...defaults
}: Pick<BoxLook, "direction" | "align"> & { children: ReactNode; part: PartProperties }) => (
  <Box
    as="span"
    data-part="card"
    variant="outlined"
    direction="top-to-bottom"
    align="stretch"
    gap={12}
    padding={24}
    {...defaults}
    {...part}
    className={classNames(styles.card, part.className)}
  >
    {children}
  </Box>
);

/**
 * Where data is still loading: soft shapes like what will come (lines, a card, a list of rows, a profile, a grid of
 * cards, or one block filling it, in its corners: a picture), in the foreground's transparent color, gently shimmering, so a page shows at once and fills in. Screen
 * readers hear `label` once. It builds on Box: every base property works and wins over its defaults (an index column
 * of shapes); its part `card` (each card it draws) takes the skeleton's color (on a filled one, the text on its fill),
 * color style, corner, line, size and glass, then its own.
 *
 * @example
 * <Suspense fallback={<Skeleton label="Loading devices…" shape="list" rows={3} />}><DeviceList /></Suspense>
 * <Skeleton label="Loading picture" shape="block" corner="rounded" style={{ inlineSize: 320, blockSize: 200 }} />
 */
export function Skeleton(properties: SkeletonProperties) {
  const { label, shape = "lines", lines = 3, rows = 3, height, card, className, ...base } = properties;
  const part = insidePartProperties(base, card);
  const text = Array.from({ length: lines }, (_, index) => (
    <Line key={index} short={index === lines - 1 && index > 0} />
  ));
  return (
    <Box
      color="index"
      direction="top-to-bottom"
      align="stretch"
      gap={12}
      {...defined(base)}
      className={classNames(styles.skeleton, className)}
      role="status"
      aria-label={label}
    >
      {height ? (
        <span {...SHAPE} className={classNames(styles.shape, styles.block)} style={{ height }} />
      ) : shape === "block" ? (
        <span data-part="block" {...SHAPE} className={classNames(styles.shape, styles.block, styles.fill)} />
      ) : shape === "lines" ? (
        text
      ) : shape === "card" ? (
        <Card part={part}>{text}</Card>
      ) : shape === "profile" ? (
        <Card part={part} direction="left-to-right" align="center">
          <span data-part="circle" {...SHAPE} className={classNames(styles.shape, styles.circle)} />
          <span className={styles.stack}>
            <Line short />
            <Line />
          </span>
        </Card>
      ) : shape === "cards" ? (
        <span className={styles.grid}>
          {Array.from({ length: rows }, (_, index) => (
            <Card key={index} part={part}>
              <Line short />
              <Line />
            </Card>
          ))}
        </span>
      ) : (
        <Card part={part}>
          {Array.from({ length: rows }, (_, index) => (
            <span key={index} data-part="row" className={styles.row}>
              <span {...SHAPE} className={classNames(styles.shape, styles.dot)} />
              <span className={styles.stack}>
                <Line />
                <Line short />
              </span>
              <span {...SHAPE} className={classNames(styles.shape, styles.button)} />
            </span>
          ))}
        </Card>
      )}
    </Box>
  );
}
