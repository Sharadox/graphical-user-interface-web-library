import type { FocusEvent, MouseEvent } from "react";
import { Icon } from "@sharadox/icon-web-library/icon";
import { classNames } from "@sharadox/web-library/class-name";
import { focusedByPointer } from "@sharadox/graphical-user-interface-web-library/focus-source";
import { responsiveAttributes } from "@sharadox/graphical-user-interface-web-library/responsive";
import type { Responsive } from "@sharadox/graphical-user-interface-web-library/responsive/type";
import { Spinner } from "@sharadox/graphical-user-interface-web-library/spinner";
import { GlowLayer } from "@sharadox/graphical-user-interface-web-library/glow-layer";
import { Indicator } from "@sharadox/graphical-user-interface-web-library/indicator";
import type { BoxLook, BoxProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import styles from "./index.module.scss";

/** Each look and the attribute that carries it to the interface's style sheet. */
const LOOK_ATTRIBUTES: ReadonlyArray<[keyof BoxLook, string]> = [
  ["variant", "data-variant"],
  ["background", "data-background"],
  ["backgroundColor", "data-background-color"],
  ["color", "data-color"],
  ["colorStyle", "data-style-color"],
  ["corner", "data-style-corner"],
  ["line", "data-style-line"],
  ["outline", "data-outline"],
  ["size", "data-size"],
  ["direction", "data-direction"],
  ["justify", "data-justify"],
  ["align", "data-align"],
  ["textAlign", "data-text-align"],
  ["wrap", "data-wrap"],
  ["gap", "data-gap"],
  ["padding", "data-padding"],
];

/** The elements that hold nothing. */
const VOID_ELEMENTS = new Set([
  "area",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);

/** The elements a click does something on. */
const PRESSABLE_ELEMENTS = new Set(["button", "label", "summary"]);

/** The roles a click does something on. */
const PRESSABLE_ROLES = new Set([
  "button",
  "link",
  "tab",
  "option",
  "switch",
  "checkbox",
  "radio",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "treeitem",
]);

/** Whether a click on a box does something: a button, a label, a link with an address, a handler, a pressed role. */
function pressable(element: unknown, attributes: Record<string, unknown>): boolean {
  return (
    PRESSABLE_ELEMENTS.has(element as string) ||
    attributes.href !== undefined ||
    attributes.onClick !== undefined ||
    PRESSABLE_ROLES.has(attributes.role as string)
  );
}

/** What takes a click of its own inside a field: its control, a section's button, an option of an open list. */
const CONTROL = "input, textarea, select, button, a[href], label, [role], [tabindex]";

/** What a prefix or a suffix can be pressed or focused through (not a labelled icon, which has a role). */
const SECTION_CONTROL = "input, textarea, select, button, a[href], [tabindex]";

/** How far a point is from a section's rectangle (0 inside it). */
function distance(section: Element, x: number, y: number) {
  const { left, right, top, bottom } = section.getBoundingClientRect();
  return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
}

/**
 * A field is pressable on its whole surface: a click anywhere outside a control of its own (its border, a section's
 * padding, a prefix or suffix that is only an icon) goes to the section under the pointer (the nearest along any
 * direction, the content on a tie) and focuses its control, and presses it when the control is a button; a section
 * without one leaves it to the content's control.
 */
function pressControl(event: MouseEvent<HTMLElement>) {
  const box = event.currentTarget;
  const target = event.target as Element;
  const own = target.closest(CONTROL);
  if (own && own !== box && box.contains(own)) return;
  const content = box.querySelector(':scope > [data-section="content"]')!;
  const sections = [content, ...box.querySelectorAll(':scope > [data-section]:not([data-section="content"])')];
  const section =
    sections.find((each) => each.contains(target)) ??
    sections.reduce((nearest, each) =>
      distance(each, event.clientX, event.clientY) < distance(nearest, event.clientX, event.clientY) ? each : nearest,
    );
  const control =
    (section === content ? null : section.querySelector<HTMLElement>(SECTION_CONTROL)) ??
    content.querySelector<HTMLElement>(CONTROL);
  if (!control) return;
  // A button takes the focus as a press on it would, so the keyboard goes on from it.
  control.focus();
  if (control instanceof HTMLButtonElement) control.click();
}

/** A field's focus moving in, from outside or between its own controls: marked when a pointer moved it. */
function markFocus(event: FocusEvent<HTMLElement>) {
  event.currentTarget.toggleAttribute("data-pointer-focus", focusedByPointer());
}

/** A field's focus leaving it altogether: the next focus decides again. */
function unmarkFocus(event: FocusEvent<HTMLElement>) {
  if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.removeAttribute("data-pointer-focus");
}

/** The attributes for a set of looks, each for every width or per breakpoint. */
export function lookAttributes(look: BoxLook): Record<string, string> {
  return Object.assign(
    {},
    ...LOOK_ATTRIBUTES.map(([key, name]) =>
      responsiveAttributes(name, look[key] as Responsive<string | number> | undefined),
    ),
  );
}

/** What a piece's parts take from it: the looks that make them one piece. */
const INHERITED = ["color", "colorStyle", "corner", "line", "size", "glass"] as const;

/**
 * A shallow copy of a piece's properties without the ones set to `undefined`, so spreading the caller's properties
 * over a piece's defaults never wipes a default with a value that was only forwarded, never chosen.
 *
 * @example
 * <Box variant="filled" color="index" {...defined(base)} />
 */
export function defined<Properties extends object>(properties: Properties): Properties {
  return Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined)) as Properties;
}

