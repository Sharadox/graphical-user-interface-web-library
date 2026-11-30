import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { DescriptionList } from "@sharadox/graphical-user-interface-web-library/description-list";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

const ITEMS = [
  { id: "name", label: "Name", value: "Ana Silva" },
  { id: "email", label: "Email", value: "ana@example.com", action: <button>Copy</button> },
];

test("a dl of rows, each a dt and its dd, label beside value by default", () => {
  const { container } = render(<DescriptionList items={ITEMS} />);
  const list = container.firstElementChild!;
  expect(list.tagName).toBe("DL");
  expect(list.getAttribute("data-orientation")).toBe("horizontal");
  const rows = [...list.children];
  expect(rows).toHaveLength(2);
  expect(rows[0]!.tagName).toBe("DIV");
  expect(rows[0]!.querySelector("dt")!.textContent).toBe("Name");
  expect(rows[0]!.querySelector("dd")!.textContent).toBe("Ana Silva");
  expect(rows[1]!.querySelector("[data-description-action]")!.textContent).toBe("Copy");
  expect(rows[0]!.querySelector("[data-description-action]")).toBeNull();
});

test("neutral: plain, index, medium, its rows 4 apart, its text from the start", () => {
  const { container } = render(<DescriptionList items={ITEMS} />);
  const list = container.firstElementChild!;
  expect(list.getAttribute("data-color")).toBe("index");
  expect(list.getAttribute("data-size")).toBe("medium");
  expect(list.getAttribute("data-gap")).toBe("4");
  expect(list.getAttribute("data-text-align")).toBe("start");
  expect(list.hasAttribute("data-variant")).toBe(false);
});

test("vertical: the label above its value; per breakpoint too", () => {
  const { container, rerender } = render(<DescriptionList items={ITEMS} orientation="vertical" />);
  const list = container.firstElementChild!;
  expect(list.getAttribute("data-orientation")).toBe("vertical");
  rerender(<DescriptionList items={ITEMS} orientation={{ base: "vertical", 640: "horizontal" }} />);
  expect(list.getAttribute("data-orientation")).toBe("vertical");
  expect(list.getAttribute("data-orientation-640")).toBe("horizontal");
  const sheet = compiledStyle("description-list");
  expect(sheet).toMatch(/\.list\[data-orientation=horizontal\][^{]*\{[^}]*grid-template-columns/);
  expect(sheet).toMatch(/@media \(min-width: 640px\)[^@]*\.list\[data-orientation-640=vertical\]/);
  expect(sheet).toMatch(/@media \(min-width: 1280px\)/);
});

test("a value still on its way shows a skeleton the size of the value", () => {
  render(
    <DescriptionList
      loadingLabel="Loading…"
      items={[
        { id: "name", label: "Name", loading: true, skeletonWidth: "12ch" },
        { id: "email", label: "Email", loading: true },
      ]}
    />,
  );
  const [first, second] = screen.getAllByRole("status", { name: "Loading…" });
  expect(first!.closest("dd")).not.toBeNull();
  expect((first as HTMLElement).style.width).toBe("12ch");
  expect((second as HTMLElement).style.width).toBe("8ch");
});

test("each row, label, value and action builds on Box", () => {
  buildsOnBox(
    (base) => <DescriptionList items={ITEMS} {...base} />,
    (container) => container.firstElementChild!,
  );
  buildsOnBox(
    (row) => <DescriptionList items={ITEMS} row={row} />,
    (container) => container.firstElementChild!.firstElementChild!,
  );
  buildsOnBox(
    (labelBox) => <DescriptionList items={ITEMS} labelBox={labelBox} />,
    (container) => container.querySelector("[data-description-label]")!,
  );
  buildsOnBox(
    (valueBox) => <DescriptionList items={ITEMS} valueBox={valueBox} />,
    (container) => container.querySelector("[data-description-value]")!,
  );
  buildsOnBox(
    (actionBox) => <DescriptionList items={ITEMS} actionBox={actionBox} />,
    (container) => container.querySelector("[data-description-action]")!,
  );
});

test("its parts take the list's color, color style, corner, line, size and glass; their own win", () => {
  const { container } = render(<DescriptionList items={ITEMS} color="red" size="large" labelBox={{ color: "blue" }} />);
  expect(container.querySelector("dt")!.getAttribute("data-color")).toBe("blue");
  expect(container.querySelector("dt")!.getAttribute("data-size")).toBe("large");
  expect(container.querySelector("dd")!.getAttribute("data-color")).toBe("red");
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<DescriptionList items={ITEMS} color={undefined} />);
  expect(container.firstElementChild!.getAttribute("data-color")).toBe("index");
});

test("it is enabled by default (nothing presses it), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <DescriptionList items={ITEMS} {...base} />,
    (container) => container.firstElementChild!,
  );
});
