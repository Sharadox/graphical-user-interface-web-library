"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FocusEvent, type KeyboardEvent } from "react";
import { classNames } from "@sharadox/web-library/class-name";
import { Flag } from "@sharadox/icon-web-library/flag";
import type { FlagCountry } from "@sharadox/icon-web-library/flag-svg";
import { Icon } from "@sharadox/icon-web-library/icon";
import {
  Box,
  defined,
  insidePartProperties,
  isFilled,
  ownProperties,
  partProperties,
} from "@sharadox/graphical-user-interface-web-library/box";
import type { PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import { Combobox } from "@sharadox/graphical-user-interface-web-library/combobox";
import type { ComboboxProperties } from "@sharadox/graphical-user-interface-web-library/combobox/type";
import { controlAria, splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";
import { Field, fieldParts } from "@sharadox/graphical-user-interface-web-library/field";
import {
  floatingBackgroundColor,
  floatingVariant,
} from "@sharadox/graphical-user-interface-web-library/floating-variant";
import type { ListboxOption } from "@sharadox/graphical-user-interface-web-library/listbox/type";
import {
  DIAL_CODES,
  internationalPhoneNumber,
  readPhoneNumber,
} from "@sharadox/graphical-user-interface-web-library/phone-number";
import type { PhoneFieldProperties } from "@sharadox/graphical-user-interface-web-library/phone-field/type";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";
import { useTopLayer } from "@sharadox/graphical-user-interface-web-library/top-layer";
import styles from "./index.module.scss";

const EVERY_COUNTRY = Object.keys(DIAL_CODES) as FlagCountry[];

// The page's language and the browser's never change under a mounted field; read on the client, none on the server.
const unsubscribed = () => () => {};
const pageLanguage = () => document.documentElement.lang;
const browserLanguages = () => navigator.languages.join(",");
const serverLanguage = () => "";

/** A locale the browser can read: the one given, or English. */
function readable(locale: string): Intl.Locale {
  try {
    return new Intl.Locale(locale);
  } catch {
    return new Intl.Locale("en");
  }
}

/** The country a language tag names (`pt-PT`, `en-GB`); none for a language alone (`pt`) or one it can't read. */
function regionOf(language: string): FlagCountry | undefined {
  const region = readable(language).region;
  return region !== undefined && region in DIAL_CODES ? (region as FlagCountry) : undefined;
}

/** The number in E.164 of a country and a national number; none without a country. */
const numberOf = (country: FlagCountry | undefined, text: string) =>
  country ? internationalPhoneNumber(country, text) : "";

/**
 * A phone field: the national number in a `tel` input (`autoComplete="tel"`, `inputMode="tel"`), its country in a
 * button in the prefix (an action: a section of its own) showing its flag and calling code. The button opens a panel
 * under the field (a dialog, in the top layer) with a `Combobox` of the countries, named in the page's language (or
 * `locale`'s, through `Intl.DisplayNames`), each with its flag and code; typing a name or a code finds one, choosing it
 * closes the panel and puts the focus back in the number. Escape, a press outside or the focus leaving close it. A full
 * international number typed, pasted or filled in by the browser (`+44 7911…`, `0044…`) picks its country and keeps
 * the national number. The value is E.164 (`+351912345678`), with its parts (`onChange(value, parts)`), and goes in a
 * hidden field named `name`. The country at first is guessed: the first of the browser's languages naming a region
 * (`en-GB`), else the region of `locale` or the page's language (`pt-PT`; a language alone names none); else
 * `fallbackCountry` (a local company's own); else none (a phone where the flag goes, no code, the value `""` until a
 * country is picked or a full international number typed). `defaultCountry` forces one. Its `rules` check the E.164
 * value (see `Field`). No formatting library: a compact table of calling codes (`phone-number`).
 *
 * It builds on Box: every base property goes to its outlined index field box and wins over its defaults (but `prefix`,
 * its country button); every `aria-*` goes to the input. Its parts, each with every base property after the field
 * box's color, color style, corner, line, size and glass: `container`, `labelBox`, `hintBox`, `errorBox`,
 * `countryButton` (transparent with no background, index, in the index state; the error's color with an error; on a
 * filled field the text on its fill), `countryPanel` (the field box's variant, active on the background color's tint with opaque transparency
 * like every floating panel) and `countryCombobox`.
 *
 * @example
 * <PhoneField label="Phone" name="phone" fallbackCountry="PT" countryLabel="Country" />
 */
export function PhoneField(properties: PhoneFieldProperties) {
  const {
    label,
    hideLabel,
    hint,
    error,
    rules,
    validityMessages,
    id,
    value,
    defaultValue,
    onChange,
    defaultCountry,
    fallbackCountry,
    countries = EVERY_COUNTRY,
    locale: givenLocale,
    name,
    placeholder,
    disabled,
    required,
    countryLabel = "Country",
    countryEmpty = "No country found.",
    container,
    labelBox,
    hintBox,
    errorBox,
    countryButton,
    countryPanel,
    countryCombobox,
    ...given
  } = properties;
  // Aria attributes go to the input, which a screen reader reads; everything else to the field box.
  const { aria, rest: base } = splitAria(given);
  const page = useSyncExternalStore(unsubscribed, pageLanguage, serverLanguage);
  const browser = useSyncExternalStore(unsubscribed, browserLanguages, serverLanguage);
  const locale = readable(givenLocale || page || browser.split(",")[0] || "en");
  const tag = locale.toString();
  // The country guessed: the first of the browser's languages naming one, else the locale's (given, or the page's).
  const guessed = [...browser.split(","), givenLocale ?? page].map(regionOf).find(Boolean);
  const read = (number: string | undefined, preferred?: FlagCountry) => {
    const found = readPhoneNumber(number ?? "", preferred);
    return { country: found?.country ?? preferred, text: found?.nationalNumber ?? "" };
  };
  // Its country stays unset (following the guess, which the browser only gives once it runs) until one is chosen,
  // typed or given.
  const [state, setState] = useState<{ country?: FlagCountry; text: string }>(() =>
    read(value ?? defaultValue, defaultCountry),
  );
  const country = state.country ?? guessed ?? fallbackCountry;
  const { text } = state;
  // Controlled: a value from outside that isn't what the field holds is read again.
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (value !== undefined && value !== numberOf(country, text)) setState(read(value, country));
  }
  const [open, setOpen] = useState(false);
  const presence = usePresence(open);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useTopLayer(panel, presence.present, { matchWidth: true });

  const names = useMemo(() => new Intl.DisplayNames([tag], { type: "region" }), [tag]);
  const nameOf = (each: FlagCountry) => names.of(each)!;
  const options = useMemo<ListboxOption[]>(() => {
    const order = new Intl.Collator(tag);
    return countries
      .map((each) => ({ each, name: names.of(each)! }))
      .sort((first, second) => order.compare(first.name, second.name))
      .map(({ each, name: countryName }) => ({
        value: each,
        label: `${countryName} +${DIAL_CODES[each]}`,
        content: (
          <>
            <span className={styles.country}>
              <Flag country={each} />
              {countryName}
            </span>
            <span className={styles.code}>+{DIAL_CODES[each]}</span>
          </>
        ),
      }));
  }, [countries, names, tag]);

  useEffect(() => {
    if (!open) return;
    const search = panel.current!.querySelector<HTMLInputElement>('[role="combobox"]')!;
    search.focus();
    search.select();
    const outside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const update = (next: { country?: FlagCountry; text: string }) => {
    setState(next);
    onChange?.(numberOf(next.country, next.text), {
      country: next.country,
      dialCode: next.country ? DIAL_CODES[next.country] : "",
      nationalNumber: next.text,
    });
  };
  const e164 = numberOf(country, text);

  return (
    <Field
      {...container}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      rules={rules}
      validityMessages={validityMessages}
      value={e164}
      id={id}
      {...fieldParts(base, { labelBox, hintBox, errorBox })}
    >
      {(control) => {
        // Index by default, the error's color while the error list shows.
        const invalid = control["aria-invalid"] === true;
        const color = invalid ? "error" : "index";
        // While it has errors, the error color over any color passed; fixed, the passed one comes back.
        const look = invalid ? { ...base, color: "error" } : base;
        const panelProperties = partProperties(defined(look), {
          variant: floatingVariant(base),
          ...defined(countryPanel ?? {}),
        });
        // Inside a filled panel, its search takes the text on the fill.
        const inside: PartProperties = isFilled(panelProperties.variant)
          ? { ...panelProperties, color: "inherit" }
          : panelProperties;
        return (
          <div ref={root} className={styles.anchor}>
            {name && <input type="hidden" name={name} value={e164} />}
            <Box
              field
              variant="outlined"
              color={color}
              size={32}
              state={disabled ? "disabled" : undefined}
              {...defined(look)}
              prefix={
                <Button
                  variant="transparent"
                  background="none"
                  color={color}
                  size={32}
                  state="index"
                  gap={4}
                  {...(ownProperties(insidePartProperties(look, countryButton as PartProperties), {
                    ref: button,
                    disabled: Boolean(disabled || countryButton?.disabled),
                    // Without a country, it is just the country button: a phone where the flag goes, no code.
                    "aria-label": country
                      ? `${countryLabel}: ${nameOf(country)} (+${DIAL_CODES[country]})`
                      : countryLabel,
                    "aria-haspopup": "dialog",
                    "aria-expanded": open,
                    "aria-controls": `${control.id}-countries`,
                    onClick: () => setOpen(!open),
                  }) as Partial<ButtonProperties>)}
                >
                  {country ? (
                    <>
                      <Flag country={country} />
                      <span className={styles.code}>+{DIAL_CODES[country]}</span>
                    </>
                  ) : (
                    <Icon name="call" />
                  )}
                  <Icon name="chevron-down" />
                </Button>
              }
              className={classNames(styles.field, base.className)}
            >
              <input
                {...controlAria(aria, control)}
                ref={input}
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder={placeholder}
                disabled={disabled}
                required={required}
                value={text}
                onChange={(event) => {
                  const typed = event.target.value;
                  const found = readPhoneNumber(typed, country);
                  update(found ? { country: found.country, text: found.nationalNumber } : { country, text: typed });
                }}
                className={styles.input}
              />
            </Box>
            {presence.present && (
              <Box
                variant="outlined"
                color="index"
                size={32}
                state="active"
                direction="top-to-bottom"
                align="stretch"
                padding={12}
                opaqueTransparency
                ref={panel}
                {...ownProperties(panelProperties, {
                  role: "dialog",
                  id: `${control.id}-countries`,
                  popover: "manual",
                  "aria-label": countryLabel,
                  ...(presence.leaving && { "data-leaving": "" }),
                  onAnimationEnd: presence.onAnimationEnd,
                  onKeyDown: (event: KeyboardEvent) => {
                    if (event.key !== "Escape") return;
                    event.preventDefault();
                    setOpen(false);
                    button.current!.focus();
                  },
                  onBlur: (event: FocusEvent) => {
                    if (!panel.current!.contains(event.relatedTarget as Node | null)) setOpen(false);
                  },
                  className: classNames(styles.panel, countryPanel?.className),
                })}
                backgroundColor={floatingBackgroundColor({
                  variant: panelProperties.variant ?? "outlined",
                  color: panelProperties.color,
                  backgroundColor: panelProperties.backgroundColor,
                })}
              >
                <Combobox
                  label={countryLabel}
                  options={options}
                  empty={countryEmpty}
                  {...(ownProperties(partProperties(inside, countryCombobox as PartProperties), {
                    value: country ?? "",
                    onChange: (chosen: string) => {
                      update({ country: chosen as FlagCountry, text });
                      setOpen(false);
                      input.current!.focus();
                    },
                  }) as Partial<ComboboxProperties>)}
                />
              </Box>
            )}
          </div>
        );
      }}
    </Field>
  );
}
