import { join } from "node:path";
import { compile } from "sass";
import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { Form } from "@sharadox/graphical-user-interface-web-library/form";
import type { FormProperties } from "@sharadox/graphical-user-interface-web-library/form/type";
import { TextField } from "@sharadox/graphical-user-interface-web-library/text-field";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

afterEach(cleanup);

const longEnough = [{ test: (value: string) => value.length > 2, message: "At least 3 characters." }];

/** A field that holds its own value, with a rule. */
function Name({ label, start = "" }: { label: string; start?: string }) {
  const [value, setValue] = useState(start);
  return (
    <TextField
      label={label}
      name={label.toLowerCase()}
      value={value}
      rules={longEnough}
      onChange={(event) => setValue(event.target.value)}
    />
  );
}

const draw = (properties: Partial<FormProperties> = {}, first = "", last = "") => (
  <Form aria-label="Profile" {...properties}>
    <Name label="First" start={first} />
    <Name label="Last" start={last} />
    <Button type="submit">Save</Button>
    <Button>Cancel</Button>
  </Form>
);
const form = () => screen.getByRole("form", { name: "Profile" });
const save = () => screen.getByRole("button", { name: "Save" });
const errors = () => [...document.querySelectorAll('[id$="-error"] li')].map((item) => item.textContent);

/** A promise settled from outside. */
function deferred<Value>() {
  let resolve!: (value: Value) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<Value>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

test("a submit attempt reveals every broken rule, focuses the first broken field and sends nothing", () => {
  const send = vi.fn();
  render(draw({ onSubmit: send }, "Ana", ""));
  const submitted = fireEvent.submit(form());
  expect(submitted).toBe(false);
  expect(send).not.toHaveBeenCalled();
  expect(errors()).toEqual(["At least 3 characters."]);
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Last" }));
  cleanup();
  // Both broken: both show, the first in the page's order takes the focus.
  render(draw({ onSubmit: send }));
  fireEvent.submit(form());
  expect(errors()).toEqual(["At least 3 characters.", "At least 3 characters."]);
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "First" }));
});

test("without onSubmit, broken rules still block the browser's own sending; nothing broken lets it go", () => {
  render(draw({ action: "/en/profile" }));
  expect(form().getAttribute("action")).toBe("/en/profile");
  expect(fireEvent.submit(form())).toBe(false);
  cleanup();
  render(draw({ action: "/en/profile" }, "Ana", "Silva"));
  expect(fireEvent.submit(form())).toBe(true);
});

test("a control the browser finds invalid reveals every field's rules", () => {
  render(draw());
  fireEvent.invalid(screen.getByRole("textbox", { name: "Last" }));
  expect(errors()).toHaveLength(2);
});

test("nothing broken: onSubmit gets the form's data; while it runs the form is busy, then the result comes", async () => {
  const running = deferred<string>();
  const send = vi.fn<(data: FormData) => Promise<string>>(() => running.promise);
  const result = vi.fn();
  render(draw({ onSubmit: send, onResult: result }, "Ana", "Silva"));
  save().focus();
  await act(async () => {
    fireEvent.submit(form());
  });
  expect(send).toHaveBeenCalledOnce();
  expect(Object.fromEntries(send.mock.calls[0]![0])).toEqual({ first: "Ana", last: "Silva" });
  // Busy: the submit button loading, the other buttons and the fields disabled, the form marked busy.
  expect(save().getAttribute("data-state")).toBe("loading");
  expect(screen.getByRole("button", { name: "Cancel" }).getAttribute("data-state")).toBe("disabled");
  expect(form().getAttribute("aria-busy")).toBe("true");
  expect(form().querySelector("fieldset")!.disabled).toBe(true);
  // Disabled, the focused button lost the focus; once done, it gets it back.
  save().blur();
  await act(async () => running.resolve("saved"));
  expect(result).toHaveBeenCalledWith({ status: "success", value: "saved" });
  expect(save().getAttribute("data-state")).toBe("index");
  expect(form().hasAttribute("aria-busy")).toBe(false);
  expect(form().querySelector("fieldset")!.disabled).toBe(false);
  expect(document.activeElement).toBe(save());
});

