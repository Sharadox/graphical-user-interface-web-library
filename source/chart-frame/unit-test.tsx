import { expect, test, vi } from "vitest";
import { markProperties, markVariant } from "@sharadox/graphical-user-interface-web-library/chart-frame";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

test("a mark rests transparent in its color's pressed tint, and fills only while it is interacted with", () => {
  const rest = markProperties({ "data-chart-item": 0, state: "index" }, {}, "outlined");
  expect(rest).toMatchObject({ variant: "transparent", state: "active", "data-chart-item": 0 });
  const interacted = markProperties({ "data-chart-item": 0, state: "hover" }, {}, "outlined");
  expect(interacted).toMatchObject({ variant: "filled", state: "hover" });
  // On any variant but filled (or none given) the same.
  for (const variant of ["transparent", "inline", undefined])
    expect(markProperties({ state: "index" }, {}, variant)).toMatchObject({ variant: "transparent", state: "active" });
});

test("on a filled chart, every mark is filled", () => {
  expect(markProperties({ state: "index" }, {}, "filled")).toMatchObject({ variant: "filled", state: "active" });
  expect(markProperties({ state: "hover" }, {}, "filled")).toMatchObject({ variant: "filled", state: "hover" });
});

test("on a filled chart, while one mark is focused, every other turns transparent to focus it", () => {
  expect(markProperties({ state: "hover", "data-chart-focus": "self" }, {}, "filled")).toMatchObject({
    variant: "filled",
    state: "hover",
  });
  expect(markProperties({ state: "index", "data-chart-focus": "other" }, {}, "filled")).toMatchObject({
    variant: "transparent",
    state: "active",
    "data-chart-focus": "other",
  });
});

test("off a fill, a mark focused without the pointer on it (its series, from the legend) fills too", () => {
  expect(markProperties({ state: "index", "data-chart-focus": "self" }, {}, "outlined")).toMatchObject({
    variant: "filled",
    state: "active",
  });
  expect(markProperties({ state: "index", "data-chart-focus": "other" }, {}, "outlined")).toMatchObject({
    variant: "transparent",
  });
});

test("the focus per breakpoint: on a filled one the others go transparent, on the rest the focused fills", () => {
  const variant = { base: "outlined", 960: "filled" };
  expect(markVariant(variant, "other")).toEqual({ base: "transparent", 960: "transparent" });
  expect(markVariant(variant, "self")).toEqual({ base: "filled", 960: "filled" });
  expect(markVariant("filled", "other")).toBe("transparent");
});

test("a variant per breakpoint: filled where the chart is, transparent elsewhere", () => {
  expect(markVariant({ base: "outlined", 960: "filled" })).toEqual({ base: "transparent", 960: "filled" });
  expect(markVariant("filled")).toBe("filled");
  expect(markVariant("outlined")).toBe("transparent");
  expect(markVariant(undefined)).toBe("transparent");
});

test("the mark part's properties win; its handlers join the item's, and their styles merge", () => {
  const mine = vi.fn();
  const enter = vi.fn();
  const marked = markProperties(
    { state: "hover", onPointerEnter: enter, style: { "--chart-mark-paint": "url(#a)" } },
    { variant: "outlined", state: "enabled", onPointerEnter: mine, style: { opacity: 0.5 } },
    "outlined",
  );
  expect(marked).toMatchObject({ variant: "outlined", state: "enabled" });
  expect(marked.style).toEqual({ opacity: 0.5, "--chart-mark-paint": "url(#a)" });
  (marked.onPointerEnter as () => void)();
  expect([mine, enter].map((handler) => handler.mock.calls.length)).toEqual([1, 1]);
});

test("its grid and baseline show on a fill too: in the text on it, at the see-through alpha", () => {
  const sheet = compiledStyle("chart-axis");
  for (const selector of [/\.grid line/, /\.baseline/])
    expect(sheet).toMatch(
      new RegExp(
        `${selector.source} \\{[^}]*stroke: color-mix\\(in srgb, rgb\\(var\\(--current-on-color-rgb\\) ?/ ?var\\(--current-transparent-color-rgb-alpha\\)\\) calc\\(var\\(--box-on-fill, 0\\) \\* 100%\\)`,
      ),
    );
});
