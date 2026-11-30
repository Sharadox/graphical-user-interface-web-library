import { join } from "node:path";
import { compile } from "sass";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Tabs } from "@sharadox/graphical-user-interface-web-library/tabs";
import type { TabsProperties } from "@sharadox/graphical-user-interface-web-library/tabs/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);
const TABS = [
  { value: "profile", label: "Profile", content: <p>Profile panel</p> },
  { value: "security", label: "Security", content: <p>Security panel</p> },
  { value: "billing", label: "Billing", content: <p>Billing panel</p> },
];

test("a tab list named by its label; the chosen tab active in the others' variant, its panel shown and labelled by it", () => {
  render(<Tabs label="Account" tabs={TABS} />);
  expect(screen.getByRole("tablist", { name: "Account" })).toBeDefined();
  const tabs = screen.getAllByRole("tab");
  expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
  expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
  expect(tabs.map((tab) => tab.getAttribute("data-variant"))).toEqual(["transparent", "transparent", "transparent"]);
  expect(tabs.map((tab) => tab.getAttribute("data-size"))).toEqual(["medium", "medium", "medium"]);
  expect(tabs[0]!.hasAttribute("data-style-corner")).toBe(false);
  expect(tabs[0]!.hasAttribute("data-style-line")).toBe(false);
  expect(tabs.map((tab) => tab.getAttribute("data-state"))).toEqual(["active", "index", "index"]);
  expect(tabs[0]!.getAttribute("data-color")).toBe("index");
  const panel = screen.getByRole("tabpanel");
  expect(panel.textContent).toBe("Profile panel");
  expect(panel.getAttribute("aria-labelledby")).toBe(tabs[0]!.id);
  expect(tabs[0]!.getAttribute("aria-controls")).toBe(panel.id);
  expect(panel.tabIndex).toBe(0);
});

test("a click or the arrow keys choose, wrapping around; Home and End jump", () => {
  const change = vi.fn();
  render(<Tabs label="Account" tabs={TABS} defaultValue="security" onChange={change} />);
  expect(screen.getByRole("tabpanel").textContent).toBe("Security panel");
  fireEvent.click(screen.getByRole("tab", { name: "Billing" }));
  expect(change).toHaveBeenLastCalledWith("billing");
  expect(screen.getByRole("tabpanel").textContent).toBe("Billing panel");
  const billing = screen.getByRole("tab", { name: "Billing" });
  fireEvent.keyDown(billing, { key: "ArrowRight" });
  expect(screen.getByRole("tabpanel").textContent).toBe("Profile panel");
  expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Profile" }));
  fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
  expect(change).toHaveBeenLastCalledWith("billing");
  fireEvent.keyDown(document.activeElement!, { key: "Home" });
  expect(change).toHaveBeenLastCalledWith("profile");
  fireEvent.keyDown(document.activeElement!, { key: "End" });
  expect(change).toHaveBeenLastCalledWith("billing");
  change.mockClear();
  fireEvent.keyDown(document.activeElement!, { key: "Enter" });
  expect(change).not.toHaveBeenCalled();
});

test("controlled, and any look for the tabs", () => {
  const change = vi.fn();
  render(<Tabs label="Account" tabs={TABS} value="security" onChange={change} color="blue" size="small" />);
  fireEvent.click(screen.getByRole("tab", { name: "Profile" }));
  expect(change).toHaveBeenLastCalledWith("profile");
  expect(screen.getByRole("tabpanel").textContent).toBe("Security panel");
  expect(screen.getByRole("tab", { name: "Security" }).getAttribute("data-color")).toBe("blue");
  expect(screen.getByRole("tab", { name: "Security" }).getAttribute("data-size")).toBe("small");
});

