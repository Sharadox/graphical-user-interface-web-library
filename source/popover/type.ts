import type { ReactElement, ReactNode } from "react";
import type {
  BaseProperties,
  HorizontalPositionName,
  VerticalPositionName,
} from "@sharadox/graphical-user-interface-web-library/box/type";

/** What a popover's trigger takes, so it opens the panel and says so to assistive technology. */
export interface PopoverTriggerAttributes {
  id: string;
  "aria-haspopup": "dialog";
  "aria-expanded": boolean;
  /** The panel's id, while it is open. */
  "aria-controls"?: string;
  /** While it is open: a `Button` looks pressed (active) and still takes presses, like a select's button while its list is. */
  chosen?: true;
  /** Opens the panel, or closes it. */
  onClick: (event: { defaultPrevented: boolean }) => void;
  /** Escape closes the panel. */
  onKeyDown: (event: { key: string }) => void;
}

/** What a popover's content can do: close it, the focus going back to its trigger. */
export interface PopoverControls {
  close: () => void;
}

/**
 * A popover builds on Box: every base property reaches its panel and wins over its defaults; its own properties say
 * what opens it, where it sits and how it holds the focus.
 */
export interface PopoverProperties extends Omit<BaseProperties, "children"> {
  /**
   * What opens it: a function drawing it with the attributes it must take, or an element, which takes them (its own
   * click and key handlers run first; one that prevents the default keeps the popover's from running).
   */
  trigger: ((attributes: PopoverTriggerAttributes) => ReactNode) | ReactElement;
  /** What the panel holds: anything, or a function given what closes it. */
  children: ReactNode | ((controls: PopoverControls) => ReactNode);
  /** Open or closed, decided by the caller (told of each change through `onOpenChange`). */
  open?: boolean;
  /** Open at first, when the popover decides itself. */
  defaultOpen?: boolean;
  /** Told when it opens or closes (or is asked to, controlled). */
  onOpenChange?: (open: boolean) => void;
  /**
   * The focus stays inside its panel (Tab goes around it) until it closes, and assistive technology is told the rest
   * of the page is out of reach (`aria-modal`). Off by default: the focus leaving it closes it.
   */
  modal?: boolean;
  /** Where it sits across its trigger: `aligned` (its start edge on the trigger's, the default), `start` and `end` beside it, `center`, `left`, `right`. */
  horizontal?: HorizontalPositionName | "aligned";
  /** Where it sits down its trigger: `end` (below, the default), `start` (above), `center`, `top`, `bottom`. */
  vertical?: VerticalPositionName;
}
