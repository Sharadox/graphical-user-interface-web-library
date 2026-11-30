import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Choice } from "@sharadox/graphical-user-interface-web-library/choice";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);
const OPTIONS = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

test("a radio group: the chosen option checked, active in the others' variant and the only one in the tab order", () => {
  render(<Choice label="Size" options={OPTIONS} value="medium" onChange={() => {}} />);
  expect(screen.getByRole("radiogroup", { name: "Size" })).toBeDefined();
  const radios = screen.getAllByRole("radio");
  expect(radios.map((radio) => radio.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
  expect(radios.map((radio) => radio.getAttribute("data-variant"))).toEqual([
    "transparent",
    "transparent",
    "transparent",
  ]);
  expect(radios.map((radio) => radio.getAttribute("data-size"))).toEqual(["medium", "medium", "medium"]);
  expect(radios[0]!.hasAttribute("data-style-corner")).toBe(false);
  expect(radios[0]!.hasAttribute("data-style-line")).toBe(false);
  expect(radios.map((radio) => radio.getAttribute("data-state"))).toEqual(["index", "active", "index"]);
  expect(radios[0]!.getAttribute("data-color")).toBe("index");
  expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, 0, -1]);
});

test("a click chooses; arrow keys move and choose, wrapping around, Home and End jump", () => {
  const change = vi.fn();
  const { rerender } = render(<Choice label="Size" options={OPTIONS} value="medium" onChange={change} />);
  fireEvent.click(screen.getByRole("radio", { name: "Large" }));
  expect(change).toHaveBeenLastCalledWith("large");
  const medium = screen.getByRole("radio", { name: "Medium" });
  fireEvent.keyDown(medium, { key: "ArrowRight" });
  expect(change).toHaveBeenLastCalledWith("large");
  expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Large" }));
  fireEvent.keyDown(medium, { key: "ArrowLeft" });
  expect(change).toHaveBeenLastCalledWith("small");
  fireEvent.keyDown(medium, { key: "ArrowDown" });
  expect(change).toHaveBeenLastCalledWith("large");
  fireEvent.keyDown(medium, { key: "ArrowUp" });
  expect(change).toHaveBeenLastCalledWith("small");
  rerender(<Choice label="Size" options={OPTIONS} value="large" onChange={change} />);
  fireEvent.keyDown(screen.getByRole("radio", { name: "Large" }), { key: "ArrowRight" });
  expect(change).toHaveBeenLastCalledWith("small");
  fireEvent.keyDown(screen.getByRole("radio", { name: "Large" }), { key: "Home" });
  expect(change).toHaveBeenLastCalledWith("small");
  fireEvent.keyDown(screen.getByRole("radio", { name: "Large" }), { key: "End" });
  expect(change).toHaveBeenLastCalledWith("large");
  change.mockClear();
  fireEvent.keyDown(screen.getByRole("radio", { name: "Large" }), { key: "a" });
  expect(change).not.toHaveBeenCalled();
});

