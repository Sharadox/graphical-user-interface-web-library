import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Avatar, initial } from "@sharadox/graphical-user-interface-web-library/avatar";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

// The picture is loaded off screen first, to know whether it fails.
const loads: Array<{ address: string; onerror: (() => void) | null }> = [];
beforeEach(() => {
  loads.length = 0;
  vi.stubGlobal(
    "Image",
    class {
      onerror: (() => void) | null = null;
      address = "";
      set src(value: string) {
        this.address = value;
        loads.push(this);
      }
    },
  );
});

test("initial: the first character exactly as written, whatever it is", () => {
  expect(initial("ana Silva")).toBe("a");
  expect(initial("  Élio")).toBe("É");
  expect(initial("42 Studio")).toBe("4");
  expect(initial("@ana")).toBe("@");
  expect(initial("👩‍💻 Ana")).toBe("👩‍💻");
  expect(initial("")).toBe("");
});

test("without a name (nobody signed in) it shows the user icon, named by its label", () => {
  render(<Avatar />);
  const box = screen.getByRole("img", { name: "Signed Out" });
  expect(box.querySelector("svg")).not.toBeNull();
  expect(box.textContent).toBe("");
  cleanup();
  render(<Avatar label="Sem Sessão" />);
  expect(screen.getByRole("img", { name: "Sem Sessão" })).toBeTruthy();
});

test("a name without a picture shows its one initial, named by the name", () => {
  render(<Avatar name="ana Silva" />);
  const box = screen.getByRole("img", { name: "ana Silva" });
  expect(box.textContent).toBe("a");
  // The neutral defaults: outlined, medium, the interface's corner; in foreground, the owner's choice.
  expect(box.getAttribute("data-variant")).toBe("outlined");
  expect(box.hasAttribute("data-style-corner")).toBe(false);
  expect(box.getAttribute("data-size")).toBe("medium");
  expect(box.getAttribute("data-color")).toBe("foreground");
});

test("a picture is the box's own background, over its fill and inside its border; failing, the initial", () => {
  render(<Avatar name="Ana" picture="/ana.webp" variant="filled" />);
  const box = screen.getByRole("img", { name: "Ana" });
  expect(box.querySelector("img")).toBeNull();
  expect(box.textContent).toBe("");
  expect(box.getAttribute("data-variant")).toBe("filled");
  expect(box.getAttribute("data-picture")).toBe("");
  expect((box as HTMLElement).style.getPropertyValue("--avatar-picture")).toBe('url("/ana.webp")');
  expect(loads[0]!.address).toBe("/ana.webp");
  act(() => loads[0]!.onerror!());
  expect(box.textContent).toBe("A");
  expect(box.hasAttribute("data-picture")).toBe(false);
});

test("a new picture is tried again after one failed", () => {
  const { rerender } = render(<Avatar name="Ana" picture="/old.webp" />);
  act(() => loads[0]!.onerror!());
  rerender(<Avatar name="Ana" picture="/new.webp" />);
  expect(screen.getByRole("img", { name: "Ana" }).getAttribute("data-picture")).toBe("");
});

test("it builds on Box: every base property reaches it and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Avatar name="Ana" {...base} />,
    (container) => container.querySelector("[data-square]")!,
  );
});

test("any address works as a background: quotes and backslashes are escaped", () => {
  render(<Avatar name="Ana" picture={'/a"b\\c.webp'} />);
  expect((screen.getByRole("img", { name: "Ana" }) as HTMLElement).style.getPropertyValue("--avatar-picture")).toBe(
    'url("/a\\22 b\\5c c.webp")',
  );
});

test("a property passed as undefined keeps its default", () => {
  render(<Avatar name="Ana" variant={undefined} />);
  expect(screen.getByRole("img").getAttribute("data-variant")).toBe("outlined");
});

test("it is enabled by default (nothing presses it), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <Avatar name="Ana" {...base} />,
    (container) => container.querySelector("[data-square]")!,
  );
});

test("its initial and its icon are the size's text size (12, 14 or 16 pixels), not a share of the avatar", () => {
  expect(fontSizes(compiledStyle("avatar"), ".avatar")).toEqual(["var(--current-font-size)"]);
});
