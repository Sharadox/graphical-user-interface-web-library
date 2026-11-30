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
 * A small square that shows one thing, drawn only from what it's given: someone's avatar (a `name`'s initial, a
 * `picture`, or, with nothing, the user icon of nobody signed in), and any other short display: any `text` ("+3",
 * "AB", an emoji), any `children`, any `icon`, a color alone (`swatch`: filled in its `color`, a palette color or a
 * gradient one such as `rainbow`), or any CSS `gradient`. Uses beyond profiles: a team's or a project's mark, the
 * "+3" closing a row of avatars, a color or style sample beside its name, a status or category icon, a placeholder.
 *
 * What it shows, first given first: a picture (the box's own background, so its border and fill stay around and
 * beneath it; failing, what it would show without one), then a gradient (painted the same way, what it shows on top),
 * the text (else the name's initial: its first character, exactly as written), the icon, the children (after the
 * initial or text, as before); with none of these and no swatch, the user icon. It is named, as an image, by its
 * name, else its `label`, else its text; the user icon alone by its label, "Signed Out" by default; with nothing
 * naming it (a swatch or a gradient alone) it is decoration, hidden from assistive technology.
 *
 * A square, outlined (filled as a swatch), medium box in index (the interface's corner) by default, in the three
 * sizes; it builds on Box, so every base property works and wins.
 *
 * The picture is a plain address: avatars come from anywhere (uploads, other services), which next/image would need
 * each site to allow by address.
 *
 * @example
 * <Avatar name={account?.name} picture={account?.picture} variant="outlined" size="large" />
 * <Avatar text="+3" label="Three More People" />
 * <Avatar swatch color="rainbow" label="Rainbow" />
 * <Avatar gradient="linear-gradient(135deg, #ff7a00, #ff0069)" label="Sunset" />
 * <Avatar icon="bell" label="Notifications" />
 */
export function Avatar({
  name,
  picture,
  text: shownText,
  swatch = false,
  gradient,
  label,
  className,
  style,
  children,
  ...base
}: AvatarProperties) {
  const [failed, setFailed] = useState<string>();
  const showing = picture !== undefined && failed !== picture;
  useEffect(() => {
    if (picture === undefined) return;
    // Loaded apart, only to learn whether it fails (a background image tells nobody).
    const probe = new Image();
    probe.onerror = () => setFailed(picture);
    probe.src = picture;
  }, [picture]);
  const painting = showing ? cssUrl(picture) : gradient;
  // Its characters: the text given, else the name's initial; none on a swatch, nor under a picture.
  const characters = swatch || showing ? undefined : (shownText ?? (name === undefined ? undefined : initial(name)));
  // Nobody, and nothing else to show: the user icon.
  const nobody =
    !swatch &&
    !showing &&
    gradient === undefined &&
    shownText === undefined &&
    name === undefined &&
    base.icon === undefined &&
    children === undefined;
  const named = name ?? label ?? shownText ?? (nobody ? "Signed Out" : undefined);
  return (
    <Box
      as="span"
      square
      size="medium"
      color="index"
      variant={swatch ? "filled" : "outlined"}
      {...defined(base)}
      {...(named === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": named })}
      {...(painting !== undefined && { "data-picture": "" })}
      style={painting === undefined ? style : ({ ...style, "--avatar-picture": painting } as CSSProperties)}
      className={classNames(styles.avatar, className)}
    >
      {nobody ? <Icon name="user" /> : characters}
      {children}
    </Box>
  );
}
