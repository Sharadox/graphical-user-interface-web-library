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

// The page's language never changes under a mounted field; read on the client, English on the server.
const unsubscribed = () => () => {};
const pageLocale = () => document.documentElement.lang || navigator.language;
const serverLocale = () => "en";

/** A locale the browser can read: the one given, or English. */
function readable(locale: string): Intl.Locale {
  try {
    return new Intl.Locale(locale);
  } catch {
    return new Intl.Locale("en");
  }
}

/** The country a locale's region is (`pt-PT`, or `pt` at its likeliest, Brazil), else the United States. */
function regionOf(locale: Intl.Locale): FlagCountry {
  const region = locale.maximize().region;
  return region !== undefined && region in DIAL_CODES ? (region as FlagCountry) : "US";
}

/**
 * A phone field: the national number in a `tel` input (`autoComplete="tel"`, `inputMode="tel"`), its country in a
 * button in the prefix (an action: a section of its own) showing its flag and calling code. The button opens a panel
 * under the field (a dialog, in the top layer) with a `Combobox` of the countries, named in the page's language (or
 * `locale`'s, through `Intl.DisplayNames`), each with its flag and code; typing a name or a code finds one, choosing it
 * closes the panel and puts the focus back in the number. Escape, a press outside or the focus leaving close it. A full
 * international number typed, pasted or filled in by the browser (`+44 7911…`, `0044…`) picks its country and keeps
 * the national number. The value is E.164 (`+351912345678`), with its parts (`onChange(value, parts)`), and goes in a
 * hidden field named `name`. No formatting library: a compact table of calling codes (`phone-number`).
 *
 * It builds on Box: every base property goes to its outlined index field box and wins over its defaults (but `prefix`,
 * its country button); every `aria-*` goes to the input. Its parts, each with every base property after the field
 * box's color, color style, corner, line, size and glass: `container`, `labelBox`, `hintBox`, `errorBox`,
 * `countryButton` (transparent with no background, index, in the index state; the error's color with an error; on a
 * filled field the text on its fill), `countryPanel` (the field box's variant, active on the background color's tint
 * like every floating panel) and `countryCombobox`.
 *
 * @example
 * <PhoneField label="Phone" name="phone" defaultCountry="PT" countryLabel="Country" />
 */
export function PhoneField(properties: PhoneFieldProperties) {
  const {
    label,
    hideLabel,
    hint,
    error,
    id,
    value,
    defaultValue,
    onChange,
    defaultCountry,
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
  const page = useSyncExternalStore(unsubscribed, pageLocale, serverLocale);
  const locale = readable(givenLocale ?? page);
  const tag = locale.toString();
  const read = (number: string | undefined, fallback: FlagCountry) => {
    const found = readPhoneNumber(number ?? "", fallback);
    return { country: found?.country ?? fallback, text: found?.nationalNumber ?? "" };
  };
  const [state, setState] = useState(() => read(value ?? defaultValue, defaultCountry ?? regionOf(locale)));
  const { country, text } = state;
  // Controlled: a value from outside that isn't what the field holds is read again.
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (value !== undefined && value !== internationalPhoneNumber(country, text)) setState(read(value, country));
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

  const update = (next: { country: FlagCountry; text: string }) => {
    setState(next);
    onChange?.(internationalPhoneNumber(next.country, next.text), {
      country: next.country,
      dialCode: DIAL_CODES[next.country],
      nationalNumber: next.text,
    });
  };
  const color = error === undefined ? "index" : "error";
  const e164 = internationalPhoneNumber(country, text);
  const dial = DIAL_CODES[country];
  const panelProperties = partProperties(
    { ...(error !== undefined && { color: "error" }), ...defined(base) },
    { variant: floatingVariant(base), ...defined(countryPanel ?? {}) },
  );
  // Inside a filled panel, its search takes the text on the fill.
  const inside: PartProperties = isFilled(panelProperties.variant)
    ? { ...panelProperties, color: "inherit" }
    : panelProperties;

  return (
    <Field
      {...container}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      id={id}
      {...fieldParts(base, { labelBox, hintBox, errorBox })}
    >
      {(control) => (
        <div ref={root} className={styles.anchor}>
          {name && <input type="hidden" name={name} value={e164} />}
          <Box
            field
            variant="outlined"
            color={color}
            size="medium"
            state={disabled ? "disabled" : undefined}
            {...defined(base)}
            prefix={
              <Button
                variant="transparent"
                background="none"
                color={color}
                size="medium"
                state="index"
                gap={4}
                {...(ownProperties(insidePartProperties(base, countryButton as PartProperties), {
                  ref: button,
                  disabled: Boolean(disabled || countryButton?.disabled),
                  "aria-label": `${countryLabel}: ${nameOf(country)} (+${dial})`,
                  "aria-haspopup": "dialog",
                  "aria-expanded": open,
                  "aria-controls": `${control.id}-countries`,
                  onClick: () => setOpen(!open),
                }) as Partial<ButtonProperties>)}
              >
                <Flag country={country} />
                <span className={styles.code}>+{dial}</span>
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
              size="medium"
              state="active"
              direction="top-to-bottom"
              align="stretch"
              padding={12}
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
                  value: country,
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
      )}
    </Field>
  );
}
