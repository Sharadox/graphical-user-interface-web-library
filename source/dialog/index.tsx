"use client";
import { Modal } from "@sharadox/graphical-user-interface-web-library/modal";
import type { DialogProperties } from "@sharadox/graphical-user-interface-web-library/dialog/type";
import styles from "./index.module.scss";

/**
 * A pop-up in the middle of the screen (the browser's own modal dialog, through `Modal`: focus stays inside, the page behind is
 * inert, held still with its scrollbar still drawn, while it is open and while it leaves), named by its title, closed by
 * Escape, its close button or a click on the backdrop. Its backdrop is the navigation bar's background (the
 * `background` color's see-through tint, its alpha mirrored with its panel's while opaque, glassed). It leaves the way it came: the panel and its backdrop fade away
 * backwards, still on top of the page, before it closes; only the panel fades (the dialog around it rises, never
 * see-through), so its glass keeps blurring the page behind all the way.
 *
 * It builds on Box: every base property reaches its panel (outlined, index and active by default, on the `background`
 * color's see-through tint with opaque transparency (its alphas mirrored: 15% becomes 85%; `opaqueTransparency={false}` turns it off) like every floating panel (a filled one in its own fill), glassed like any box; a column)
 * and wins. What is inside in index (every piece's default color: the close button, the caller's buttons) takes the
 * panel's color, whatever its variant; an index panel's running text is middleground (its title stays as it is). Its
 * parts, `header` (the
 * row holding the title and the close button) and `closeButton` (transparent by default), take the panel's color (on a
 * filled panel, the text on its fill: `inherit`), color style, corner, line, size and glass, then their own.
 *
 * @example
 * <Dialog open={asking} onClose={() => setAsking(false)} title="Check Your Email" closeLabel="Close">…</Dialog>
 */
export function Dialog(properties: DialogProperties) {
  return <Modal {...properties} classes={styles as unknown as { dialog: string; panel: string; title: string }} />;
}
