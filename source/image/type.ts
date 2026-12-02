import type { ComponentType, ReactNode } from "react";
import type { ImageProps } from "next/image";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** How the picture fills its frame: `cover` (the default: all of the frame, cropped), `contain` (all of the picture)… */
export type ImageFit = "cover" | "contain" | "fill" | "none" | "scale-down";

/** What names the picture: its `alt` text, or `decorative` (nothing to say: hidden from assistive technology). */
export type ImageName = { alt: string; decorative?: false } | { decorative: true; alt?: never };

/**
 * A picture in a frame: every base property of a box (the frame) but its children, what names it, and its own. Its
 * part `picture` takes anything next/image does (`preload`, `quality`, `placeholder`…).
 */
export type ImageProperties = Omit<BaseProperties, "children"> &
  ImageName & {
    /** The picture: an address, or a static import. */
    src: ImageProps["src"];
    /**
     * The frame's shape, width over height (`16 / 9`, `"4 / 3"`, `1`): its width over its height when both are given,
     * else the picture's own.
     */
    ratio?: Responsive<number | string>;
    /** The frame's width in pixels (as wide as its container by default); the picture is loaded for it. */
    width?: number;
    /** The frame's height in pixels (alone, the frame is as wide as its container and the picture covers it). */
    height?: number;
    /** How the picture fills the frame (`cover` by default). */
    fit?: Responsive<ImageFit>;
    /** Which part of the picture shows when it is cropped (`center` by default): any CSS position (`top`, `30% 70%`). */
    position?: Responsive<string>;
    /** Which width the picture is loaded at per screen (next/image's `sizes`): its width, else the screen's. */
    sizes?: string;
    /** What shows when the picture can't load (the image icon by default). */
    fallback?: ReactNode;
    /** Anything else next/image takes (`preload`, `quality`, `unoptimized`, `placeholder`…). */
    picture?: Partial<ImageProps>;
    /** The image component (a site's own): next/image's `Image` by default. */
    image?: ComponentType<ImageProps>;
    /**
     * The skeleton shown until the picture loads (one block filling the frame): every base property, after the image's
     * color, color style, corner, line, size and glass.
     */
    skeleton?: PartProperties;
  };
