import { join } from "node:path";
import { compile } from "sass";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Card } from "@sharadox/graphical-user-interface-web-library/card";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle, fontSizes } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";

afterEach(cleanup);

test("an outlined article: title, description and content, the action beside them", () => {
  render(
    <Card title="Email" description="Where codes are sent." action={<button type="button">Edit</button>}>
      <p>ana@example.com</p>
    </Card>,
  );
  const card = screen.getByRole("article");
  expect(card.getAttribute("data-variant")).toBe("outlined");
  expect(card.getAttribute("data-color")).toBe("index");
  expect(card.getAttribute("data-padding")).toBe("24");
  expect(screen.getByRole("heading", { name: "Email" }).tagName).toBe("H2");
  expect(screen.getByText("Where codes are sent.")).toBeDefined();
  expect(screen.getByText("ana@example.com")).toBeDefined();
  expect(card.lastElementChild!.textContent).toBe("Edit");
});

test("a chosen heading level, look and element; nothing empty is drawn", () => {
  render(
    <Card
      as="section"
      title="Plain"
      headingLevel={3}
      variant="filled"
      color="blue"
      padding={16}
      aria-label="Plain card"
    />,
  );
  const card = screen.getByRole("region", { name: "Plain card" });
  expect(screen.getByRole("heading", { name: "Plain" }).tagName).toBe("H3");
  expect(card.getAttribute("data-variant")).toBe("filled");
  expect(card.getAttribute("data-color")).toBe("blue");
  expect(card.getAttribute("data-padding")).toBe("16");
  expect(card.querySelectorAll("p")).toHaveLength(0);
  cleanup();
  const { container } = render(<Card>Only content</Card>);
  expect(container.querySelector("h2")).toBeNull();
  expect(container.textContent).toBe("Only content");
});

test("titles are in their color's active color (foreground on index), or its text on a fill: card, dialog, accordion", () => {
  const compiled = (name: string) =>
    compile(join(process.cwd(), `source/${name}/index.module.scss`), { loadPaths: [join(process.cwd(), "source")] })
      .css;
  expect(compiled("card")).toMatch(/\.title\)? ?\{[^}]*color: var\(--title-color, var\(--current-active-color\)\)/);
  expect(compiled("dialog")).toMatch(/\.title\)? ?\{[^}]*color: var\(--title-color, var\(--current-active-color\)\)/);
  expect(compiled("accordion")).toMatch(
    /\.button\)? ?\{[^}]*color: var\(--title-color, var\(--current-active-color\)\)/,
  );
});

test("it builds on Box: every base property reaches the card and wins over its defaults", () => {
  buildsOnBox(
    (base) => (
      <Card title="T" action="A" {...base}>
        C
      </Card>
    ),
    (container) => container.firstElementChild!,
  );
});

test("its body is a part: every base property reaches it, over its defaults", () => {
  buildsOnBox(
    (base) => <Card title="T" action="A" body={base} />,
    (container) => container.firstElementChild!.firstElementChild!,
  );
});

test("its action box is a part: every base property reaches it, over its defaults", () => {
  buildsOnBox(
    (base) => <Card title="T" action="A" actionBox={base} />,
    (container) => container.firstElementChild!.lastElementChild!,
  );
});

test("its parts take the card's color, color style, corner, line, size and glass; their own win", () => {
  render(<Card title="T" action="A" color="red" corner="circle" glass={false} body={{ color: "blue" }} />);
  const [body, action] = [...screen.getByRole("article").children];
  expect(body!.getAttribute("data-color")).toBe("blue");
  expect(body!.getAttribute("data-style-corner")).toBe("circle");
  expect(action!.getAttribute("data-color")).toBe("red");
  expect(action!.getAttribute("data-glass")).toBe("false");
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<Card title="Title" variant={undefined} />);
  expect(container.querySelector("article")!.getAttribute("data-variant")).toBe("outlined");
});

test("it is enabled by default, without the hand cursor, and follows the pointer with a click handler; a set state stays; its body and action box too", () => {
  followsThePointer(
    (base) => <Card title="T" action="A" {...base} />,
    (container) => container.firstElementChild!,
  );
  followsThePointer(
    (base) => <Card title="T" onClick={() => {}} {...base} />,
    (container) => container.firstElementChild!,
    { pressable: true },
  );
  followsThePointer(
    (body) => <Card title="T" action="A" body={body} />,
    (container) => container.firstElementChild!.firstElementChild!,
  );
  followsThePointer(
    (actionBox) => <Card title="T" action="A" actionBox={actionBox} />,
    (container) => container.firstElementChild!.lastElementChild!,
  );
});

test("its description is the size's text size; its title stays a step above, a heading", () => {
  expect(fontSizes(compiledStyle("card"), ".description")).toEqual(["var(--current-font-size)"]);
  expect(fontSizes(compiledStyle("card"), ".title")).toEqual(["var(--scale-16)"]);
});

test("on a filled card its body and action box take the text on its fill, so what is inside shows on it", () => {
  const { container } = render(
    <Card variant="filled" color="red" title="Filled" action={<span>Action</span>}>
      Content
    </Card>,
  );
  for (const part of container.firstElementChild!.children) expect(part.getAttribute("data-color")).toBe("inherit");
  cleanup();
  const outlined = render(<Card color="red" title="Outlined" action={<span>Action</span>} />).container;
  for (const part of outlined.firstElementChild!.children) expect(part.getAttribute("data-color")).toBe("red");
});
