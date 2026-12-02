import type {
  ValidityControl,
  ValidityDetails,
  ValidityMessages,
  ValidityText,
} from "@sharadox/graphical-user-interface-web-library/validity-message/type";

/** "1 character", "2 characters". */
const characters = (count: string | undefined) => `${count} character${count === "1" ? "" : "s"}`;

/**
 * The library's validity messages in English: plain sentences, the limits filled in.
 *
 * @example
 * const portuguese = { ...DEFAULT_VALIDITY_MESSAGES, valueMissing: "Preencha este campo." };
 */
export const DEFAULT_VALIDITY_MESSAGES: ValidityMessages = {
  valueMissing: "Fill in this field.",
  valueMissingCheckbox: "Check this box.",
  valueMissingChoice: "Choose an option.",
  valueMissingFile: "Choose a file.",
  typeMismatchEmail: "Enter an email address.",
  typeMismatchUrl: "Enter a URL.",
  typeMismatch: "Enter a valid value.",
  tooShort: ({ minimum, length }) => `Use at least ${characters(minimum)} (${length} now).`,
  tooLong: ({ maximum, length }) => `Use at most ${characters(maximum)} (${length} now).`,
  patternMismatch: "Use the format asked for.",
  rangeUnderflow: "Enter {minimum} or more.",
  rangeOverflow: "Enter {maximum} or less.",
  rangeUnderflowDate: "Choose {minimum} or later.",
  rangeOverflowDate: "Choose {maximum} or earlier.",
  stepMismatch: "Enter {lower} or {upper}.",
  stepMismatchDate: "Choose a date or time that fits its steps.",
  badInputNumber: "Enter a number.",
  badInput: "Enter a valid value.",
};

/**
 * A validity message with its details: a template's names in braces filled in (one it doesn't know stays as written),
 * or a function's sentence.
 *
 * @example
 * fillMessage("Use at least {minimum} characters.", { minimum: "8", length: 3 }); // "Use at least 8 characters."
 */
export function fillMessage(text: ValidityText, details: ValidityDetails): string {
  if (typeof text === "function") return text(details);
  return text.replace(/\{(\w+)\}/g, (written, name: string) => {
    const value = details[name as keyof ValidityDetails];
    return value === undefined ? written : String(value);
  });
}

/** The types whose values are dates or times. */
const DATE_TYPES = new Set(["date", "time", "datetime-local", "month", "week"]);

/** How many decimals a number written as text has. */
const decimals = (number: string) => (number.split(".")[1] ?? "").length;

/** The two nearest values a number's step allows, from its minimum (or the value it was given at first, or 0). */
function nearest(control: ValidityControl): Pick<ValidityDetails, "lower" | "upper"> {
  const step = control.getAttribute("step")!;
  const base = control.getAttribute("min") ?? control.getAttribute("value") ?? "0";
  const places = Math.max(decimals(step), decimals(base));
  const lower = Number(base) + Math.floor((Number(control.value) - Number(base)) / Number(step)) * Number(step);
  // Without floating noise (0.30000000000000004) or trailing zeros.
  const written = (number: number) => String(Number(number.toFixed(places)));
  return { lower: written(lower), upper: written(lower + Number(step)) };
}

/**
 * What the browser's checks find wrong with a control, in the library's words (`messages`, English by default): the
 * first broken check's message, its limits filled in; a message the page set itself (`setCustomValidity`) as it is,
 * and anything else in the browser's words; nothing for a control that is valid or not checked.
 *
 * @example
 * validityMessage(input); // "Use at least 8 characters (3 now)."
 * validityMessage(input, { ...DEFAULT_VALIDITY_MESSAGES, valueMissing: "Preencha este campo." });
 */
export function validityMessage(control: ValidityControl, messages = DEFAULT_VALIDITY_MESSAGES): string {
  const { validity, type } = control;
  if (!control.willValidate || validity.valid) return "";
  if (validity.customError) return control.validationMessage;
  const date = DATE_TYPES.has(type);
  const say = (key: keyof ValidityMessages, details: Partial<ValidityDetails> = {}) =>
    fillMessage(messages[key], { length: control.value.length, type, ...details });
  const minimum = control.getAttribute("min") ?? undefined;
  const maximum = control.getAttribute("max") ?? undefined;
  if (validity.valueMissing) {
    if (type === "checkbox") return say("valueMissingCheckbox");
    if (type === "radio" || type.startsWith("select")) return say("valueMissingChoice");
    if (type === "file") return say("valueMissingFile");
    return say("valueMissing");
  }
  if (validity.badInput) return say(type === "number" ? "badInputNumber" : "badInput");
  if (validity.typeMismatch) {
    if (type === "email") return say("typeMismatchEmail");
    if (type === "url") return say("typeMismatchUrl");
    return say("typeMismatch");
  }
  // Each limit broken is set (too short only with a `minlength`, off a step only with a `step`…).
  if (validity.tooShort) return say("tooShort", { minimum: control.getAttribute("minlength")! });
  if (validity.tooLong) return say("tooLong", { maximum: control.getAttribute("maxlength")! });
  if (validity.patternMismatch) return say("patternMismatch");
  if (validity.rangeUnderflow) return say(date ? "rangeUnderflowDate" : "rangeUnderflow", { minimum });
  if (validity.rangeOverflow) return say(date ? "rangeOverflowDate" : "rangeOverflow", { maximum });
  if (validity.stepMismatch) {
    const step = control.getAttribute("step")!;
    return date ? say("stepMismatchDate", { step }) : say("stepMismatch", { step, ...nearest(control) });
  }
  return control.validationMessage;
}
