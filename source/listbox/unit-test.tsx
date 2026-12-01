import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Listbox } from "@sharadox/graphical-user-interface-web-library/listbox";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);
const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];

test("options with ids for the field, the chosen one selected, the active one lit", () => {
  const active = vi.fn();
  const choose = vi.fn();
  render(
    <Listbox
      open
      id="list"
      labelledBy="label"
      options={OPTIONS}
      chosen="b"
      active={0}
      onActive={active}
      onChoose={choose}
    />,
  );
  const options = screen.getAllByRole("option");
  expect(options.map((option) => option.id)).toEqual(["list-0", "list-1"]);
  expect(options[1]!.getAttribute("aria-selected")).toBe("true");
  expect(options[0]!.hasAttribute("data-active")).toBe(true);
  fireEvent.pointerMove(options[1]!);
  expect(active).toHaveBeenLastCalledWith(1);
  // Pressing an option keeps the focus on the field.
  expect(fireEvent.pointerDown(options[1]!)).toBe(false);
  fireEvent.click(options[1]!);
  expect(choose).toHaveBeenLastCalledWith(1);
});

test("by default the list is outlined and its options transparent, index and medium, in the interface's corner and line", () => {
  render(
    <Listbox
      open
      id="list"
      labelledBy="label"
      options={OPTIONS}
      chosen="b"
      active={0}
      onActive={() => {}}
      onChoose={() => {}}
    />,
  );
  expect(screen.getByRole("listbox").getAttribute("data-variant")).toBe("outlined");
  for (const option of screen.getAllByRole("option")) expect(option.getAttribute("data-variant")).toBe("transparent");
  for (const box of [screen.getByRole("listbox"), ...screen.getAllByRole("option")]) {
    expect(box.getAttribute("data-color")).toBe("index");
    expect(box.getAttribute("data-size")).toBe("medium");
    expect(box.hasAttribute("data-style-corner")).toBe(false);
    expect(box.hasAttribute("data-style-line")).toBe(false);
  }
});

test("the chosen option keeps the others' variant, active over their state, with no check; still chosen by a click", () => {
  const choose = vi.fn();
  const { rerender } = render(
    <Listbox
      open
      id="list"
      labelledBy="label"
      options={OPTIONS}
      chosen="b"
      active={0}
      onActive={() => {}}
      onChoose={choose}
    />,
  );
  let options = screen.getAllByRole("option");
  expect(options.map((option) => option.getAttribute("data-state"))).toEqual(["index", "active"]);
  // Its active look says it is chosen: no check mark.
  expect(options.map((option) => option.querySelector("svg") !== null)).toEqual([false, false]);
  rerender(
    <Listbox
      open
      id="list"
      labelledBy="label"
      options={OPTIONS}
      chosen="b"
      active={0}
      onActive={() => {}}
      onChoose={choose}
      option={{ variant: "outlined", state: "hover" }}
    />,
  );
  options = screen.getAllByRole("option");
  expect(options.map((option) => option.getAttribute("data-variant"))).toEqual(["outlined", "outlined"]);
  expect(options.map((option) => option.getAttribute("data-state"))).toEqual(["hover", "active"]);
  fireEvent.click(options[1]!);
  expect(choose).toHaveBeenLastCalledWith(1);
});

