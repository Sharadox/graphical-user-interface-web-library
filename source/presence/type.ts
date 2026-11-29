import type { AnimationEvent } from "react";

/** Whether a piece is on the page, whether it is leaving, and what tells it its leaving animation ended. */
export interface Presence {
  /** On the page: shown, or still leaving. */
  present: boolean;
  /** Leaving: its animation runs backwards (`data-leaving`). */
  leaving: boolean;
  /** Put on the piece: when its own animation ends while leaving, it goes. */
  onAnimationEnd: (event: AnimationEvent<Element>) => void;
}
