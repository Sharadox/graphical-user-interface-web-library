import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Choice } from "@sharadox/graphical-user-interface-web-library/choice";
import { defineInterface } from "@sharadox/graphical-user-interface-web-library/interface-configuration";
import { interfaceStyles } from "@sharadox/graphical-user-interface-web-library/interface-styles";
import { StyleSwitch } from "@sharadox/graphical-user-interface-web-library/style-switch";
import { BASE_PROPERTIES } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

// The real choice, watched: what the switch passes it.
vi.mock("@sharadox/graphical-user-interface-web-library/choice", async (original) => {
  const module = await original<typeof import("@sharadox/graphical-user-interface-web-library/choice")>();
  return { Choice: vi.fn(module.Choice) };
});

afterEach(cleanup);
const STYLES = interfaceStyles(defineInterface());
const LABELS = { system: "Inherit", white: "White", black: "Black" };

test("one radio per choice in the style library's order, the current one checked and active", () => {
  render(<StyleSwitch configuration={STYLES} group="color" label="Color" labels={LABELS} />);
  const group = screen.getByRole("radiogroup", { name: "Color" });
  const radios = screen.getAllByRole("radio");
  expect(group.contains(radios[0]!)).toBe(true);
  expect(radios.map((radio) => radio.textContent)).toEqual(["White", "Inherit", "Black"]);
  expect(radios.map((radio) => radio.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
  expect(radios.map((radio) => radio.getAttribute("data-variant"))).toEqual([
    "transparent",
    "transparent",
    "transparent",
  ]);
  expect(radios.map((radio) => radio.getAttribute("data-state"))).toEqual(["index", "active", "index"]);
});

test("choosing applies the style to the page and remembers it", async () => {
  render(<StyleSwitch configuration={STYLES} group="color" label="Color" labels={LABELS} size="small" />);
  fireEvent.click(screen.getByRole("radio", { name: "Black" }));
  expect(document.documentElement.getAttribute("data-style-color")).toBe("black");
  expect(localStorage.getItem("style-color")).toBe("black");
  await waitFor(() => expect(screen.getByRole("radio", { name: "Black" }).getAttribute("aria-checked")).toBe("true"));
  expect(screen.getByRole("radio", { name: "Black" }).getAttribute("data-size")).toBe("small");
});

test("a choice without a label shows its name", () => {
  render(<StyleSwitch configuration={STYLES} group="corner" label="Corner" />);
  expect(screen.getAllByRole("radio").map((radio) => radio.textContent)).toEqual([
    "square",
    "rounded-square",
    "circle",
  ]);
});

test("it builds on its choice: every base property reaches it, winning over its defaults", () => {
  const sections = { prefix: "P", suffix: "S", icon: "check", as: "section" } as const;
  render(<StyleSwitch configuration={STYLES} group="color" label="Color" {...BASE_PROPERTIES} {...sections} />);
  expect(vi.mocked(Choice).mock.lastCall![0]).toEqual(
    expect.objectContaining({ ...BASE_PROPERTIES, ...sections, label: "Color" }),
  );
});

test("it is medium by default, as in a header beside the bar's other buttons, unless a size is passed", () => {
  render(<StyleSwitch configuration={STYLES} group="color" label="Color" />);
  expect(screen.getByRole("radiogroup").getAttribute("data-size")).toBe("medium");
  for (const radio of screen.getAllByRole("radio")) expect(radio.getAttribute("data-size")).toBe("medium");
  cleanup();
  render(<StyleSwitch configuration={STYLES} group="color" label="Color" size="large" />);
  for (const radio of screen.getAllByRole("radio")) expect(radio.getAttribute("data-size")).toBe("large");
});