test("the chosen option keeps the hand cursor from the box (active keeps it), with no override of its own", () => {
  const sheet = compile(join(process.cwd(), "source/listbox/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.option\) \{[^}]*cursor: pointer/);
  expect(sheet).not.toMatch(/\.option\[data-state=["']?active["']?\]/);
});

test("an empty list says so when told what to say", () => {
  render(
    <Listbox
      open
      id="list"
      labelledBy="label"
      options={[]}
      chosen=""
      active={0}
      onActive={() => {}}
      onChoose={() => {}}
      empty="Nothing."
    />,
  );
  expect(screen.getByText("Nothing.")).toBeDefined();
});

test("comes in with a fade and leaves the same way, backwards, before it goes", () => {
  const properties = {
    id: "list",
    labelledBy: "label",
    options: OPTIONS,
    chosen: "a",
    active: 0,
    onActive: () => {},
    onChoose: () => {},
  };
  const { rerender } = render(<Listbox {...properties} open />);
  rerender(<Listbox {...properties} open={false} />);
  const list = screen.getByRole("listbox");
  expect(list.hasAttribute("data-leaving")).toBe(true);
  fireEvent.animationEnd(list);
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(
    compile(join(process.cwd(), "source/listbox/index.module.scss"), { loadPaths: [join(process.cwd(), "source")] })
      .css,
  ).toMatch(/presence-in/);
});

const LIST = {
  open: true,
  id: "list",
  labelledBy: "label",
  options: OPTIONS,
  chosen: "a",
  active: 0,
  onActive: () => {},
  onChoose: () => {},
};

test("it builds on Box: every base property reaches the list and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Listbox {...LIST} {...base} />,
    (container) => container.querySelector('[role="listbox"]')!,
    { floating: true },
  );
});

test("each option builds on Box: its own properties reach it and win, after the list's look", () => {
  buildsOnBox(
    (base) => <Listbox {...LIST} option={base} />,
    (container) => container.querySelector('[role="option"]')!,
  );
  render(<Listbox {...LIST} color="blue" corner="circle" option={{ corner: "square" }} />);
  const option = screen.getAllByRole("option")[0]!;
  expect(option.getAttribute("data-color")).toBe("blue");
  expect(option.getAttribute("data-style-corner")).toBe("square");
  expect(option.tagName).toBe("LI");
});

test("its own animation end handler runs too", () => {
  const ended = vi.fn();
  render(<Listbox {...LIST} onAnimationEnd={ended} />);
  fireEvent.animationEnd(screen.getByRole("listbox"));
  expect(ended).toHaveBeenCalled();
});

test("an option's own pointer and click handlers join the caller's; a prevented click chooses nothing", () => {
  const move = vi.fn();
  const down = vi.fn();
  const click = vi.fn();
  const active = vi.fn();
  const choose = vi.fn();
  const { unmount } = render(
    <Listbox
      {...LIST}
      onActive={active}
      onChoose={choose}
      option={{ onPointerMove: move, onPointerDown: down, onClick: click }}
    />,
  );
  const option = screen.getAllByRole("option")[1]!;
  fireEvent.pointerMove(option);
  expect(fireEvent.pointerDown(option)).toBe(false);
  fireEvent.click(option);
  expect([move, down, click].map((handler) => handler.mock.calls.length)).toEqual([1, 1, 1]);
  expect(active).toHaveBeenLastCalledWith(1);
  expect(choose).toHaveBeenLastCalledWith(1);
  unmount();
  choose.mockClear();
  render(
    <Listbox
      {...LIST}
      onChoose={choose}
      option={{ onClick: (event: { preventDefault: () => void }) => event.preventDefault() }}
    />,
  );
  fireEvent.click(screen.getAllByRole("option")[1]!);
  expect(choose).not.toHaveBeenCalled();
});

test("the list's own animation end joins the caller's", () => {
  const ended = vi.fn();
  const { rerender } = render(<Listbox {...LIST} onAnimationEnd={ended} />);
  rerender(<Listbox {...LIST} open={false} onAnimationEnd={ended} />);
  fireEvent.animationEnd(screen.getByRole("listbox"));
  expect(ended).toHaveBeenCalledOnce();
  expect(screen.queryByRole("listbox")).toBeNull();
});

test("a property passed as undefined keeps its default", () => {
  render(<Listbox {...LIST} variant={undefined} />);
  expect(screen.getByRole("listbox").getAttribute("data-variant")).toBe("outlined");
});

test("the list is active by default, in the background color's see-through tint (a state, background or background color passed stays), with no hand; each option follows the pointer with it", () => {
  const { rerender } = render(<Listbox {...LIST} />);
  const list = screen.getByRole("listbox");
  expect(list.getAttribute("data-state")).toBe("active");
  expect(list.getAttribute("data-background")).toBeNull();
  expect(list.getAttribute("data-background-color")).toBe("background");
  expect(list.hasAttribute("data-pressable")).toBe(false);
  // Floating over the page: opaque transparency (its see-through alphas mirrored), on by default.
  expect(list.getAttribute("data-opaque-transparency")).toBe("");
  // Its options keep their own.
  expect(screen.getAllByRole("option")[0]!.hasAttribute("data-opaque-transparency")).toBe(false);
  rerender(<Listbox {...LIST} state="index" background="none" backgroundColor="red" />);
  expect(list.getAttribute("data-state")).toBe("index");
  expect(list.getAttribute("data-background")).toBe("none");
  expect(list.getAttribute("data-background-color")).toBe("red");
  // A filled list is filled in its own color; a transparent one takes the tint too.
  rerender(<Listbox {...LIST} variant="filled" color="green" />);
  expect(list.getAttribute("data-background-color")).toBeNull();
  // Filled, it ignores a background color passed: its fill is its own color's, in its color style.
  rerender(<Listbox {...LIST} variant="filled" color="green" backgroundColor="background" />);
  expect(list.getAttribute("data-background-color")).toBeNull();
  rerender(<Listbox {...LIST} variant={{ base: "transparent", 960: "filled" }} color="green" />);
  expect(list.getAttribute("data-background-color")).toBe("background");
  expect(list.getAttribute("data-background-color-960")).toBe("green");
  cleanup();
  followsThePointer(
    (option) => <Listbox {...LIST} option={option} />,
    // Not the chosen one, which is active.
    (container) => container.querySelectorAll('[role="option"]')[1]!,
    { pressable: true },
  );
});

test("no background or blur of its own: the variant's looks, active by default (a passed state wins), glass as usual", () => {
  const sheet = compile(join(process.cwd(), "source/listbox/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).not.toMatch(/\.list \{[^}]*background:/);
  expect(sheet).not.toMatch(/backdrop-filter/);
  expect(sheet).not.toMatch(/frosted/);
  const list = (look: { variant?: "filled"; state?: "enabled" } = {}) =>
    render(
      <Listbox
        open
        id="list"
        labelledBy="label"
        options={OPTIONS}
        chosen="a"
        active={0}
        onActive={() => {}}
        onChoose={() => {}}
        {...look}
      />,
    );
  list();
  expect(screen.getByRole("listbox").getAttribute("data-state")).toBe("active");
  expect(screen.getByRole("listbox").className).not.toMatch("frosted");
  cleanup();
  list({ variant: "filled", state: "enabled" });
  expect(screen.getByRole("listbox").getAttribute("data-variant")).toBe("filled");
  expect(screen.getByRole("listbox").getAttribute("data-state")).toBe("enabled");
});

test("a long option wraps and grows taller: options never shrink in a list that scrolls", () => {
  const sheet = compile(join(process.cwd(), "source/listbox/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.option\) \{[^}]*flex-shrink: 0/);
});

test("on a filled list its options take the text on its fill (color inherit), so they show; their own color wins", () => {
  render(<Listbox {...LIST} variant="filled" color="red" />);
  for (const option of screen.getAllByRole("option")) expect(option.getAttribute("data-color")).toBe("inherit");
  cleanup();
  render(<Listbox {...LIST} variant="filled" color="red" option={{ color: "blue" }} />);
  expect(screen.getAllByRole("option")[0]!.getAttribute("data-color")).toBe("blue");
  cleanup();
  render(<Listbox {...LIST} variant="transparent" color="red" />);
  expect(screen.getAllByRole("option")[0]!.getAttribute("data-color")).toBe("red");
});

test("open, it shows in the top layer, by its field (its parent), out of reach of any ancestor's clipping", () => {
  const show = vi.fn();
  const hide = vi.fn();
  HTMLElement.prototype.showPopover = show;
  HTMLElement.prototype.hidePopover = hide;
  try {
    const { rerender } = render(
      <div data-testid="field">
        <Listbox {...LIST} />
      </div>,
    );
    const list = screen.getByRole("listbox");
    expect(list.getAttribute("popover")).toBe("manual");
    expect(show.mock.contexts).toEqual([list]);
    const name = screen.getByTestId("field").style.getPropertyValue("anchor-name");
    expect(name).not.toBe("");
    expect(list.style.getPropertyValue("position-anchor")).toBe(name);
    // It stays in the top layer while it leaves.
    rerender(
      <div data-testid="field">
        <Listbox {...LIST} open={false} />
      </div>,
    );
    expect(hide).not.toHaveBeenCalled();
    expect(list.isConnected).toBe(true);
    // Then it goes from the page, which takes it out of the top layer.
    fireEvent.animationEnd(list);
    expect(list.isConnected).toBe(false);
  } finally {
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
    delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover;
  }
});

test("without anchor positioning, it is placed under its field and exactly as wide", () => {
  const supports = vi.spyOn(Object.getPrototypeOf(CSS) as typeof CSS, "supports").mockReturnValue(false);
  const width = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
  const height = vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
  const box = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return (
      this.dataset.testid === "field" ? { top: 10, left: 20, width: 240, height: 40 } : { width: 240, height: 100 }
    ) as DOMRect;
  });
  try {
    render(
      <div data-testid="field">
        <Listbox {...LIST} />
      </div>,
    );
    const list = screen.getByRole("listbox");
    expect([list.style.top, list.style.left, list.style.inlineSize]).toEqual(["50px", "20px", "240px"]);
  } finally {
    for (const mock of [supports, width, height, box]) mock.mockRestore();
  }
});

test("its style: in the top layer, below its field and exactly as wide (long options wrap), flipping above without room", () => {
  const sheet = compile(join(process.cwd(), "source/listbox/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /\.list \{[^}]*position: fixed;[^}]*position-area: y-end span-x-end;[^}]*position-try-fallbacks:/,
  );
  expect(sheet).toMatch(/\.list \{[^}]*[{;]\s*inline-size: anchor-size\(width, 0px\);/);
  // Never wider than its field: long options wrap, even within a word.
  expect(sheet).not.toMatch(/min-inline-size/);
  expect(sheet).toMatch(/\.option\) \{[^}]*overflow-wrap: anywhere/);
  expect(sheet).toMatch(/\.list \{[^}]*margin-block: var\(--scale-4\);/);
  expect(sheet).not.toMatch(/inset-block-start: calc\(100%/);
});

test("its options sit 4px apart unless the list is given a gap", () => {
  const sheet = compile(join(process.cwd(), "source/listbox/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.list:where\(:not\(\[data-gap\]\)\) \{[^}]*gap: var\(--scale-4\)/);
  render(<Listbox {...LIST} gap={8} />);
  expect(screen.getByRole("listbox").getAttribute("data-gap")).toBe("8");
});

test("an empty list's words are in the list's text color, the text on its fill when filled", () => {
  const sheet = compile(join(process.cwd(), "source/listbox/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.empty\)? ?\{[^}]*color: inherit/);
  expect(sheet).not.toContain("--middleground-color");
});

test("an option can show more than its words (a flag beside a name): its content, in its main section", () => {
  render(
    <Listbox
      {...LIST}
      options={[{ value: "pt", label: "Portugal", content: <b data-flag="">PT Portugal</b> }, ...OPTIONS]}
    />,
  );
  const [first, second] = screen.getAllByRole("option");
  expect(first!.querySelector("[data-flag]")!.textContent).toBe("PT Portugal");
  expect(second!.textContent).toBe("Alpha");
});

test("opaque transparency off when passed false", () => {
  render(<Listbox {...LIST} opaqueTransparency={false} />);
  expect(screen.getByRole("listbox").hasAttribute("data-opaque-transparency")).toBe(false);
});
