import type { BoxLook } from "@sharadox/graphical-user-interface-web-library/box/type";
export interface SpinnerProperties extends Pick<BoxLook, "color" | "size"> {
  className?: string;
}
