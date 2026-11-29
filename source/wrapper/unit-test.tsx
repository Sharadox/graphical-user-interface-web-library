import { join } from "node:path";
import { compile } from "sass";
import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Wrapper } from "@sharadox/graphical-user-interface-web-library/wrapper";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

test("the page's width, any element, and every box look", () => {
  const { container } = render(
    <Wrapper as="main" direction="top-to-bottom" gap={24} className="custom">
      Page
    </Wrapper>,
  );
  const wrapper = container.firstElementChild!;
  expect(wrapper.tagName).toBe("MAIN");
  expect(wrapper.getAttribute("data-wrapper")).toBe("");
  expect(wrapper.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(wrapper.className).toContain("custom");
  expect(wrapper.textContent).toBe("Page");
});

test("its width includes its padding: never wider than --wrapper-width, sides and all", () => {
  const css = compile(join(process.cwd(), "source/wrapper/index.module.scss")).css;
  expect(css).toContain("box-sizing: border-box");
  expect(css).toContain("max-inline-size: var(--wrapper-width)");
});

test("it builds on Box: every base property reaches it and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Wrapper {...base}>Page</Wrapper>,
    (container) => container.querySelector("[data-wrapper]")!,
  );
});

test("it is a layout box, enabled like every box nothing presses, unless given a state", () => {
  followsThePointer(
    (base) => <Wrapper {...base}>Content</Wrapper>,
    (container) => container.firstElementChild!,
  );
});

test("its padding on each side is a default: a passed padding shows instead", () => {
  const sheet = compile(join(process.cwd(), "source/wrapper/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).not.toMatch(/\.wrapper \{[^}]*padding/);
  // 16 a side, 32 above and below.
  expect(sheet).toMatch(
    /\.padded \{[^}]*padding-inline: var\(--wrapper-padding\);[^}]*padding-block: var\(--wrapper-block-padding\)/,
  );
  const { container, rerender } = render(<Wrapper>Page</Wrapper>);
  expect(container.firstElementChild!.className).toMatch("padded");
  rerender(<Wrapper padding={24}>Page</Wrapper>);
  expect(container.firstElementChild!.className).not.toMatch("padded");
});
