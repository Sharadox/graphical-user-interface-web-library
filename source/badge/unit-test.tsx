import { render } from "@testing-library/react";
import { join } from "node:path";
import { compile } from "sass";
import { expect, test } from "vitest";
import { Badge } from "@sharadox/graphical-user-interface-web-library/badge";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

test("a filled index label in running text, any look", () => {
  const { container, rerender } = render(<Badge>New</Badge>);
  const badge = container.firstElementChild!;
  expect(badge.tagName).toBe("SPAN");
  expect(badge.textContent).toBe("New");
  expect(badge.getAttribute("data-variant")).toBe("filled");
  expect(badge.getAttribute("data-color")).toBe("index");
  expect(badge.getAttribute("data-size")).toBe("medium");
  expect(badge.getAttribute("data-badge")).toBe("");
  rerender(
    <Badge variant="outlined" color="success" size="medium" prefix="●">
      Online
    </Badge>,
  );
  expect(badge.getAttribute("data-variant")).toBe("outlined");
  expect(badge.getAttribute("data-color")).toBe("success");
  expect(badge.firstElementChild!.getAttribute("data-section")).toBe("prefix");
});

test("it builds on Box: every base property reaches it and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Badge {...base}>New</Badge>,
    (container) => container.querySelector("[data-badge]")!,
  );
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<Badge color={undefined}>New</Badge>);
  expect(container.querySelector("[data-badge]")!.getAttribute("data-color")).toBe("index");
});

test("it follows the pointer by default (hover and pressed looks), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <Badge {...base}>New</Badge>,
    (container) => container.querySelector("[data-badge]")!,
  );
});

test("its padding along the line is a default: a passed padding shows instead", () => {
  const sheet = compile(join(process.cwd(), "source/badge/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).not.toMatch(/\.badge \{[^}]*padding/);
  expect(sheet).toMatch(/\.padded \{[^}]*padding-inline: var\(--scale-8\)/);
  const { container, rerender } = render(<Badge>New</Badge>);
  expect(container.firstElementChild!.className).toMatch("padded");
  rerender(<Badge padding={4}>New</Badge>);
  expect(container.firstElementChild!.className).not.toMatch("padded");
  expect(container.firstElementChild!.getAttribute("data-padding")).toBe("4");
});

test("a badge is exactly its size's height: its one line of text fits inside it (a small badge is 16)", () => {
  const sheet = compile(join(process.cwd(), "source/badge/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.badge \{[^}]*line-height: min\(var\(--line-height\) \* 1em, var\(--box-line-limit\)\);/);
});
