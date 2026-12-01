import { expect, test, vi } from "vitest";
import { formatShare, formatValue } from "@sharadox/graphical-user-interface-web-library/value-format";

test("a share of a range reads as a percent by default; elsewhere a plain number", () => {
  expect(formatValue(42, {}, 0.42)).toBe("42%");
  expect(formatValue(1234.5, {})).toBe("1,234.5");
  expect(formatValue(1234.5, { locale: "pt-PT" })).toBe("1234,5");
  expect(formatValue(0.5, { locale: "pt-PT" }, 0.125)).toBe("13%");
});

test("a currency, any unit, or a format of your own wins over the percent", () => {
  expect(formatValue(12.5, { currency: "EUR" }, 0.5)).toBe("€12.50");
  expect(formatValue(12.5, { currency: "EUR", locale: "pt-PT" })).toBe("12,50 €");
  expect(formatValue(80, { unit: "kilogram" }, 0.8)).toBe("80 kg");
  expect(formatValue(80, { unit: "kilogram", unitDisplay: "long" })).toBe("80 kilograms");
  expect(formatValue(80, { currency: "USD", unitDisplay: "long" })).toBe("80.00 US dollars");
  expect(formatValue(80, { currency: "CAD", unitDisplay: "narrow" })).toBe("$80.00");
  expect(formatValue(80, { format: (value) => `${value} points`, currency: "EUR" }, 0.8)).toBe("80 points");
  expect(formatValue(1 / 3, { fractionDigits: 2 })).toBe("0.33");
});

test("a share alone reads as a percent", () => {
  expect(formatShare(0.25)).toBe("25%");
  expect(formatShare(0.255, { locale: "pt-PT", fractionDigits: 1 })).toBe("25,5%");
});

test("each format is made once and kept: thousands of values never build thousands of formatters", () => {
  const made = vi.spyOn(Intl, "NumberFormat");
  for (let value = 0; value < 50; value++) {
    formatValue(value, { locale: "de", currency: "JPY" });
    formatValue(value, { locale: "de", unit: "meter" });
    formatValue(value, { locale: "de" });
    formatShare(value / 50, { locale: "de" });
  }
  expect(made.mock.calls.length).toBeLessThanOrEqual(4);
  made.mockRestore();
});
