import type { BaseProperties } from "@sharadox/sharadox-design-web-library/box/type";

/** A spinner builds on Box: every base property but content (its bars are a drawing, not content). */
export type SpinnerProperties = Omit<BaseProperties, "children" | "prefix" | "suffix" | "icon">;
