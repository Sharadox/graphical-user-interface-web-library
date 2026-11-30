import type { ReactNode } from "react";
import type { FlagCountry } from "@sharadox/icon-web-library/flag-svg";
import type { BaseProperties, PartProperties } from "@sharadox/graphical-user-interface-web-library/box/type";
import type { ButtonProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import type { ComboboxProperties } from "@sharadox/graphical-user-interface-web-library/combobox/type";
import type { FieldParts } from "@sharadox/graphical-user-interface-web-library/field/type";

/** A phone number's parts: its country, that country's calling code (digits) and the national number as typed. */
export interface PhoneNumberParts {
  /** None while no country is chosen (no guess, no fallback): the value is then `""`. */
  country: FlagCountry | undefined;
  dialCode: string;
  nationalNumber: string;
}

/**
 * A phone field. It builds on Box: every base property goes to its field box (but `prefix`: its prefix is its country
 * button) and wins over its defaults; its parts take properties of their own.
 */
export interface PhoneFieldProperties
  extends Omit<BaseProperties, "children" | "id" | "prefix" | "defaultValue" | "onChange">, FieldParts {
  /** Controlled: the number in E.164 (`+351912345678`), or `""`. */
  value?: string;
  /** Uncontrolled: the number at first, in E.164. */
  defaultValue?: string;
  /** The number in E.164 (`""` without digits) and its parts, at every change of the number or the country. */
  onChange?: (value: string, parts: PhoneNumberParts) => void;
  /**
   * The country at first (its ISO 3166-1 alpha-2 code), when the value doesn't say, over any guess. Without it, the
   * country is guessed: the first of the browser's languages naming a region (`en-GB`), else the region of `locale`
   * (or of the page's language, `pt-PT`); else `fallbackCountry`; else none, and the person picks one.
   */
  defaultCountry?: FlagCountry;
  /**
   * The country when none can be guessed (a language alone, `pt`, names none): for a local company's site, its own
   * (`"PT"`). Without it, no country: the person picks one (or types a full international number).
   */
  fallbackCountry?: FlagCountry;
  /** The countries to choose from (every one with a calling code by default); listed by name either way. */
  countries?: readonly FlagCountry[];
  /** The language the countries are named in (`pt-PT`): the page's (`<html lang>`) by default. */
  locale?: string;
  /** With a name, the number goes in E.164 in a hidden field for forms. */
  name?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  /** Names the country button and its panel's search ("Country" by default). */
  countryLabel?: string;
  /** Shown in the panel's list when no country matches what was typed ("No country found." by default). */
  countryEmpty?: ReactNode;
  /** The box around the label, the field box and the messages (the field's column). */
  container?: PartProperties;
  /** The country button in the prefix (a transparent `Button` with no background): the field box's look first. */
  countryButton?: Partial<ButtonProperties>;
  /** The panel the country button opens: the field box's look first (its variant too), active, then these. */
  countryPanel?: PartProperties;
  /** The panel's country search (a `Combobox`): the panel's look first, then these. */
  countryCombobox?: Partial<ComboboxProperties>;
}
