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
  // The neutral defaults: outlined, medium, the interface's corner, index.
  expect(box.getAttribute("data-variant")).toBe("outlined");
  expect(box.hasAttribute("data-style-corner")).toBe(false);
  expect(box.getAttribute("data-size")).toBe("medium");
  expect(box.getAttribute("data-color")).toBe("index");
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

/** An icon's drawing, to tell one from another. */
const drawing = (box: Element) => [...box.querySelectorAll("svg path")].map((path) => path.getAttribute("d")).join();
const USER = () => {
  const { container, unmount } = render(<Avatar />);
  const drawn = drawing(container);
  unmount();
  return drawn;
};

test("a picture shows without a name too, named by its label; failing, what it would show without it", () => {
  const user = USER();
  render(<Avatar picture="/team.webp" label="The Team" />);
  const box = screen.getByRole("img", { name: "The Team" });
  expect(box.getAttribute("data-picture")).toBe("");
  expect(box.querySelector("svg")).toBeNull();
  act(() => loads[0]!.onerror!());
  expect(box.hasAttribute("data-picture")).toBe(false);
  expect(drawing(box)).toBe(user);
});

test("any text: shown whole (not only its first character), named by its label, else by the text", () => {
  render(<Avatar text="+3" label="Three More People" />);
  const more = screen.getByRole("img", { name: "Three More People" });
  expect(more.textContent).toBe("+3");
  expect(more.querySelector("svg")).toBeNull();
  cleanup();
  render(<Avatar text="AB" />);
  expect(screen.getByRole("img", { name: "AB" }).textContent).toBe("AB");
  cleanup();
  // Over a name's initial, the text given wins; the name still names it.
  render(<Avatar name="Ana" text="AS" />);
  expect(screen.getByRole("img", { name: "Ana" }).textContent).toBe("AS");
});

test("any children: shown alone, in place of the user icon; with a name, after its initial as before", () => {
  render(
    <Avatar label="Star">
      <b>★</b>
    </Avatar>,
  );
  const star = screen.getByRole("img", { name: "Star" });
  expect(star.textContent).toBe("★");
  expect(star.querySelector("svg")).toBeNull();
  cleanup();
  render(
    <Avatar name="Ana">
      <b>!</b>
    </Avatar>,
  );
  expect(screen.getByRole("img", { name: "Ana" }).textContent).toBe("A!");
});

test("any icon: shown in place of the user icon, named by its label", () => {
  const user = USER();
  render(<Avatar icon="bell" label="Notifications" />);
  const box = screen.getByRole("img", { name: "Notifications" });
  expect(box.querySelectorAll("svg")).toHaveLength(1);
  expect(drawing(box)).not.toBe(user);
  expect(box.textContent).toBe("");
});

test("a color alone (a swatch): filled in its color, a palette color or a gradient one (rainbow), nothing on it", () => {
  render(<Avatar swatch color="red" label="Red" />);
  const red = screen.getByRole("img", { name: "Red" });
  expect(red.getAttribute("data-variant")).toBe("filled");
  expect(red.getAttribute("data-color")).toBe("red");
  expect(red.querySelector("svg")).toBeNull();
  expect(red.textContent).toBe("");
  cleanup();
  // A gradient color of the palette fills it with its gradient; a name doesn't put its initial on it; a variant passed wins.
  render(<Avatar swatch color="rainbow" name="Rainbow" variant="outlined" />);
  const rainbow = screen.getByRole("img", { name: "Rainbow" });
  expect(rainbow.getAttribute("data-color")).toBe("rainbow");
  expect(rainbow.getAttribute("data-variant")).toBe("outlined");
  expect(rainbow.textContent).toBe("");
});

test("any CSS gradient: painted like a picture, inside its border; what it shows sits over it", () => {
  render(<Avatar gradient="linear-gradient(red, blue)" label="Sunset" />);
  const sunset = screen.getByRole("img", { name: "Sunset" });
  expect(sunset.getAttribute("data-picture")).toBe("");
  expect((sunset as HTMLElement).style.getPropertyValue("--avatar-picture")).toBe("linear-gradient(red, blue)");
  // Nothing else given: the gradient alone, no user icon.
  expect(sunset.querySelector("svg")).toBeNull();
  cleanup();
  render(<Avatar gradient="linear-gradient(red, blue)" name="Ana" />);
  expect(screen.getByRole("img", { name: "Ana" }).textContent).toBe("A");
  cleanup();
  // A picture wins over it; failing, the gradient shows again.
  render(<Avatar gradient="linear-gradient(red, blue)" picture="/ana.webp" name="Ana" />);
  const both = screen.getByRole("img", { name: "Ana" }) as HTMLElement;
  expect(both.style.getPropertyValue("--avatar-picture")).toBe('url("/ana.webp")');
  act(() => loads[0]!.onerror!());
  expect(both.style.getPropertyValue("--avatar-picture")).toBe("linear-gradient(red, blue)");
  expect(both.textContent).toBe("A");
});

test("with nothing to name it (a swatch or a gradient without a label), it is decoration, hidden from assistive technology", () => {
  const { container } = render(<Avatar swatch color="red" />);
  const box = container.querySelector("[data-square]")!;
  expect(box.getAttribute("role")).toBeNull();
  expect(box.getAttribute("aria-hidden")).toBe("true");
});

test("its initial and its icon are the size's text size (12, 14 or 16 pixels), not a share of the avatar", () => {
  expect(fontSizes(compiledStyle("avatar"), ".avatar")).toEqual(["var(--current-font-size)"]);
});