test("with no option chosen the first takes the tab; size, color and a class pass through", () => {
  const { container } = render(
    <Choice label="Size" options={OPTIONS} value="" onChange={() => {}} size="small" color="red" className="custom" />,
  );
  expect(screen.getAllByRole("radio").map((radio) => radio.tabIndex)).toEqual([0, -1, -1]);
  expect(screen.getAllByRole("radio")[0]!.getAttribute("data-size")).toBe("small");
  expect(screen.getAllByRole("radio")[0]!.getAttribute("data-color")).toBe("red");
  expect(container.firstElementChild!.className).toContain("custom");
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("its options take its looks, and their own (the chosen one keeps their variant, active over their state), and an icon each", () => {
  render(
    <Choice
      label="Size"
      options={[
        { value: "small", label: "Small", icon: "plus" },
        { value: "large", label: "Large" },
      ]}
      value="small"
      onChange={() => {}}
      option={{ variant: "outlined", state: "hover" }}
      color="red"
      colorStyle="black"
      corner="circle"
      line="dashed"
      size="large"
      glass={false}
      glow
    />,
  );
  const [small, large] = screen.getAllByRole("radio");
  expect(looks(large!)).toEqual(
    expect.objectContaining({
      "data-color": "red",
      "data-style-color": "black",
      "data-style-corner": "circle",
      "data-style-line": "dashed",
      "data-size": "large",
      "data-glass": "false",
    }),
  );
  expect(large!.getAttribute("data-variant")).toBe("outlined");
  expect(large!.getAttribute("data-state")).toBe("hover");
  expect(small!.getAttribute("data-variant")).toBe("outlined");
  expect(small!.getAttribute("data-state")).toBe("active");
  expect(small!.querySelector("svg")).not.toBeNull();
});

test("it builds on Box: every base property reaches the group's box and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Choice label="Size" options={OPTIONS} value="small" onChange={() => {}} {...(base as object)} />,
    (container) => container.querySelector('[role="radiogroup"]')!,
  );
});

test("its options are a part, each with every base property", () => {
  buildsOnBox(
    (base) => <Choice label="Size" options={OPTIONS} value="small" onChange={() => {}} option={base} />,
    (container) => container.querySelectorAll('[role="radio"]')[1]!,
    // Each option is a Button, which stays a <button> to be pressed with the keyboard.
    { without: ["as"] },
  );
});

test("an option's own click and key handlers join the caller's; a prevented click chooses nothing", () => {
  const click = vi.fn();
  const key = vi.fn();
  const change = vi.fn();
  const { unmount } = render(
    <Choice
      label="Size"
      options={OPTIONS}
      value="small"
      onChange={change}
      option={{ onClick: click, onKeyDown: key }}
    />,
  );
  fireEvent.click(screen.getByRole("radio", { name: "Large" }));
  expect(click).toHaveBeenCalledOnce();
  expect(change).toHaveBeenLastCalledWith("large");
  fireEvent.keyDown(screen.getByRole("radio", { name: "Small" }), { key: "End" });
  expect(key).toHaveBeenCalledOnce();
  expect(change).toHaveBeenCalledTimes(2);
  // The chosen option, active, still takes its clicks.
  fireEvent.click(screen.getByRole("radio", { name: "Small" }));
  expect(click).toHaveBeenCalledTimes(2);
  unmount();
  change.mockClear();
  render(
    <Choice
      label="Size"
      options={OPTIONS}
      value="small"
      onChange={change}
      option={{ onClick: (event: { preventDefault: () => void }) => event.preventDefault() }}
    />,
  );
  fireEvent.click(screen.getByRole("radio", { name: "Large" }));
  expect(change).not.toHaveBeenCalled();
});

test("a property passed as undefined keeps its default", () => {
  render(<Choice label="Size" options={OPTIONS} value="small" onChange={() => {}} wrap={undefined} />);
  expect(screen.getByRole("radiogroup").getAttribute("data-wrap")).toBe("wrap");
});

test("the group (a layout row) is enabled by default and each option follows the pointer with the hand cursor", () => {
  followsThePointer(
    (base) => <Choice label="Size" options={OPTIONS} value="small" onChange={() => {}} {...(base as object)} />,
    (container) => container.querySelector('[role="radiogroup"]')!,
  );
  followsThePointer(
    (option) => <Choice label="Size" options={OPTIONS} value="small" onChange={() => {}} option={option} />,
    (container) => container.querySelectorAll('[role="radio"]')[1]!,
    { pressable: true },
  );
});

test("a filled choice's options take the text on its fill", () => {
  render(
    <Choice
      label="Size"
      options={[
        { value: "small", label: "Small" },
        { value: "large", label: "Large" },
      ]}
      value="small"
      onChange={() => {}}
      variant="filled"
      color="red"
    />,
  );
  for (const option of screen.getAllByRole("radio")) expect(option.getAttribute("data-color")).toBe("inherit");
});
