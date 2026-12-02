"use client";
import NextImage from "next/image";
import { useState, type CSSProperties } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined, insidePartProperties } from "@sharadox/graphical-user-interface-web-library/box";
import { Skeleton } from "@sharadox/graphical-user-interface-web-library/skeleton";
import { responsiveStyle } from "@sharadox/graphical-user-interface-web-library/responsive";
import type { ImageProperties } from "@sharadox/graphical-user-interface-web-library/image/type";
import styles from "./index.module.scss";

/** A source's key, to know which one loaded or failed (an address, or a static import's). */
const key = (source: ImageProperties["src"]) =>
  typeof source === "string" ? source : "default" in source ? source.default.src : source.src;

/**
 * A picture through next/image (optimized, loaded at the width it shows at), in a frame: the frame's shape (the
 * picture's own by default, as wide as the frame; a `ratio` only when given, or its `width` over its `height`; a
 * `height` alone, that tall), how the picture fills it (`fit`, `cover` by default) and which
 * part shows (`position`), each for every width or per breakpoint. Until it loads, a `Skeleton` (one block) fills the
 * frame inside its border, in the image's look (its color, color style, corner, line, size and glass; on a filled
 * frame the text on its fill), then its `skeleton` part's, and the frame is marked busy; the frame keeps its given
 * size and shape, and an address in its own shape, unknown until it loads, is a square 128 wide (or `width` wide)
 * until then (a static import knows its shape at once). If it fails, its `fallback` (the image icon by default) shows
 * in its place (in that square when its shape is unknown), still named by its `alt`. `alt` is required, unless it is `decorative` (hidden from assistive technology).
 *
 * The frame is as wide as its container (or `width` pixels) and builds on Box: every base property works and wins
 * (outlined and index by default, any corner style: the picture follows its corners inside its border); its sections
 * sit over the picture. Its part `picture` takes anything next/image does; `image` draws it with a site's own
 * component.
 *
 * @example
 * <Image src="/garden.jpg" alt="The Garden in Spring" />
 * <Image src="/garden.jpg" alt="The Garden in Spring" ratio={{ base: 1, 960: "16 / 9" }} corner="rounded" />
 * <Image src={portrait} alt="Ana" width={320} height={400} fit="cover" position="top" picture={{ preload: true }} />
 * <Image src="/avatar.jpg" alt="Ana" width={96} height={96} corner="circle" skeleton={{ color: "brand" }} />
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
    skeleton,
    className,
    style,
    ...base
  } = properties;
  const source = key(src);
  const [loaded, setLoaded] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const loading = loaded !== source && failed !== source;
  const broken = failed === source;
  // Given no shape (no ratio, no height), the frame takes the picture's own: the picture sits in its flow, as wide as
  // the frame and as tall as its own ratio makes it.
  const natural = ratio === undefined && height === undefined;
  // An address in its own shape: unknown until it loads (a static import knows it at once).
  const shapeUnknown = natural && typeof src === "string" && loaded !== source;
  const look = { variant: "outlined" as const, color: "index", ...defined(base) };
  const values = responsiveStyle([
    ["image-ratio", ratio, width && height ? `${width} / ${height}` : "auto"],
    ["image-fit", fit, "cover"],
    ["image-position", position, "center"],
  ]);
  return (
    <Box
      as="span"
      {...look}
      {...values.attributes}
      data-image=""
      {...(natural && { "data-natural": "" })}
      {...(shapeUnknown && { "data-shape-unknown": "" })}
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
          // Its own shape: a static import knows its size; an address learns it as it loads.
          {...(natural ? typeof src === "string" && { width: 0, height: 0 } : { fill: true })}
          sizes={sizes ?? (width === undefined ? "100vw" : `${width}px`)}
          {...picture}
          className={classNames(styles.picture, picture?.className)}
          onLoad={() => setLoaded(source)}
          onError={() => setFailed(source)}
        />
      )}
      {loading && (
        // The frame is busy, which says it: the skeleton is only seen.
        <Skeleton
          label=""
          shape="block"
          {...insidePartProperties(look, skeleton)}
          aria-hidden="true"
          data-part="skeleton"
          className={classNames(styles.skeleton, skeleton?.className)}
        />
      )}
    </Box>
  );
}