/**
 * A part's properties (a select's options panel, a dialog's close button): its piece's color, color style, corner,
 * line, size and glass, then the part's own, which win (one set to `undefined` keeps the inherited one). Variant,
 * state, glow and layout stay each box's own.
 *
 * @example
 * <Listbox {...partProperties(properties, properties.listbox)} />
 */
export function partProperties(piece: PartProperties, part: PartProperties | undefined): PartProperties {
  const inherited = Object.fromEntries(
    INHERITED.filter((key) => piece[key] !== undefined).map((key) => [key, piece[key]]),
  );
  return { ...inherited, ...defined(part ?? {}) };
}

/**
 * Whether a variant is filled, for every width or at any breakpoint.
 *
 * @example
 * isFilled({ base: "outlined", 960: "filled" }); // true
 */
export function isFilled(variant: unknown): boolean {
  return (
    variant === "filled" ||
    (typeof variant === "object" && variant !== null && Object.values(variant).includes("filled"))
  );
}

/**
 * A part drawn on its piece, inside it (a dialog's close button, a card's body, a number field's minus): its piece's
 * look like `partProperties`, but on a filled piece (at any breakpoint) the text on its fill (`color="inherit"`) in
 * place of the piece's color, so it shows on the fill; inherit follows the piece's look at each breakpoint. A color of
 * the part's own wins. A part floating beside its piece (a list, a tip's bubble) takes `partProperties`.
 *
 * @example
 * <Button variant="transparent" {...insidePartProperties(base, closeButton)} />
 */
export function insidePartProperties(piece: PartProperties, part: PartProperties | undefined): PartProperties {
  return partProperties(insideLook(piece), part);
}

/**
 * The look a piece hands what is drawn inside it: its own, but on its fill (filled at any breakpoint) the text on it
 * (`color="inherit"`) in place of its color.
 *
 * @example
 * fieldParts(insideLook(base), parts);
 */
export function insideLook<Piece extends PartProperties>(piece: Piece): Piece {
  return isFilled(piece.variant) ? { ...piece, color: "inherit" } : piece;
}

type Handler = (event: { defaultPrevented?: boolean } | undefined, ...rest: unknown[]) => unknown;

/**
 * A piece's own properties over the caller's: its own win (roles, ids, what makes it work), except its event
 * handlers, which join the caller's instead of replacing them: the caller's runs first, then the piece's, unless the
 * caller prevented the event's default. The caller's properties set to `undefined` are left out.
 *
 * @example
 * <Box {...ownProperties(base, { role: "tab", onClick: choose })} />
 */
export function ownProperties<Caller extends object, Own extends object>(caller: Caller, own: Own): Caller & Own {
  const merged = { ...defined(caller), ...own } as Record<string, unknown>;
  for (const [key, handler] of Object.entries(own)) {
    const theirs = (caller as Record<string, unknown>)[key];
    if (!/^on[A-Z]/.test(key) || typeof handler !== "function" || typeof theirs !== "function") continue;
    merged[key] = (event: Parameters<Handler>[0], ...rest: unknown[]) => {
      (theirs as Handler)(event, ...rest);
      if (!event?.defaultPrevented) return (handler as Handler)(event, ...rest);
    };
  }
  return merged as Caller & Own;
}

/**
 * The base of every piece: a flex box, centered on both axes and in its text unless told otherwise, wearing any
 * variant (and background), color, color style, corner, line and size, each for every width or per breakpoint, with an optional
 * prefix and suffix section (at least square). A box a click does something on follows the pointer (the hover and
 * pressed looks, in every variant) and any other is enabled, unless a `state` is set; only the first shows the hand
 * cursor; `interactive` also
 * sections its content; while loading, the spinner covers its content, which keeps its size and its name. Each modification
 * adds to any look on its own: `glass` (on by default), `opaqueTransparency` (the alpha of its see-through backgrounds
 * mirrored, flat or a gradient's, at rest, hovered and pressed: 15% becomes 85%; never its border, text or anything
 * else; on by default on what floats over the page) and `glow`, a light that moves toward the
 * pointer, outside the box or inside it, resting where its `horizontal` and `vertical` positions say. An `icon` sits first in the content.
 * An `indicator` (a dot, a count, any short content) sits over any corner or edge of it, its last child.
 *
 * @example
 * <Box variant="outlined" color="brand" padding={16} direction={{ base: "top-to-bottom", 960: "left-to-right" }}>…</Box>
 * <Box as="button" aria-label="Inbox, 3 unread" indicator={{ count: 3 }}>Inbox</Box>
 * <Box variant="outlined" backgroundColor="background" opaqueTransparency>A panel over the page</Box>
 */
