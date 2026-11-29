import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Listbox } from "@sharadox/graphical-user-interface-web-library/listbox";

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

test("its own background is glass", () => {
  const sheet = compile(join(process.cwd(), "source/listbox/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /\.list \{[^}]*background: [^;]+;[^}]*-webkit-backdrop-filter: blur\(var\(--glass-blur\)\);[^}]*backdrop-filter: blur\(var\(--glass-blur\)\)/,
  );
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