test("the tab list's line runs straight, without corners: defaults its own passed look replaces", () => {
  const sheet = compile(join(process.cwd(), "source/tabs/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).not.toMatch(/\.list \{[^}]*(border|padding)/);
  expect(sheet).toMatch(/\.lined \{[^}]*border-block-end: /);
  expect(sheet).toMatch(/\.straight \{[^}]*border-radius: 0/);
  expect(sheet).toMatch(/\.padded \{[^}]*padding-block-end: var\(--scale-8\)/);
  const { unmount } = render(<Tabs label="Sections" tabs={TABS} corner="circle" />);
  for (const name of ["lined", "straight", "padded"]) expect(screen.getByRole("tablist").className).toMatch(name);
  unmount();
  render(<Tabs label="Sections" tabs={TABS} list={{ variant: "outlined", corner: "circle", padding: 4 }} />);
  for (const name of ["lined", "straight", "padded"]) expect(screen.getByRole("tablist").className).not.toMatch(name);
  cleanup();
  // While it draws its line, the line stays straight even with a corner of its own: only outlines follow corners.
  render(<Tabs label="Sections" tabs={TABS} list={{ corner: "circle" }} />);
  for (const name of ["lined", "straight"]) expect(screen.getByRole("tablist").className).toMatch(name);
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("takes every look for its tabs (the chosen one keeps their variant, active over their state), and an icon per tab", () => {
  render(
    <Tabs
      label="Sections"
      tabs={[
        { value: "one", label: "One", content: "First", icon: "plus" },
        { value: "two", label: "Two", content: "Second" },
      ]}
      tab={{ variant: "outlined", state: "hover" }}
      color="red"
      colorStyle="black"
      corner="circle"
      line="dashed"
      size="large"
      glass={false}
      glow
    />,
  );
  const [one, two] = screen.getAllByRole("tab");
  expect(looks(two!)).toEqual(
    expect.objectContaining({
      "data-color": "red",
      "data-style-color": "black",
      "data-style-corner": "circle",
      "data-style-line": "dashed",
      "data-size": "large",
      "data-glass": "false",
    }),
  );
  expect(two!.getAttribute("data-variant")).toBe("outlined");
  expect(two!.getAttribute("data-state")).toBe("hover");
  expect(one!.getAttribute("data-variant")).toBe("outlined");
  expect(one!.getAttribute("data-state")).toBe("active");
  expect(one!.querySelector("svg")).not.toBeNull();
});

test("it builds on Box: every base property reaches the whole tabs box and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Tabs label="Account" tabs={TABS} {...(base as Partial<TabsProperties>)} />,
    (container) => container.firstElementChild!,
  );
});

test("its list and panel build on Box, taking the whole box's look first", () => {
  buildsOnBox(
    (list) => <Tabs label="Account" tabs={TABS} list={list} />,
    (container) => container.querySelector('[aria-label="Account"]')!,
  );
  buildsOnBox(
    (panel) => <Tabs label="Account" tabs={TABS} panel={panel} />,
    (container) => container.querySelector('[id$="-panel"]')!,
  );
  render(<Tabs label="Account" tabs={TABS} color="red" panel={{ padding: 16 }} />);
  const panel = screen.getByRole("tabpanel");
  expect(panel.getAttribute("data-color")).toBe("red");
  expect(panel.getAttribute("data-padding")).toBe("16");
});

test("each tab builds on Box (a button; the chosen one stays active), its own icon before the one given to all", () => {
  buildsOnBox(
    (tab) => <Tabs label="Account" tabs={TABS} tab={tab} />,
    (container) => container.querySelectorAll('[role="tab"]')[1]!,
    // A button it stays: it is what chooses its panel.
    { without: ["as"] },
  );
  render(
    <Tabs
      label="Account"
      tabs={[{ value: "one", label: "One", content: "First", icon: "plus" }, ...TABS]}
      tab={{ icon: "check" }}
    />,
  );
  const [one, profile] = screen.getAllByRole("tab");
  expect(one!.querySelectorAll("svg")).toHaveLength(1);
  expect(profile!.querySelectorAll("svg")).toHaveLength(1);
});

test("a chosen tab's panel fades in", () => {
  expect(
    compile(join(process.cwd(), "source/tabs/index.module.scss"), { loadPaths: [join(process.cwd(), "source")] }).css,
  ).toMatch(/\.panel\)[^{]*\{[^}]*animation: [\w-]*presence-in/);
});

test("a tab's own click and key handlers join the caller's; a prevented click chooses nothing", () => {
  const click = vi.fn();
  const key = vi.fn();
  const change = vi.fn();
  const { unmount } = render(
    <Tabs label="Account" tabs={TABS} onChange={change} tab={{ onClick: click, onKeyDown: key }} />,
  );
  fireEvent.click(screen.getByRole("tab", { name: "Billing" }));
  expect(click).toHaveBeenCalledOnce();
  expect(change).toHaveBeenLastCalledWith("billing");
  // The chosen tab, active, still takes its clicks.
  fireEvent.click(screen.getByRole("tab", { name: "Billing" }));
  expect(click).toHaveBeenCalledTimes(2);
  fireEvent.keyDown(screen.getByRole("tab", { name: "Billing" }), { key: "Home" });
  expect(key).toHaveBeenCalledOnce();
  expect(change).toHaveBeenLastCalledWith("profile");
  unmount();
  change.mockClear();
  render(
    <Tabs
      label="Account"
      tabs={TABS}
      onChange={change}
      tab={{ onClick: (event: { preventDefault: () => void }) => event.preventDefault() }}
    />,
  );
  fireEvent.click(screen.getByRole("tab", { name: "Billing" }));
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByRole("tabpanel").textContent).toBe("Profile panel");
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<Tabs label="Account" tabs={TABS} direction={undefined} />);
  expect(container.firstElementChild!.getAttribute("data-direction")).toBe("top-to-bottom");
});

test("the whole, its list and its panel (layout) are enabled by default; each tab follows the pointer with the hand cursor", () => {
  followsThePointer(
    (base) => <Tabs label="Account" tabs={TABS} {...(base as Partial<TabsProperties>)} />,
    (container) => container.firstElementChild!,
  );
  followsThePointer(
    (panel) => <Tabs label="Account" tabs={TABS} panel={panel} />,
    (container) => container.querySelector('[id$="-panel"]')!,
  );
  followsThePointer(
    (tab) => <Tabs label="Account" tabs={TABS} tab={tab} />,
    (container) => container.querySelectorAll('[role="tab"]')[1]!,
    { pressable: true },
  );
  followsThePointer(
    (list) => <Tabs label="Account" tabs={TABS} list={list} />,
    (container) => container.querySelector('[aria-label="Account"]')!,
  );
});

test("filled tabs: the list, the tabs and the panel take the text on the fill; the list's line is in its color", () => {
  render(<Tabs label="Sections" tabs={TABS} variant="filled" color="red" />);
  for (const part of [screen.getByRole("tablist"), ...screen.getAllByRole("tab"), screen.getByRole("tabpanel")])
    expect(part.getAttribute("data-color")).toBe("inherit");
  const sheet = compile(join(process.cwd(), "source/tabs/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(
    /\.lined \{[^}]*border-block-end: var\(--line-thickness\) var\(--line-style\) var\(--current-border-color\)/,
  );
});
