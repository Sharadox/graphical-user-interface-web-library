"use client";
import { useEffect, useState, type AnimationEvent } from "react";
import type { Presence } from "@sharadox/graphical-user-interface-web-library/presence/type";

/** The longest a leaving animation may take before the piece goes anyway (reduced motion runs none). */
const LEAVING_MILLISECONDS = 400;

/**
 * Keeps a piece on the page while it leaves, so it goes out the way it came in (the `presence` style mixin runs its
 * coming animation backwards on `data-leaving`), then removes it. Opening again while it leaves brings it straight
 * back.
 *
 * @example
 * const { present, leaving, onAnimationEnd } = usePresence(open);
 * return present && <div data-leaving={leaving || undefined} onAnimationEnd={onAnimationEnd}>…</div>;
 */
export function usePresence(open: boolean): Presence {
  const [present, setPresent] = useState(open);
  const [leaving, setLeaving] = useState(false);
  if (open && (!present || leaving)) {
    setPresent(true);
    setLeaving(false);
  } else if (!open && present && !leaving) setLeaving(true);
  const go = () => {
    setPresent(false);
    setLeaving(false);
  };
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(go, LEAVING_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [leaving]);
  return {
    present,
    leaving,
    onAnimationEnd: (event: AnimationEvent<Element>) => {
      if (leaving && event.target === event.currentTarget) go();
    },
  };
}
