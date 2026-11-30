import type { FlagCountry } from "@sharadox/icon-web-library/flag-svg";

/** An international number read: its country and its national number's digits. */
export interface ReadPhoneNumber {
  country: FlagCountry;
  nationalNumber: string;
}
