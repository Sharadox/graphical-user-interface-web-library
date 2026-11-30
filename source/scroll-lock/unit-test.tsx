import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { useEffect } from "react";
import { useScrollLock } from "@sharadox/graphical-user-interface-web-library/scroll-lock";

const root = document.documentElement;
const gutter = () => root.style.getPropertyValue("scrollbar-gutter");
/** The window's width and the root's, less its scrollbar. */
const width = (inner: number, client: number) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: inner });
  Object.defineProperty(root, "clientWidth", { configurable: true, value: client });
};

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(root, "clientWidth");
  root.style.removeProperty("scrollbar-gutter");
  root.style.removeProperty("overflow");
});

function Holder({ locked }: { locked: boolean }) {
  useScrollLock(locked);
  return null;
}

test("holds the page still while locked, keeping its scrollbar's room, and lets it go after", () => {
  width(1024, 1009);
  root.style.overflow = "clip";
  const { rerender } = render(<Holder locked={false} />);
  expect(root.style.overflow).toBe("clip");
  rerender(<Holder locked />);
  expect(root.style.overflow).toBe("hidden");
  expect(gutter()).toBe("stable");
  rerender(<Holder locked={false} />);
  // What the page had before comes back.
  expect(root.style.overflow).toBe("clip");
  expect(gutter()).toBe("");
});

test("a page's own gutter, or a scrollbar taking no room, is left as it is", () => {
  root.style.setProperty("scrollbar-gutter", "stable both-edges");
  width(1024, 1009);
  const { unmount } = render(<Holder locked />);
  expect(gutter()).toBe("stable both-edges");
  unmount();
  expect(gutter()).toBe("stable both-edges");
  root.style.removeProperty("scrollbar-gutter");
  width(1024, 1024);
  render(<Holder locked />);
  expect(root.style.overflow).toBe("hidden");
  expect(gutter()).toBe("");
});

test("several holders at once: the page stays still until the last lets go, whatever another lock cleared", () => {
  width(1024, 1009);
  // Another lock that clears the page's overflow as it lets go (the phone menu's own), before this one does.
  function Menu({ locked }: { locked: boolean }) {
    useEffect(() => {
      if (!locked) return;
      root.style.overflow = "hidden";
      return () => {
        root.style.overflow = "";
      };
    }, [locked]);
    useScrollLock(locked);
    return null;
  }
  const { rerender } = render(
    <>
      <Menu locked />
      <Holder locked={false} />
    </>,
  );
  // The menu closes as the dialog opens, in one go.
  rerender(
    <>
      <Menu locked={false} />
      <Holder locked />
    </>,
  );
  expect(root.style.overflow).toBe("hidden");
  expect(gutter()).toBe("stable");
  rerender(
    <>
      <Menu locked={false} />
      <Holder locked={false} />
    </>,
  );
  expect(root.style.overflow).toBe("");
  expect(gutter()).toBe("");
});
