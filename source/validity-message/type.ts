/**
 * What a validity message can say: the limit the control broke and what it holds now. `minimum` and `maximum` are its
 * `minlength` and `maxlength` (too short, too long) or its `min` and `max` (under, over); `lower` and `upper` the two
 * nearest values its `step` allows; `length` how many characters it holds; `type` its type.
 */
export interface ValidityDetails {
  minimum?: string;
  maximum?: string;
  step?: string;
  lower?: string;
  upper?: string;
  length: number;
  type?: string;
}

/**
 * One validity message: a sentence, its details' names in braces filled in (`"Use at least {minimum} characters."`),
 * or a function of the details (for plurals and grammar of your own).
 */
export type ValidityText = string | ((details: ValidityDetails) => string);

/**
 * The library's words for every check the browser makes of a control (`required`, `type`, `minlength`, `maxlength`,
 * `pattern`, `min`, `max`, `step`, what can't be read as its type): plain sentences, English by default.
 */
export interface ValidityMessages {
  /** Required and empty (a text, a number, a date…). */
  valueMissing: ValidityText;
  /** A required checkbox left unchecked. */
  valueMissingCheckbox: ValidityText;
  /** A required choice not made (radio buttons, a select). */
  valueMissingChoice: ValidityText;
  /** A required file not chosen. */
  valueMissingFile: ValidityText;
  /** Not an email address (`type="email"`). */
  typeMismatchEmail: ValidityText;
  /** Not a URL (`type="url"`). */
  typeMismatchUrl: ValidityText;
  /** Not what any other type asks for. */
  typeMismatch: ValidityText;
  /** Shorter than `minlength` (`{minimum}`, `{length}`). */
  tooShort: ValidityText;
  /** Longer than `maxlength` (`{maximum}`, `{length}`). */
  tooLong: ValidityText;
  /** Not matching `pattern`. */
  patternMismatch: ValidityText;
  /** A number under `min` (`{minimum}`). */
  rangeUnderflow: ValidityText;
  /** A number over `max` (`{maximum}`). */
  rangeOverflow: ValidityText;
  /** A date or a time before `min` (`{minimum}`). */
  rangeUnderflowDate: ValidityText;
  /** A date or a time after `max` (`{maximum}`). */
  rangeOverflowDate: ValidityText;
  /** A number off its `step` (`{lower}`, `{upper}`: the two nearest that fit; `{step}`). */
  stepMismatch: ValidityText;
  /** A date or a time off its `step` (`{step}`). */
  stepMismatchDate: ValidityText;
  /** What was typed in a number field isn't a number. */
  badInputNumber: ValidityText;
  /** What was typed can't be read as the control's type (a date…). */
  badInput: ValidityText;
}

/** What the library reads of a control to say what is wrong with it (an input, a select, a text area). */
export type ValidityControl = Pick<
  HTMLInputElement,
  "willValidate" | "validity" | "validationMessage" | "type" | "value" | "getAttribute"
>;
