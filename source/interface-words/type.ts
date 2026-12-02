import type { ValidityMessages } from "@sharadox/graphical-user-interface-web-library/validity-message/type";

/** Every word the library says itself (not given by a piece's properties): its validity messages. */
export interface InterfaceWordsConfiguration {
  /** What a field says when the browser's checks find its control invalid. */
  validity: ValidityMessages;
}

/** What a site's translation changes: any of the library's words, merged over the English ones. */
export interface InterfaceWordsOverrides {
  validity?: Partial<ValidityMessages>;
}
