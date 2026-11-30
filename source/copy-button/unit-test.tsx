// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { CopyButton } from "@sharadox/graphical-user-interface-web-library/copy-button";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

afterEach(cleanup);

afterEach(() => vi.useRealTimers());

test("copies the value, says so for two seconds, and tells who asked", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  const copied = vi.fn();
  const { rerender } = render(<CopyButton value="ABCD" label="Copy" copiedLabel="Copied." onCopied={copied} />);
  vi.useFakeTimers();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy" })));
  expect(writeText).toHaveBeenCalledWith("ABCD");
  expect(copied).toHaveBeenCalledOnce();
  // Its words give way to a check in the same place (its size never changes); it keeps its name, and says it copied.
  const button = screen.getByRole("button", { name: "Copy" });
  const [words, check] = [...button.querySelector('[data-section="content"] > span')!.children];
  expect(check!.hasAttribute("data-shown")).toBe(true);
  expect(check!.querySelector("svg")).not.toBeNull();
  expect(words!.getAttribute("aria-hidden")).toBe("true");
  expect(screen.getByRole("status").textContent).toBe("Copied.");
  expect(button.getAttribute("data-variant")).toBe("outlined");
  act(() => void vi.advanceTimersByTime(2000));
  expect(words!.hasAttribute("data-shown")).toBe(true);
  expect(words!.textContent).toBe("Copy");
  expect(screen.getByRole("status").textContent).toBe("");
  expect(screen.getByRole("button").getAttribute("data-size")).toBe("medium");
  expect(screen.getByRole("button").getAttribute("data-color")).toBe("index");
  rerender(<CopyButton value="EFGH" label="Copy" copiedLabel="Copied." />);
  await act(async () => fireEvent.click(screen.getByRole("button")));
  expect(writeText).toHaveBeenLastCalledWith("EFGH");
});

test("square: only its icon (then the check), its words its name, at the size's square", async () => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} }, configurable: true });
  render(<CopyButton value="x" label="Copy" copiedLabel="Copied." square size="large" />);
  const button = screen.getByRole("button", { name: "Copy" });
  expect(button.hasAttribute("data-square")).toBe(true);
  expect(button.getAttribute("data-size")).toBe("large");
  const [icon, check] = [...button.querySelector('[data-section="content"] > span')!.children];
  expect(icon!.textContent).toBe("");
  expect(icon!.querySelector("svg")).not.toBeNull();
  await act(async () => fireEvent.click(button));
  expect(check!.hasAttribute("data-shown")).toBe(true);
  expect(screen.getByRole("status").textContent).toBe("Copied.");
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("takes every look, state and section of a button", () => {
  render(
    <CopyButton
      value="x"
      label="Copy"
      copiedLabel="Copied."
      variant="filled"
      state="hover"
      prefix="#"
      color="red"
      colorStyle="black"
      corner="circle"
      line="dashed"
      size="large"
      glass={false}
      glow
    />,
  );
  const button = screen.getByRole("button");
  expect(looks(button)).toEqual(
    expect.objectContaining({
      "data-color": "red",
      "data-style-color": "black",
      "data-style-corner": "circle",
      "data-style-line": "dashed",
      "data-size": "large",
      "data-glass": "false",
    }),
  );
  expect(button.getAttribute("data-variant")).toBe("filled");
  expect(button.getAttribute("data-state")).toBe("hover");
  expect(button.querySelector('[data-section="prefix"]')!.textContent).toBe("#");
});

test("it builds on Box through its button: every base property reaches it and wins over its defaults", () => {
  // Always a real button (for the keyboard), its icon its own (the copy icon, then a check).
  buildsOnBox(
    (base) => <CopyButton value="x" label="Copy" copiedLabel="Copied." {...base} />,
    (container) => container.querySelector("button")!,
    { without: ["as", "icon"] },
  );
});

test("a passed click runs too, before it copies", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  const click = vi.fn();
  render(<CopyButton value="x" label="Copy" copiedLabel="Copied." onClick={click} />);
  await act(async () => fireEvent.click(screen.getByRole("button")));
  expect(click).toHaveBeenCalledOnce();
  expect(writeText).toHaveBeenCalledWith("x");
});

test("a prevented click copies nothing", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  render(
    <CopyButton
      value="x"
      label="Copy"
      copiedLabel="Copied."
      onClick={(event: { preventDefault: () => void }) => event.preventDefault()}
    />,
  );
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy" })));
  expect(writeText).not.toHaveBeenCalled();
});

test("a property passed as undefined keeps its default", () => {
  render(<CopyButton value="x" label="Copy" copiedLabel="Copied." variant={undefined} />);
  expect(screen.getByRole("button", { name: "Copy" }).getAttribute("data-variant")).toBe("outlined");
});
