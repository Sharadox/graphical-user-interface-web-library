import type { ReactElement } from "react";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { expect } from "vitest";
import { DEFAULT_VALIDITY_MESSAGES } from "@sharadox/graphical-user-interface-web-library/validity-message";
import type { ValidityMessages } from "@sharadox/graphical-user-interface-web-library/validity-message/type";

/**
 * Checks that a piece built on Field passes its `validityMessages` on: drawn (by `draw`, given the messages) with a
 * control the browser finds invalid (a required one left empty), in a form a submit is attempted on, its error list
 * says the piece's own words, and the property reaches no element.
 *
 * @example
 * speaksValidityMessages((validityMessages) => <TextField label="Name" required validityMessages={validityMessages} />);
 */
export async function speaksValidityMessages(draw: (validityMessages: Partial<ValidityMessages>) => ReactElement) {
  const own = Object.fromEntries(Object.keys(DEFAULT_VALIDITY_MESSAGES).map((key) => [key, "In the field's words."]));
  const { container } = render(
    <form aria-label="Checked" noValidate>
      {draw(own)}
    </form>,
  );
  fireEvent.submit(container.querySelector("form")!);
  await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 0))));
  const items = [...container.querySelectorAll('[id$="-error"] li')].map((item) => item.textContent);
  expect(items).toContain("In the field's words.");
  expect(container.querySelector("[validitymessages]")).toBeNull();
  cleanup();
}
