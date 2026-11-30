import { join } from "node:path";
import { compile } from "sass";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { EmptyState } from "@sharadox/graphical-user-interface-web-library/empty-state";
import type { EmptyStateProperties } from "@sharadox/graphical-user-interface-web-library/empty-state/type";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

test("a centered column: its icon, its title as a heading, its text and its actions", () => {
  const { container } = render(
    <EmptyState
      icon="users"
      title="No Members Yet"
      text="Invite someone to start."
      actions={<button>Invite</button>}
    />,
  );
  const box = container.firstElementChild!;
  expect(box.getAttribute("data-direction")).toBe("top-to-bottom");
  expect(box.getAttribute("data-align")).toBe("center");
  expect(box.getAttribute("data-justify")).toBe("center");
  expect(box.getAttribute("data-text-align")).toBe("center");
  expect(box.getAttribute("data-variant")).toBe("outlined");
  expect(box.getAttribute("data-color")).toBe("index");
  expect(box.getAttribute("data-gap")).toBe("16");
  expect(box.getAttribute("data-padding")).toBe("32");
  expect(screen.getByRole("heading", { level: 2, name: "No Members Yet" })).toBeDefined();
  expect(screen.getByText("Invite someone to start.").tagName).toBe("P");
  expect(screen.getByRole("button", { name: "Invite" })).toBeDefined();
  // The icon is decorative and sits in its illustration box, before the title.
  const illustration = container.querySelector("[data-part='illustration']")!;
  expect(illustration.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  expect(illustration.compareDocumentPosition(screen.getByRole("heading"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

test("an illustration of its own replaces the icon; a heading level of its own; only what is given shows", () => {
  const { container } = render(
    <EmptyState title="Nothing Here" headingLevel={3} illustration={<img alt="" src="/empty.svg" />} icon="users" />,
  );
  expect(screen.getByRole("heading", { level: 3 })).toBeDefined();
  const illustration = container.querySelector("[data-part='illustration']")!;
  expect(illustration.querySelector("img")).not.toBeNull();
  expect(illustration.querySelector("svg")).toBeNull();
  expect(container.querySelector("p")).toBeNull();
  expect(container.querySelector("[data-part='actions']")).toBeNull();
  cleanup();
  const { container: bare } = render(<EmptyState title="Nothing Here">More words</EmptyState>);
  expect(bare.querySelector("[data-part='illustration']")).toBeNull();
  expect(bare.textContent).toBe("Nothing HereMore words");
});

test("it builds on Box: every base property reaches it and wins over its defaults (its icon is the illustration's)", () => {
  buildsOnBox(
    (base) => <EmptyState title="Nothing Here" {...(base as Partial<EmptyStateProperties>)} />,
    (container) => container.firstElementChild!,
    { without: ["icon"] },
  );
});

test("its parts build on Box, taking its look first; on a fill they take the text on it", () => {
  const draw = (part: string) => (base: object) => (
    <EmptyState title="Title" text="Text" icon="users" actions={<button>Go</button>} {...{ [part]: base }} />
  );
  for (const [part, name] of [
    ["illustrationBox", "illustration"],
    ["textBox", "text"],
    ["actionsBox", "actions"],
    ["titleBox", "title"],
  ] as const)
    buildsOnBox(draw(part), (container) => container.querySelector(`[data-part='${name}']`)!);
  render(<EmptyState title="Title" text="Text" variant="filled" color="red" />);
  expect(screen.getByRole("heading").getAttribute("data-color")).toBe("inherit");
  expect(screen.getByText("Text").getAttribute("data-color")).toBe("inherit");
});

test("enabled by default: nothing in it is pressed", () => {
  followsThePointer(
    (base) => <EmptyState title="Nothing Here" {...(base as Partial<EmptyStateProperties>)} />,
    (container) => container.firstElementChild!,
  );
});

test("its title is a heading in the active color, its icon large, its text in running width", () => {
  const sheet = compile(join(process.cwd(), "source/empty-state/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/\.title\) \{[^}]*color: var\(--title-color, var\(--current-active-color\)\)/);
  expect(sheet).toMatch(/\.illustration\) \{[^}]*font-size: var\(--scale-32\)/);
  expect(sheet).toMatch(/\.text\) \{[^}]*max-inline-size: /);
});
