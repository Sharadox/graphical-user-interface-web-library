import { expect, test } from "vitest";
import { controlAria, splitAria } from "@sharadox/graphical-user-interface-web-library/control-aria";

test("a piece's aria attributes are set apart from everything else", () => {
  const { aria, rest } = splitAria({ "aria-label": "Name", "aria-describedby": "note", color: "red", role: "group" });
  expect(aria).toEqual({ "aria-label": "Name", "aria-describedby": "note" });
  expect(rest).toEqual({ color: "red", role: "group" });
});

test("the caller's aria attributes join the control's own: its own win, but descriptions add up", () => {
  expect(
    controlAria(
      { "aria-describedby": "note", "aria-required": true, "aria-expanded": true },
      { "aria-describedby": "hint error", "aria-expanded": false },
    ),
  ).toEqual({ "aria-describedby": "note hint error", "aria-required": true, "aria-expanded": false });
  expect(controlAria({ "aria-describedby": "note" }, {})).toEqual({ "aria-describedby": "note" });
  expect(controlAria({}, { "aria-describedby": "hint" })).toEqual({ "aria-describedby": "hint" });
  expect(controlAria({ "aria-required": true }, { id: "a" })).toEqual({ "aria-required": true, id: "a" });
});
