import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { focusableElements } from "@sharadox/graphical-user-interface-web-library/focusable";

afterEach(cleanup);

test("what the Tab key reaches inside a container, in the page's order", () => {
  const { container } = render(
    <div>
      <a href="/en">Link</a>
      <a>No address</a>
      <button type="button">Button</button>
      <button type="button" disabled>
        Disabled
      </button>
      <input aria-label="Text" />
      <input type="hidden" />
      <select aria-label="Select" />
      <textarea aria-label="Area" />
      <div tabIndex={0}>Reached</div>
      <div tabIndex={-1}>Only by script</div>
      <div contentEditable suppressContentEditableWarning>
        Editable
      </div>
      <fieldset disabled>
        <input aria-label="Inside a disabled group" />
      </fieldset>
      <div hidden>
        <button type="button">Hidden</button>
      </div>
    </div>,
  );
  expect(focusableElements(container).map((each) => each.textContent || each.getAttribute("aria-label"))).toEqual([
    "Link",
    "Button",
    "Text",
    "Select",
    "Area",
    "Reached",
    "Editable",
  ]);
});
