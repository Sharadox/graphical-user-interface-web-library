import type { ValueFormat } from "@sharadox/graphical-user-interface-web-library/value-format/type";

/** Each number format made, by its locale and options: made once, as making one costs far more than using it. */
const formats = new Map<string, Intl.NumberFormat>();

/** The number format of a locale and options, made once. */
function numberFormat(locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale} ${JSON.stringify(options)}`;
  let format = formats.get(key);
  if (!format) formats.set(key, (format = new Intl.NumberFormat(locale, options)));
  return format;
}

/**
 * A value's text: a format of your own wins; then a currency, then a unit; else, where the value is a share of a range
 * (`share`, 0 to 1), that share as a percent, and otherwise the plain number, all in the locale (`en` by default).
 *
 * @example
 * formatValue(42, {}, 0.42); // "42%"
 * formatValue(12.5, { currency: "EUR" }); // "€12.50"
 * formatValue(80, { unit: "kilogram" }); // "80 kg"
 */
export function formatValue(value: number, options: ValueFormat, share?: number): string {
  const { locale = "en", currency, unit, unitDisplay, fractionDigits, format } = options;
  if (format) return format(value);
  const digits = fractionDigits === undefined ? {} : { maximumFractionDigits: fractionDigits };
  if (currency)
    return numberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: unitDisplay === "long" ? "name" : unitDisplay === "narrow" ? "narrowSymbol" : "symbol",
      ...digits,
    }).format(value);
  if (unit) return numberFormat(locale, { style: "unit", unit, unitDisplay, ...digits }).format(value);
  if (share !== undefined) return formatShare(share, options);
  return numberFormat(locale, digits).format(value);
}

/**
 * A share (0 to 1) as a percent, in the locale (`en` by default).
 *
 * @example
 * formatShare(0.25); // "25%"
 */
export function formatShare(share: number, { locale = "en", fractionDigits }: ValueFormat = {}): string {
  return numberFormat(locale, {
    style: "percent",
    ...(fractionDigits !== undefined && { maximumFractionDigits: fractionDigits }),
  }).format(share);
}
