"use client";
import Link from "next/link";
import { useContext, type MouseEvent } from "react";
import { Box, defined } from "@sharadox/graphical-user-interface-web-library/box";
import { ButtonDefault } from "@sharadox/graphical-user-interface-web-library/button-default";
import { FormContext } from "@sharadox/graphical-user-interface-web-library/form-context";
import type { BoxState } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";

/**
 * The button: a `<button>`, or with `href` a link (next/link's `Link`, or the site's own `link`) that looks the same,
 * so the two can never drift apart. It builds on Box: every base property works (any variant, color, color style,
 * corner, line and size, each per breakpoint too, a prefix and a suffix section, one square icon, glass, glow,
 * layout) and wins over its defaults (outlined, index; a submit button filled, brand; or a `ButtonDefault` around it). Its tag stays its own, for the keyboard. While `loading` it
 * shows the spinner, is marked busy and ignores clicks, so an action never runs twice; a set `active` state (the
 * current page, say) ignores them too, while a `chosen` one (a tab, an option, a day) shows the same active look and
 * still takes clicks and focus; disabled, a link loses its address. It is a client component (it handles
 * clicks), so a server page can use it with serializable properties. In a `Form` that is sending, a submit button is
 * busy and any other disabled.
 *
 * @example
 * <Button type="submit" loading={saving}>Save</Button>
 * <Button href="/en/contact" variant="outlined">Contact</Button>
 * <Button square icon="close" variant="transparent" aria-label="Close" />
 */
export function Button(properties: ButtonProperties) {
  const {
    state,
    loading: ownLoading = false,
    disabled: ownDisabled = false,
    chosen = false,
    onClick,
    link: Anchor = Link,
    href,
    type,
    ...base
  } = properties;
  // In a sending form, a submit button is busy and any other disabled (a link goes on as it is).
  const sending = (useContext(FormContext)?.pending ?? false) && href === undefined;
  const loading = ownLoading || (sending && type === "submit");
  const disabled = ownDisabled || (sending && type !== "submit");
  // The defaults of the piece it sits in (the bar's actions), over its own.
  const inherited = useContext(ButtonDefault);
  // Its tag is its own: a real button for the keyboard, or the link component.
  delete (base as { as?: unknown }).as;
  // Chosen (a tab, an option, a day): active whatever state is set, unless disabled or busy; it still takes clicks.
  const shownChosen = chosen && !disabled && !loading;
  const currentState: BoxState = shownChosen
    ? "active"
    : (state ?? (disabled ? "disabled" : loading ? "loading" : "index"));
  // Pressed for good (a set active state), busy or disabled: a click does nothing.
  const ignored =
    !shownChosen && (currentState === "active" || currentState === "loading" || currentState === "disabled");
  const click = (event: MouseEvent<HTMLElement>) => {
    if (ignored) event.preventDefault();
    else (onClick as ((event: MouseEvent<HTMLElement>) => void) | undefined)?.(event);
  };
  // A form's submit button is its main action: filled in brand, unless the piece around it or the caller says otherwise.
  const submit = type === "submit";
  const box = {
    variant: submit ? ("filled" as const) : ("outlined" as const),
    color: submit ? "brand" : "index",
    ...defined(inherited),
    ...defined(base),
    interactive: true,
    state: currentState,
    onClick: click,
  };
  if (href === undefined) return <Box {...box} as="button" type={type ?? "button"} disabled={disabled} />;
  // A disabled link goes nowhere: no address, still announced as a link that is disabled.
  if (currentState === "disabled") return <Box {...box} as="a" role="link" />;
  return <Box {...box} as={Anchor} href={href} />;
}