export function Box(properties: BoxProperties) {
  const {
    as: Element = "div",
    prefix,
    suffix,
    square,
    field,
    state,
    glass = true,
    glow: glowing = false,
    opaqueTransparency = false,
    icon,
    indicator,
    className,
    children,
    ...rest
  } = properties;
  const interactive = properties.interactive || field;
  // A pressable box follows the pointer (hover and pressed looks) unless a state is set; interactive adds the sections.
  const look: BoxLook = {};
  const element: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (key === "interactive") continue;
    if (LOOK_ATTRIBUTES.some(([name]) => name === key)) look[key as keyof BoxLook] = value as never;
    else element[key] = value;
  }
  const sectioned = prefix !== undefined || suffix !== undefined || square || interactive || icon !== undefined;
  const isPressable = field || pressable(Element, element);
  // A box a click does something on follows the pointer by default; any other is enabled. A state passed wins.
  const currentState = state ?? (isPressable ? "index" : "enabled");
  const options = glowing === true ? {} : glowing || {};
  // A void element (an hr, an img) holds nothing, not even its glow: it glows outside.
  const glowBoundary = VOID_ELEMENTS.has(Element as string) ? "outside" : (options.boundary ?? "outside");
  const glow = glowing && (
    <GlowLayer
      attributes={{
        ...lookAttributes({ color: look.color, colorStyle: look.colorStyle }),
        ...responsiveAttributes("data-glow-horizontal", options.horizontal),
        ...responsiveAttributes("data-glow-vertical", options.vertical),
        ...(options.cursor && { "data-glow-cursor": "" }),
      }}
      boundary={glowBoundary}
    />
  );
  const inside = glowBoundary === "inside" && glow;
  // An indicator over the box, last: the box's color style, corner, line and glass, then its own; a void element
  // holds none.
  const mark = indicator && !VOID_ELEMENTS.has(Element as string) && (
    <Indicator
      {...defined({
        colorStyle: look.colorStyle,
        corner: look.corner,
        line: look.line,
        glass: properties.glass,
      })}
      {...(indicator === true ? {} : indicator)}
    />
  );
  const onClick = element.onClick as ((event: MouseEvent<HTMLElement>) => void) | undefined;
  const onFocus = element.onFocus as ((event: FocusEvent<HTMLElement>) => void) | undefined;
  const onBlur = element.onBlur as ((event: FocusEvent<HTMLElement>) => void) | undefined;
  const held = (
    <>
      {inside}
      {sectioned ? (
        <>
          {prefix !== undefined && (
            <span className={styles.section} data-section="prefix">
              {prefix}
            </span>
          )}
          <span className={styles.content} data-section="content">
            {icon && <Icon name={icon} />}
            {children}
          </span>
          {suffix !== undefined && (
            <span className={styles.section} data-section="suffix">
              {suffix}
            </span>
          )}
          {currentState === "loading" && <Spinner className={styles.spinner} />}
        </>
      ) : (
        children
      )}
      {mark}
    </>
  );
  const box = (
    <Element
      {...element}
      {...(field && {
        onClick: (event: MouseEvent<HTMLElement>) => {
          onClick?.(event);
          // A handler that prevented the default keeps the press its own.
          if (!event.defaultPrevented) pressControl(event);
        },
        onFocus: (event: FocusEvent<HTMLElement>) => {
          onFocus?.(event);
          markFocus(event);
        },
        onBlur: (event: FocusEvent<HTMLElement>) => {
          onBlur?.(event);
          unmarkFocus(event);
        },
      })}
      className={classNames(styles.box, className)}
      {...lookAttributes(look)}
      {...(square && { "data-square": "" })}
      {...(field && { "data-field": "" })}
      {...(!glass && { "data-glass": "false" })}
      {...(opaqueTransparency && { "data-opaque-transparency": "" })}
      {...(glowing && { "data-glow-boundary": glowBoundary })}
      data-interactive=""
      data-state={currentState}
      {...(isPressable && { "data-pressable": "" })}
      {...(currentState === "disabled" && { "aria-disabled": "true" })}
      {...(currentState === "loading" && { "aria-busy": "true" })}
      // Holding nothing, it passes no children at all, so it can be a void element (an hr, an img).
      {...((inside || sectioned || mark || children !== undefined) && { children: held })}
    />
  );
  if (!glow || inside) return box;
  return (
    <>
      {box}
      {glow}
    </>
  );
}
