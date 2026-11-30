import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { SkipLink } from "@sharadox/graphical-user-interface-web-library/skip-link";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

afterEach(cleanup);

test("a link to the main content, first in the tab order, named by its label", () => {
  render(<SkipLink label="Skip to the Content" />);
  const link = screen.getByRole("link", { name: "Skip to the Content" });
  expect(link.getAttribute("href")).toBe("#main");
  expect(link.getAttribute("data-skip-link")).toBe("");
  expect(link.getAttribute("data-variant")).toBe("outlined");
  expect(link.tabIndex).toBe(0);
});

test("any target", () => {
  render(<SkipLink label="Skip" href="#content" />);
  expect(screen.getByRole("link", { name: "Skip" }).getAttribute("href")).toBe("#content");
});

test("hidden until the keyboard reaches it: a mouse never sees it", () => {
  const css = compile(join(process.cwd(), "source/skip-link/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(css).toMatch(/\.skipLink[^{]*\{[^}]*position: fixed/);
  expect(css).toMatch(/\.skipLink:not\(:focus-visible\)[^{]*\{[^}]*clip-path: inset\(50%\)/);
});

test("it builds on Box through its button: every base property reaches it and wins over its defaults", () => {
  // A skip link is always a link: its button's tag can't change.
  buildsOnBox(
    (base) => <SkipLink label="Skip" {...base} />,
    (container) => container.querySelector("[data-skip-link]")!,
    { without: ["as"] },
  );
});

test("out of sight it takes one pixel, whatever its variant: no border either", () => {
  const sheet = compile(join(process.cwd(), "source/skip-link/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.skipLink:not\(:focus-visible\) \{[^}]*border-width: 0;/);
});

/** happy-dom has no popover: shown and hidden as a browser would, counted. */
function stubPopover() {
  const show = vi.fn(function (this: HTMLElement) {
    this.setAttribute("data-popover-open", "");
  });
  const hide = vi.fn(function (this: HTMLElement) {
    this.removeAttribute("data-popover-open");
  });
  HTMLElement.prototype.showPopover = show;
  HTMLElement.prototype.hidePopover = hide;
  return { show, hide };
}

test("focused, it enters the top layer, above everything (the bar, floating panels, notifications); blurred, it leaves", () => {
  const { show, hide } = stubPopover();
  try {
    const focused = vi.fn();
    const blurred = vi.fn();
    render(<SkipLink label="Skip" onFocus={focused} onBlur={blurred} />);
    const link = screen.getByRole("link", { name: "Skip" });
    expect(link.getAttribute("popover")).toBe("manual");
    expect(show).not.toHaveBeenCalled();
    fireEvent.focus(link);
    // Shown last, above what entered the top layer before it (the bar).
    expect(show.mock.contexts).toEqual([link]);
    expect(focused).toHaveBeenCalledTimes(1);
    fireEvent.blur(link);
    expect(hide.mock.contexts).toEqual([link]);
    expect(blurred).toHaveBeenCalledTimes(1);
    // Gone from the page while focused: not hidden again.
    fireEvent.focus(link);
    Object.defineProperty(link, "isConnected", { configurable: true, get: () => false });
    fireEvent.blur(link);
    expect(hide).toHaveBeenCalledTimes(1);
  } finally {
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
  }
});

test("without the Popover API, it stays fixed above the page by its stacking order", () => {
  render(<SkipLink label="Skip" />);
  const link = screen.getByRole("link", { name: "Skip" });
  expect(() => {
    fireEvent.focus(link);
    fireEvent.blur(link);
  }).not.toThrow();
});

test("its style undoes the browser's popover defaults, shown or not: at the top start corner, never centered", () => {
  const sheet = compile(join(process.cwd(), "source/skip-link/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  const rule = sheet.match(/(^|\n)\.skipLink \{[^}]*\}/)![0];
  for (const reset of ["margin: 0;", "inset-block-end: auto;", "inset-inline-end: auto;", "overflow: visible;"])
    expect(rule).toContain(reset);
});
