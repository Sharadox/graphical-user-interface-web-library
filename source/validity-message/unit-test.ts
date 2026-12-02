import { expect, test } from "vitest";
import {
  DEFAULT_VALIDITY_MESSAGES,
  fillMessage,
  validityMessage,
} from "@sharadox/graphical-user-interface-web-library/validity-message";
import type { ValidityControl } from "@sharadox/graphical-user-interface-web-library/validity-message/type";

/** A control from its markup. */
const control = (html: string) => {
  const holder = document.createElement("div");
  holder.innerHTML = html;
  return holder.firstElementChild as HTMLInputElement;
};

/** A control the browser found broken one way (for what the test page doesn't check itself). */
const broken = (
  flag: keyof ValidityState,
  attributes: Record<string, string> = {},
  type = "text",
): ValidityControl => ({
  willValidate: true,
  validationMessage: "The browser's words.",
  type,
  value: attributes.value ?? "",
  validity: { valid: false, [flag]: true } as unknown as ValidityState,
  getAttribute: (name) => attributes[name] ?? null,
});

const say = (html: string) => validityMessage(control(html));

test("the library's own words for every browser check, in plain English sentences, the limits filled in", () => {
  expect(say("<input required>")).toBe("Fill in this field.");
  expect(say("<textarea required></textarea>")).toBe("Fill in this field.");
  expect(say('<input type="checkbox" required>')).toBe("Check this box.");
  expect(say('<input type="radio" name="size" required>')).toBe("Choose an option.");
  expect(say('<select required><option value="">None</option></select>')).toBe("Choose an option.");
  expect(validityMessage(broken("valueMissing", {}, "file"))).toBe("Choose a file.");
  expect(say('<input type="email" value="ana">')).toBe("Enter an email address.");
  expect(say('<input type="url" value="ana">')).toBe("Enter a URL.");
  expect(validityMessage(broken("typeMismatch", {}, "tel"))).toBe("Enter a valid value.");
  expect(say('<input minlength="5" value="ab">')).toBe("Use at least 5 characters (2 now).");
  expect(say('<input minlength="1" value="">')).toBe("");
  expect(validityMessage(broken("tooShort", { minlength: "1", value: "" }))).toBe("Use at least 1 character (0 now).");
  expect(say('<input maxlength="2" value="abcd">')).toBe("Use at most 2 characters (4 now).");
  expect(validityMessage(broken("tooLong", { maxlength: "1", value: "ab" }))).toBe("Use at most 1 character (2 now).");
  expect(say('<input pattern="[0-9]+" value="ab">')).toBe("Use the format asked for.");
  expect(say('<input type="number" min="5" value="2">')).toBe("Enter 5 or more.");
  expect(say('<input type="number" max="5" value="9">')).toBe("Enter 5 or less.");
  expect(validityMessage(broken("rangeUnderflow", { min: "2026-01-01" }, "date"))).toBe("Choose 2026-01-01 or later.");
  expect(validityMessage(broken("rangeOverflow", { max: "18:00" }, "time"))).toBe("Choose 18:00 or earlier.");
  // A step: the two nearest values that fit, from the minimum (or the value given at first, or 0).
  const stepped = control('<input type="number" step="2">');
  stepped.value = "3";
  expect(validityMessage(stepped)).toBe("Enter 2 or 4.");
  // From the value it was given at first, without a minimum.
  expect(validityMessage({ ...broken("stepMismatch", { step: "2", value: "1" }, "number"), value: "4" })).toBe(
    "Enter 3 or 5.",
  );
  expect(say('<input type="number" min="1" step="0.5" value="1.2">')).toBe("Enter 1 or 1.5.");
  expect(validityMessage({ ...broken("stepMismatch", { step: "10" }, "range"), value: "7" })).toBe("Enter 0 or 10.");
  expect(validityMessage(broken("stepMismatch", { step: "7" }, "date"))).toBe(
    "Choose a date or time that fits its steps.",
  );
  expect(validityMessage(broken("badInput", {}, "number"))).toBe("Enter a number.");
  expect(validityMessage(broken("badInput", {}, "date"))).toBe("Enter a valid value.");
  // A message the page set itself (setCustomValidity) is its own: said as it is.
  const custom = control("<input>");
  custom.setCustomValidity("Pick another name.");
  expect(validityMessage(custom)).toBe("Pick another name.");
  // Anything else the browser finds: its own words.
  expect(validityMessage({ ...broken("valueMissing"), validity: { valid: false } as ValidityState })).toBe(
    "The browser's words.",
  );
  // Valid, or not checked: nothing.
  expect(say("<input value='ana'>")).toBe("");
  expect(say("<input required disabled>")).toBe("");
});

test("its words are translatable: templates with the limits, or functions of them, over the English ones", () => {
  const messages = {
    ...DEFAULT_VALIDITY_MESSAGES,
    valueMissing: "Preencha este campo.",
    tooShort: "Use pelo menos {minimum} caracteres ({length} agora).",
    rangeOverflow: ({ maximum }: { maximum?: string }) => `No máximo ${maximum}.`,
  };
  expect(validityMessage(control("<input required>"), messages)).toBe("Preencha este campo.");
  expect(validityMessage(control('<input minlength="5" value="ab">'), messages)).toBe(
    "Use pelo menos 5 caracteres (2 agora).",
  );
  expect(validityMessage(control('<input type="number" max="5" value="9">'), messages)).toBe("No máximo 5.");
});

test("a template takes any detail by its name; one it doesn't know stays as written", () => {
  expect(fillMessage("Between {minimum} and {maximum}, not {other}.", { minimum: "1", maximum: "9", length: 0 })).toBe(
    "Between 1 and 9, not {other}.",
  );
  expect(fillMessage((details) => `${details.length} typed.`, { length: 3 })).toBe("3 typed.");
});
