import type { PieceLook } from "@sharadox/graphical-user-interface-web-library/box/type";

/** A picture or initials, in every look (filled without a picture by default). */
export interface AvatarProperties extends PieceLook {
  /** Whose: names the image, and gives the initials. */
  name: string;
  /** The picture's address; without one (or when it fails), the initials. */
  src?: string;
  className?: string;
}
