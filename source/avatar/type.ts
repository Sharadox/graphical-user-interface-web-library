import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * Someone's avatar, drawn only from the data it's given (it knows nothing of sessions): no `name`, the user icon; a
 * name, its initial; a picture, the picture. It builds on Box: every base property works, and wins over its defaults.
 */
export interface AvatarProperties extends BaseProperties {
  /** Whose (an account's Name, as written): names the image and gives the initial. Left out: nobody, the user icon. */
  name?: string;
  /** The picture's address, the box's background (its border and fill stay); failing, the initial. */
  picture?: string;
  /** Names the user icon shown without a name ("Signed Out" by default). */
  label?: string;
}
