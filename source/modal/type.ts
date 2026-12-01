import type { DialogProperties } from "@sharadox/graphical-user-interface-web-library/dialog/type";

/** The class names a modal's own style sheet gives its pieces: the `dialog` element, its `panel` and its `title`. */
export interface ModalClassNames {
  dialog: string;
  panel: string;
  title: string;
}

/**
 * A modal: a dialog's properties, plus the class names of the piece built on it (a dialog in the middle of the
 * screen, a drawer at an edge) and attributes for its `dialog` element (where it sits, how far it reaches).
 */
export interface ModalProperties extends DialogProperties {
  classes: ModalClassNames;
  /** Attributes on the `dialog` element itself (`data-edge`, say). */
  attributes?: Record<string, string>;
}
