import type { ReactNode } from "react";

export interface CrossFadeProperties {
  /** The key of the content shown. */
  shown: string;
  /** Every content it may show, by key: each lies in the same place, so the size is the largest one's. */
  items: Readonly<Record<string, ReactNode>>;
  className?: string;
}
