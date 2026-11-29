import type { BaseProperties } from "@sharadox/graphical-user-interface-web-library/box/type";

/** A spinner builds on Box: every base property but content (its bars are a drawing, not content). */
export type SpinnerProperties = Omit<BaseProperties, "children" | "prefix" | "suffix" | "icon">;
