import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { centerHole, qrMatrix, qrPaths } from "@sharadox/graphical-user-interface-web-library/qr-code-matrix";
import type { QrCodeProperties } from "@sharadox/graphical-user-interface-web-library/qr-code/type";
import styles from "./index.module.scss";

/** A share of the code's side, as a percentage. */
const share = (modules: number, side: number) => `${(modules / side) * 100}%`;

/**
 * A QR code for any value, drawn as SVG (crisp at any size), its modules in the piece's color on its background,
 * inside a quiet zone (`quietZone` modules, 4 by default). The corner style shapes the modules: square ones,
 * rounded (each row's runs with round ends) or circles. A `center` (a logo, an icon) sits over a hole left in the
 * middle, and raises the error correction to `high` unless one is given. One image to screen readers, named by its
 * `label`. It builds on Box: every base property works and wins over its defaults (an outlined index medium box, eight
 * times its size's height wide: 128, 256 or 384 pixels); its `centerBox` takes its look (on a fill, its text's color),
 * then its own.
 *
 * @example
 * <QrCode value="https://sharadox.com" label="Our site" center={<Icon name="bolt" />} />
 */
export function QrCode({
  value,
  label,
  errorCorrection,
  quietZone = 4,
  center,
  centerBox,
  className,
  ...base
}: QrCodeProperties) {
  const centered = center !== undefined;
  const matrix = qrMatrix(value, errorCorrection ?? (centered ? "high" : "medium"));
  const hole = centered ? centerHole(matrix.length) : undefined;
  const { runs, dots } = qrPaths(matrix, hole);
  const side = matrix.length + 2 * quietZone;
  const centerPart = insidePartProperties(base, centerBox);
  return (
    <Box
      variant="outlined"
      color="index"
      size="medium"
      {...defined(base)}
      role="img"
      aria-label={label}
      data-qr-code=""
      className={classNames(styles["qr-code"], className)}
    >
      <svg
        viewBox={`${-quietZone} ${-quietZone} ${side} ${side}`}
        aria-hidden="true"
        focusable="false"
        className={styles.modules}
      >
        {/* Strokes around the modules' centers: their caps draw the modules. */}
        <g transform="translate(0.5 0.5)">
          <path d={runs} data-module-shape="square" />
          <path d={runs} data-module-shape="rounded" />
          <path d={dots} data-module-shape="circle" />
        </g>
      </svg>
      {hole && (
        <Box
          {...centerPart}
          style={{
            insetInlineStart: share(hole.start + quietZone, side),
            insetBlockStart: share(hole.start + quietZone, side),
            inlineSize: share(hole.size, side),
            ...(centerPart.style as object),
          }}
          data-qr-code-center=""
          className={classNames(styles.center, centerPart.className)}
        >
          {center}
        </Box>
      )}
    </Box>
  );
}
