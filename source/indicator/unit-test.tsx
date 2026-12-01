import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Indicator, indicatorText } from "@sharadox/graphical-user-interface-web-library/indicator";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

const find = (container: HTMLElement) => container.querySelector("[data-indicator]")!;

test("by default a small filled dot in its host's color, active, at the end of the end (the bottom of the end side)", () => {
  const { container } = render(<Indicator />);
  const indicator = find(container);
  expect(indicator.tagName).toBe("SPAN");
  expect(indicator.getAttribute("data-variant")).toBe("filled");
  // Its host's color: what its host hands down (its color, or the text on its fill), so it always shows.
  expect(indicator.getAttribute("data-color")).toBe("inherit");
  expect(indicator.getAttribute("data-state")).toBe("active");
  expect(indicator.getAttribute("data-size")).toBe("small");
  expect(indicator.getAttribute("data-indicator-horizontal")).toBe("end");
  expect(indicator.getAttribute("data-indicator-vertical")).toBe("end");
  // With nothing inside, it is a dot, heard as nothing.
  expect(indicator.hasAttribute("data-dot")).toBe(true);
  expect(indicator.getAttribute("aria-hidden")).toBe("true");
  expect(indicator.textContent).toBe("");
});

test("any place: each axis on its own, logical or physical, per breakpoint too", () => {
  const { container } = render(<Indicator horizontal={{ base: "start", 960: "right" }} vertical="center" />);
  const indicator = find(container);
  expect(indicator.getAttribute("data-indicator-horizontal")).toBe("start");
  expect(indicator.getAttribute("data-indicator-horizontal-960")).toBe("right");
  expect(indicator.getAttribute("data-indicator-vertical")).toBe("center");
});

test("a count shows as it is, up to its maximum (99 by default), then the maximum and a plus", () => {
  expect(indicatorText(7)).toBe("7");
  expect(indicatorText(99)).toBe("99");
  expect(indicatorText(100)).toBe("99+");
  expect(indicatorText(10, 9)).toBe("9+");
  const { container, rerender } = render(<Indicator count={150} />);
  expect(find(container).textContent).toBe("99+");
  expect(find(container).hasAttribute("data-dot")).toBe(false);
  rerender(<Indicator count={12} maximum={9} />);
  expect(find(container).textContent).toBe("9+");
  // A count of none hides it, unless asked to show it.
  rerender(<Indicator count={0} />);
  expect(find(container)).toBeNull();
  rerender(<Indicator count={0} showZero />);
  expect(find(container).textContent).toBe("0");
  expect(find(container).hasAttribute("show-zero")).toBe(false);
  expect(find(container).hasAttribute("showZero")).toBe(false);
});

test("any short content instead of a count", () => {
  const { container } = render(<Indicator>New</Indicator>);
  expect(find(container).textContent).toBe("New");
  expect(find(container).hasAttribute("data-dot")).toBe(false);
});

test("its label is heard with its host (visually hidden), its drawn content is not", () => {
  const { container } = render(
    <button>
      Inbox
      <Indicator count={120} label="120 unread" />
    </button>,
  );
  const indicator = find(container);
  // The host announces the label (its name comes from its content), never the drawn "99+".
  expect(indicator.hasAttribute("aria-hidden")).toBe(false);
  const shown = indicator.querySelector("[data-indicator-content]")!;
  expect(shown.getAttribute("aria-hidden")).toBe("true");
  expect(shown.textContent).toBe("99+");
  const label = indicator.querySelector("[data-indicator-label]")!;
  expect(label.textContent).toBe("120 unread");
  expect(label.hasAttribute("aria-hidden")).toBe(false);
  // A dot with a label is heard too.
  const { container: dot } = render(<Indicator label="Online" />);
  expect(find(dot).hasAttribute("aria-hidden")).toBe(false);
  expect(find(dot).hasAttribute("data-dot")).toBe(true);
});

test("it builds on Box: every base property reaches it and wins over its defaults", () => {
  buildsOnBox(
    (base) => (
      <Indicator {...base} count={3}>
        {undefined}
      </Indicator>
    ),
    find,
    // An indicator holds no indicator of its own.
    { without: ["indicator"] },
  );
  const { container } = render(<Indicator state="enabled" variant="outlined" color="red" size="large" />);
  expect(find(container).getAttribute("data-state")).toBe("enabled");
  expect(find(container).getAttribute("data-variant")).toBe("outlined");
  expect(find(container).getAttribute("data-color")).toBe("red");
  expect(find(container).getAttribute("data-size")).toBe("large");
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<Indicator color={undefined} horizontal={undefined} maximum={undefined} count={120} />);
  expect(find(container).getAttribute("data-color")).toBe("inherit");
  expect(find(container).getAttribute("data-indicator-horizontal")).toBe("end");
  expect(find(container).textContent).toBe("99+");
});

test("it sits centered on its place over its host, above its content, and pops in unless motion is reduced", () => {
  const sheet = compiledStyle("indicator");
  expect(sheet).toMatch(/\.indicator \{[^}]*position: absolute;/);
  expect(sheet).toMatch(/\.indicator \{[^}]*left: calc\(var\(--indicator-x\) \* 100%\);/);
  expect(sheet).toMatch(/\.indicator \{[^}]*top: calc\(var\(--indicator-y\) \* 100%\);/);
  expect(sheet).toMatch(/\.indicator \{[^}]*translate: -50% -50%;/);
  expect(sheet).toMatch(/\.indicator \{[^}]*z-index: 1;/);
  // A logical place follows the reading direction.
  expect(sheet).toMatch(
    /:where\(\.indicator\) \{[^}]*--indicator-inline-origin: 0;[^}]*--indicator-inline-direction: 1;/,
  );
  expect(sheet).toMatch(
    /:where\(\.indicator:dir\(rtl\)\) \{[^}]*--indicator-inline-origin: 1;[^}]*--indicator-inline-direction: -1;/,
  );
  // It pops in from its place (the presence animation keeps it centered), never under reduced motion.
  expect(sheet).toMatch(/animation: presence-in/);
  expect(sheet).toMatch(/--presence-translate: -50% -50%;/);
  expect(sheet).toMatch(/prefers-reduced-motion: reduce\)[^@]*animation: none/);
});

test("a dot is half its size's height; with content it is its size's height, one line, padded along it", () => {
  const sheet = compiledStyle("indicator");
  expect(sheet).toMatch(
    /\.dot \{[^}]*inline-size: calc\(var\(--current-minimum-size\) \/ 2\);[^}]*block-size: calc\(var\(--current-minimum-size\) \/ 2\);/,
  );
  expect(sheet).toMatch(/\.dot \{[^}]*min-inline-size: 0;[^}]*min-block-size: 0;/);
  expect(sheet).toMatch(/\.indicator \{[^}]*white-space: nowrap;/);
  expect(sheet).toMatch(/line-height: min\(var\(--line-height\) \* 1em, var\(--box-line-limit\)\);/);
  expect(sheet).toMatch(/\.padded \{[^}]*padding-inline: var\(--scale-4\)/);
  expect(sheet).toMatch(/\.label \{[^}]*clip-path: inset\(50%\);/);
});

test("a passed padding wins over its own", () => {
  const { container, rerender } = render(<Indicator count={3} />);
  expect(find(container).className).toMatch("padded");
  rerender(<Indicator count={3} padding={8} />);
  expect(find(container).className).not.toMatch("padded");
});
