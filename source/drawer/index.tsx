"use client";
import { Modal } from "@sharadox/graphical-user-interface-web-library/modal";
import type { ModalClassNames } from "@sharadox/graphical-user-interface-web-library/modal/type";
import type { DrawerProperties } from "@sharadox/graphical-user-interface-web-library/drawer/type";
import styles from "./index.module.scss";

/**
 * A side sheet sliding in from an edge of the screen (`edge`: `end` by default, `start`, following the text's
 * direction, or the `left`, `right`, `top` or `bottom` side), as long as that edge and reaching `extent` from it
 * (`small` 320, `medium` 400, `large` 560 pixels, or `full`), never more than the screen. It is a `Dialog` at an edge,
 * built on the same `Modal`: the browser's own modal dialog (focus inside, the page behind inert and held still,
 * Escape, the close button or a click on the backdrop close it), named by its title, on a dialog's backdrop. It leaves
 * the way it came, sliding back to its edge before it closes; under reduced motion it neither slides in nor out. The
 * corners against its edge are square; its open side follows the corner style.
 *
 * It builds on Box: every base property reaches its panel (outlined, index and active by default, on the `background`
 * color's see-through tint with opaque transparency, its alphas mirrored, on its panel and its backdrop alike
 * (`opaqueTransparency={false}` turns it off for both), like every floating panel, a filled one in its own fill; a
 * column padded 24, its content starting at the top: `justify="start"`) and wins. Its parts, `header` (the title and the close button) and `closeButton` (transparent by default), take the panel's color
 * (the text on its fill when filled), color style, corner, line, size and glass, then their own.
 *
 * @example
 * <Drawer open={filtering} onClose={() => setFiltering(false)} title="Filters" closeLabel="Close" edge="start">…</Drawer>
 * <Drawer open={open} onClose={close} title="Done" closeLabel="Close" justify="center">…</Drawer>
 */
export function Drawer({ edge = "end", extent = "medium", ...properties }: DrawerProperties) {
  return (
    <Modal
      // Its content starts at the top (its block start), unless another `justify` is passed.
      justify="start"
      {...properties}
      classes={styles as unknown as ModalClassNames}
      attributes={{ "data-edge": edge, "data-extent": extent }}
    />
  );
}