test("an onSubmit that fails gives its error as the result; the focus, kept somewhere, stays there", async () => {
  const failing = deferred<void>();
  const result = vi.fn();
  render(draw({ onSubmit: () => failing.promise, onResult: result }, "Ana", "Silva"));
  const outside = document.createElement("button");
  document.body.append(outside);
  await act(async () => {
    fireEvent.submit(form());
  });
  outside.focus();
  await act(async () => failing.reject(new Error("Offline")));
  expect(result).toHaveBeenCalledWith({ status: "error", error: new Error("Offline") });
  expect(document.activeElement).toBe(outside);
  outside.remove();
  cleanup();
  // A plain onSubmit (nothing awaited) and no result hook: done at once.
  const plain = vi.fn();
  render(draw({ onSubmit: plain }, "Ana", "Silva"));
  await act(async () => {
    fireEvent.submit(form());
  });
  expect(plain).toHaveBeenCalledOnce();
  expect(save().getAttribute("data-state")).toBe("index");
});

test("a function action (a server action) runs through React's form action, busy meanwhile, then the result", async () => {
  const running = deferred<{ saved: boolean }>();
  const action = vi.fn<(data: FormData) => Promise<{ saved: boolean }>>(() => running.promise);
  const result = vi.fn();
  render(draw({ action, onResult: result }, "Ana", "Silva"));
  await act(async () => {
    fireEvent.submit(form());
  });
  expect(action).toHaveBeenCalledOnce();
  expect(Object.fromEntries(action.mock.calls[0]![0])).toEqual({ first: "Ana", last: "Silva" });
  expect(save().getAttribute("data-state")).toBe("loading");
  expect(form().querySelector("fieldset")!.disabled).toBe(true);
  expect(form().getAttribute("aria-busy")).toBe("true");
  await act(async () => running.resolve({ saved: true }));
  expect(result).toHaveBeenCalledWith({ status: "success", value: { saved: true } });
  expect(save().getAttribute("data-state")).toBe("index");
});

test("a failing action gives its error as the result; broken rules keep an action from running at all", async () => {
  const result = vi.fn();
  const action = vi.fn(() => Promise.reject(new Error("Refused")));
  render(draw({ action, onResult: result }, "Ana", "Silva"));
  await act(async () => {
    fireEvent.submit(form());
  });
  expect(result).toHaveBeenCalledWith({ status: "error", error: new Error("Refused") });
  cleanup();
  const never = vi.fn();
  render(draw({ action: never }));
  await act(async () => {
    fireEvent.submit(form());
  });
  expect(never).not.toHaveBeenCalled();
});

test("without a result hook, an action is handed to React as it is (a server action keeps working before hydration)", async () => {
  const action = vi.fn();
  render(draw({ action }, "Ana", "Silva"));
  await act(async () => {
    fireEvent.submit(form());
  });
  expect(action).toHaveBeenCalledOnce();
});

test("a form-level error shows in an error alert before the fields, in the form's look", () => {
  const { rerender } = render(draw());
  expect(screen.queryByRole("alert")).toBeNull();
  rerender(draw({ error: "Couldn't save. Try again.", corner: "square", errorBox: { title: "Not Saved" } }));
  const alert = screen.getByRole("alert");
  expect(alert.textContent).toContain("Couldn't save. Try again.");
  expect(alert.textContent).toContain("Not Saved");
  expect(alert.getAttribute("data-color")).toBe("error");
  expect(alert.getAttribute("data-style-corner")).toBe("square");
  expect(form().firstElementChild).toBe(alert);
  // Its own color wins.
  rerender(draw({ error: "Hm.", errorBox: { color: "warn" } }));
  expect(screen.getByRole("alert").getAttribute("data-color")).toBe("warn");
});

