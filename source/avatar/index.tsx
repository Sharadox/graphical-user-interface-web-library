"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import type { AvatarProperties } from "@sharadox/graphical-user-interface-web-library/avatar/type";
import styles from "./index.module.scss";

/** Splits text into the characters a person sees (an accented letter, a flag, a family emoji is one each). */
const characters = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/**
 * A name's initial: its first character exactly as written (leading spaces left out), whether a letter in any case,
 * a digit or a sign.
 *
 * @example
 * initial("ana Silva"); // "a"
 * initial("42 Studio"); // "4"
 */
export function initial(name: string): string {
  const [first] = characters.segment(name.trimStart());
  return first?.segment ?? "";
}

/** A CSS `url()` for any address: quotes, backslashes and line breaks escaped. */
function cssUrl(address: string): string {
  return `url("${address.replace(/["\\\n\r]/g, (character) => `\\${character.charCodeAt(0).toString(16)} `)}")`;
}

/**
 * An avatar, drawn only from what it's given: without a `name` (nobody signed in) the user icon, named by `label`;
 * with a name, its initial (the first character, exactly as written); with a `picture`, the picture as the box's
 * own background, so its border and fill stay around and beneath it (and show if it can't load, with the initial).
 * A square, round, filled box in index by default; it builds on Box, so every base property works and wins.
 *
 * The picture is a plain address: avatars come from anywhere (uploads, other services), which next/image would need
 * each site to allow by address.
 *
 * @example
 * <Avatar name={account?.name} picture={account?.picture} variant="outlined" size="large" />
 */
export function Avatar({ name, picture, label = "Signed Out", className, style, children, ...base }: AvatarProperties) {
  const [failed, setFailed] = useState<string>();
  const showing = picture !== undefined && name !== undefined && failed !== picture;
  useEffect(() => {
    if (picture === undefined) return;
    // Loaded apart, only to learn whether it fails (a background image tells nobody).
    const probe = new Image();
    probe.onerror = () => setFailed(picture);
    probe.src = picture;
  }, [picture]);
  return (
    <Box
      as="span"
      square
      corner="circle"
      size="medium"
      color="index"
      variant="filled"
      state="index"
      {...defined(base)}
      role="img"
      aria-label={name ?? label}
      {...(showing && { "data-picture": "" })}
      style={showing ? ({ ...style, "--avatar-picture": cssUrl(picture) } as CSSProperties) : style}
      className={classNames(styles.avatar, className)}
    >
      {name === undefined ? <Icon name="user" /> : !showing && initial(name)}
      {children}
    </Box>
  );
}
