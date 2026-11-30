import { expect, test } from "vitest";
import { floatingVariant } from "@sharadox/graphical-user-interface-web-library/floating-variant";

test("a floating panel takes its main piece's variant", () => {
  expect(floatingVariant({ variant: "filled" })).toBe("filled");
  expect(floatingVariant({ variant: "outlined" })).toBe("outlined");
  expect(floatingVariant({ variant: "transparent" })).toBe("transparent");
  expect(floatingVariant({})).toBeUndefined();
});

test("a piece without a box (inline, or transparent with no background) opens an outlined panel", () => {
  expect(floatingVariant({ variant: "inline" })).toBe("outlined");
  expect(floatingVariant({ variant: "no-background" })).toBe("outlined");
  expect(floatingVariant({ variant: "transparent", background: "none" })).toBe("outlined");
  // A background of its own keeps the variant; so does a filled or outlined one without any.
  expect(floatingVariant({ variant: "transparent", background: "opaque" })).toBe("transparent");
  expect(floatingVariant({ variant: "outlined", background: "none" })).toBe("outlined");
});

test("per breakpoint, each width's variant on its own", () => {
  expect(floatingVariant({ variant: { base: "inline", 960: "filled" } })).toEqual({ base: "outlined", 960: "filled" });
  expect(floatingVariant({ variant: { base: "transparent", 640: "no-background" }, background: "none" })).toEqual({
    base: "outlined",
    640: "outlined",
  });
});
