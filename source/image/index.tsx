"use client";
import NextImage from "next/image";
import { useState, type CSSProperties } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import { responsiveStyle } from "@sharadox/graphical-user-interface-web-library/responsive";
import type { ImageProperties } from "@sharadox/graphical-user-interface-web-library/image/type";
import styles from "./index.module.scss";

/** A source's key, to know which one loaded or failed (an address, or a static import's). */
const key = (source: ImageProperties["src"]) =>
  typeof source === "string" ? source : "default" in source ? source.default.src : source.src;

/**
 * A picture through next/image (optimized, loaded at the width it shows at), in a frame: the frame's shape (`ratio`,
 * 16 / 9 by default, or its `width` over its `height`), how the picture fills it (`fit`, `cover` by default) and which
 * part shows (`position`), each for every width or per breakpoint. Until it loads, the frame shimmers like a skeleton
 * (and is marked busy); if it fails, its `fallback` (the image icon by default) shows in its place, still named by its
 * `alt`. `alt` is required, unless it is `decorative` (hidden from assistive technology).
 *
 * The frame is as wide as its container (or `width` pixels) and builds on Box: every base property works and wins
 * (outlined and index by default, any corner style: the picture follows its corners inside its border); its sections
 * sit over the picture. Its part `picture` takes anything next/image does; `image` draws it with a site's own
 * component.
 *
 * @example
 * <Image src="/garden.jpg" alt="The Garden in Spring" ratio={{ base: 1, 960: "16 / 9" }} corner="rounded" />
 * <Image src={portrait} alt="Ana" width={320} height={400} fit="cover" position="top" picture={{ preload: true }} />
 */
export function Image(properties: ImageProperties) {
  const {
    src,
    alt,
    decorative,
    ratio,
    width,
    height,
    fit,
    position,
    sizes,
    fallback,
    picture,
    image: Picture = NextImage,
    className,
    style,
    ...base
  } = properties;
  const source = key(src);
  const [loaded, setLoaded] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const loading = loaded !== source && failed !== source;
  const broken = failed === source;
  const values = responsiveStyle([
    ["image-ratio", ratio, width && height ? `${width} / ${height}` : "16 / 9"],
    ["image-fit", fit, "cover"],
    ["image-position", position, "center"],
  ]);
  return (
    <Box
      as="span"
      variant="outlined"
      color="index"
      {...defined(base)}
      {...values.attributes}
      data-image=""
      {...(loaded === source && { "data-loaded": "" })}
      {...(loading && { "aria-busy": "true" })}
      // Failing, the frame stands for the picture, under its name; a decorative one says nothing.
      {...(broken && (decorative ? { "aria-hidden": "true" } : { role: "img", "aria-label": alt }))}
      className={classNames(styles.image, className)}
      style={
        {
          ...values.style,
          ...(width !== undefined && { inlineSize: `${width}px` }),
          ...(height !== undefined && { blockSize: `${height}px` }),
          ...style,
        } as CSSProperties
      }
    >
      {broken ? (
        <span data-part="fallback" className={styles.fallback}>
          {fallback ?? <Icon name="image" />}
        </span>
      ) : (
        <Picture
          src={src}
          alt={decorative ? "" : alt!}
          fill
          sizes={sizes ?? (width === undefined ? "100vw" : `${width}px`)}
          {...picture}
          className={classNames(styles.picture, picture?.className)}
          onLoad={() => setLoaded(source)}
          onError={() => setFailed(source)}
        />
      )}
      {loading && <span data-part="shimmer" data-color="inherit" aria-hidden="true" className={styles.shimmer} />}
    </Box>
  );
}