test("it builds on Box: every base property reaches the form and wins over its defaults (a column, 16 apart)", () => {
  buildsOnBox(
    (base) => <Form {...(base as unknown as FormProperties)}>Inside</Form>,
    (container) => container.querySelector("form")!,
    { as: "form" },
  );
  render(draw());
  expect(form().getAttribute("data-direction")).toBe("top-to-bottom");
  expect(form().getAttribute("data-gap")).toBe("16");
  expect(form().getAttribute("data-align")).toBe("stretch");
});

test("a caller's capturing submit handler that prevents the default stops the form's own", () => {
  const send = vi.fn();
  render(
    draw(
      { onSubmitCapture: (event: { preventDefault: () => void }) => event.preventDefault(), onSubmit: send },
      "Ana",
      "Silva",
    ),
  );
  fireEvent.submit(form());
  expect(send).not.toHaveBeenCalled();
});

test("its style: the fields' group draws nothing of its own, and a disabled one fades its fields", () => {
  const css = compile(join(process.cwd(), "source/form/index.module.scss"), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(css).toMatch(/\.fields\) \{[^}]*display: contents;/);
  expect(css).toMatch(/\.fields:disabled[^{]*\[data-field\][^{]*\{[^}]*opacity: var\(--disabled-opacity\);/);
});

test("the first broken field in the page's order takes the focus, whatever order the fields registered in", () => {
  render(draw({ onSubmit: vi.fn() }, "Ana", "Silva"));
  // Each breaks in turn (each registers again as it does): the last one first.
  fireEvent.change(screen.getByRole("textbox", { name: "Last" }), { target: { value: "S" } });
  fireEvent.change(screen.getByRole("textbox", { name: "First" }), { target: { value: "A" } });
  fireEvent.submit(form());
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "First" }));
});

test("the browser's own checks become the fields' rules: the form doesn't validate itself, and sends nothing broken", async () => {
  const send = vi.fn();
  render(
    <Form aria-label="Profile" onSubmit={send}>
      <TextField label="Email" name="email" type="email" required />
      <Button type="submit">Save</Button>
    </Form>,
  );
  expect(form().hasAttribute("novalidate")).toBe(true);
  fireEvent.submit(form());
  await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 0))));
  expect(send).not.toHaveBeenCalled();
  const email = screen.getByRole("textbox", { name: "Email" });
  // In the library's words, not the browser's.
  expect(errors()).toEqual(["Fill in this field."]);
  expect(document.activeElement).toBe(email);
});

test("a control the browser finds invalid outside any field: nothing is sent, and the browser says why", () => {
  const send = vi.fn();
  const report = vi.spyOn(HTMLInputElement.prototype, "reportValidity");
  render(
    <Form aria-label="Profile" onSubmit={send}>
      <input aria-label="Code" name="code" required />
      <Button type="submit">Save</Button>
    </Form>,
  );
  fireEvent.submit(form());
  expect(send).not.toHaveBeenCalled();
  expect(report).toHaveBeenCalledTimes(1);
  expect(report.mock.contexts[0]).toBe(screen.getByRole("textbox", { name: "Code" }));
  report.mockRestore();
});

test("on a surface (filled or outlined) it is padded 16 by default; transparent or with none, not; passed padding wins", () => {
  const padding = (properties: Partial<FormProperties>) => {
    const { container } = render(<Form {...properties}>Inside</Form>);
    const form = container.querySelector("form")!;
    const attributes = [...form.attributes].filter((attribute) => attribute.name.startsWith("data-padding"));
    cleanup();
    return Object.fromEntries(attributes.map((attribute) => [attribute.name, attribute.value]));
  };
  expect(padding({})).toEqual({});
  expect(padding({ variant: "transparent" })).toEqual({});
  expect(padding({ variant: "outlined" })).toEqual({ "data-padding": "16" });
  expect(padding({ variant: "filled" })).toEqual({ "data-padding": "16" });
  expect(padding({ variant: { base: "transparent", 960: "outlined" } })).toEqual({
    "data-padding": "0",
    "data-padding-960": "16",
  });
  expect(padding({ variant: "outlined", padding: 8 })).toEqual({ "data-padding": "8" });
});
