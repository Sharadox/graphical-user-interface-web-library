"use client";
import { createContext } from "react";
import { DEFAULT_VALIDITY_MESSAGES } from "@sharadox/graphical-user-interface-web-library/validity-message";
import type {
  InterfaceWordsConfiguration,
  InterfaceWordsOverrides,
} from "@sharadox/graphical-user-interface-web-library/interface-words/type";

/**
 * The library's own words in English: what fields say of the browser's checks.
 *
 * @example
 * DEFAULT_INTERFACE_WORDS.validity.valueMissing; // "Fill in this field."
 */
export const DEFAULT_INTERFACE_WORDS: InterfaceWordsConfiguration = { validity: DEFAULT_VALIDITY_MESSAGES };

/**
 * A site's words for the library: the English ones with its translation merged over them, one group at a time.
 *
 * @example
 * export const WORDS = defineInterfaceWords({ validity: { valueMissing: "Preencha este campo.", tooShort: "Use pelo menos {minimum} caracteres." } });
 */
export function defineInterfaceWords(overrides: InterfaceWordsOverrides = {}): InterfaceWordsConfiguration {
  return { validity: { ...DEFAULT_INTERFACE_WORDS.validity, ...overrides.validity } };
}

/**
 * The library's words for everything inside, set once for a site (around its layout, per language): every field's
 * validity messages read them (a field's own `validityMessages` win). English without a provider.
 *
 * @example
 * <InterfaceWords.Provider value={locale === "pt" ? PORTUGUESE_WORDS : DEFAULT_INTERFACE_WORDS}>{children}</InterfaceWords.Provider>
 */
export const InterfaceWords = createContext<InterfaceWordsConfiguration>(DEFAULT_INTERFACE_WORDS);
