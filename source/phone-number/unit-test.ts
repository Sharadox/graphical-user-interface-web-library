import { expect, test } from "vitest";
import { FLAG_SVGS } from "@sharadox/icon-web-library/flag-svg";
import {
  DIAL_CODES,
  internationalPhoneNumber,
  readPhoneNumber,
} from "@sharadox/graphical-user-interface-web-library/phone-number";

test("every country with a flag has its calling code, digits only", () => {
  expect(Object.keys(DIAL_CODES).sort()).toEqual(Object.keys(FLAG_SVGS).sort());
  for (const code of Object.values(DIAL_CODES)) expect(code).toMatch(/^[1-9]\d{0,2}$/);
  expect(DIAL_CODES.PT).toBe("351");
  expect(DIAL_CODES.US).toBe("1");
  expect(DIAL_CODES.GB).toBe("44");
  expect(DIAL_CODES.RU).toBe("7");
});

test("a national number becomes E.164: the calling code and its digits, a trunk zero dropped where it isn't dialled", () => {
  expect(internationalPhoneNumber("PT", "912 345 678")).toBe("+351912345678");
  expect(internationalPhoneNumber("GB", "07911 123456")).toBe("+447911123456");
  // Italy keeps its zero.
  expect(internationalPhoneNumber("IT", "06 1234 5678")).toBe("+390612345678");
  expect(internationalPhoneNumber("PT", " - ")).toBe("");
  // No more than the 15 digits a number may have.
  expect(internationalPhoneNumber("PT", "1234567890123456789")).toBe("+351123456789012");
});

test("an international number (with + or 00) is read as its country and national number", () => {
  expect(readPhoneNumber("+351 912 345 678")).toEqual({ country: "PT", nationalNumber: "912345678" });
  expect(readPhoneNumber("00 44 7911 123456")).toEqual({ country: "GB", nationalNumber: "7911123456" });
  expect(readPhoneNumber("(+1) 212-555-0100")).toEqual({ country: "US", nationalNumber: "2125550100" });
  // A code several countries share: the preferred one when it shares it, else the main one.
  expect(readPhoneNumber("+1 416 555 0100", "CA")).toEqual({ country: "CA", nationalNumber: "4165550100" });
  expect(readPhoneNumber("+1 416 555 0100", "PT")).toEqual({ country: "US", nationalNumber: "4165550100" });
  expect(readPhoneNumber("+7 700 000 0000", "KZ")!.country).toBe("KZ");
  expect(readPhoneNumber("+590 690 00 00 00")!.country).toBe("GP");
  // The longest code that fits: +1 268 is +1, +359 is Bulgaria (not +35).
  expect(readPhoneNumber("+359 88 123 4567")!.country).toBe("BG");
  // Not international, or no known code: nothing.
  expect(readPhoneNumber("912 345 678")).toBeUndefined();
  expect(readPhoneNumber("+999 1")).toBeUndefined();
  expect(readPhoneNumber("+")).toBeUndefined();
});
