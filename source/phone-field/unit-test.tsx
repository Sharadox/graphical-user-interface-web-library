import { renderToString } from "react-dom/server";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { PhoneField } from "@sharadox/graphical-user-interface-web-library/phone-field";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

afterEach(() => {
  cleanup();
  document.documentElement.lang = "";
});
const box = (control: Element) => control.closest("[data-field]")!;
const hidden = (name: string) => document.querySelector<HTMLInputElement>(`input[type="hidden"][name="${name}"]`)!;
// Closed: gone, or leaving the way it came (it goes when its animation ends).
const gone = (element: Element | null) => element === null || element.hasAttribute("data-leaving");
const countryButton = () => screen.getByRole("button", { name: /^Country: / });

test("a phone input (tel), its country's flag and calling code in a button in its prefix, its E.164 value hidden for forms", () => {
  render(<PhoneField label="Phone" name="phone" defaultCountry="PT" placeholder="912 345 678" />);
  const input = screen.getByRole("textbox", { name: "Phone" }) as HTMLInputElement;
  expect(input.type).toBe("tel");
  expect(input.autocomplete).toBe("tel");
  expect(input.inputMode).toBe("tel");
  expect(input.placeholder).toBe("912 345 678");
  // The typed number has no name: the hidden one, the whole number, goes with the form.
  expect(input.name).toBe("");
  expect(hidden("phone").value).toBe("");
  const field = box(input);
  expect(field.getAttribute("data-variant")).toBe("outlined");
  expect(field.getAttribute("data-color")).toBe("index");
  expect(field.getAttribute("data-size")).toBe("medium");
  const button = countryButton();
  expect(button.getAttribute("aria-label")).toBe("Country: Portugal (+351)");
  expect(button.getAttribute("aria-haspopup")).toBe("dialog");
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(button.closest('[data-section="prefix"]')!.parentElement).toBe(field);
  expect(button.textContent).toContain("+351");
  expect(button.querySelector("svg")).not.toBeNull();
  expect(button.getAttribute("data-variant")).toBe("transparent");
  expect(button.getAttribute("data-background")).toBe("none");
  expect(button.getAttribute("data-color")).toBe("index");
  expect(button.getAttribute("data-state")).toBe("index");
});

test("typing gives the number in E.164 and its parts", () => {
  const change = vi.fn();
  render(<PhoneField label="Phone" name="phone" defaultCountry="GB" onChange={change} />);
  const input = screen.getByRole("textbox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "07911 123456" } });
  expect(input.value).toBe("07911 123456");
  expect(hidden("phone").value).toBe("+447911123456");
  expect(change).toHaveBeenLastCalledWith("+447911123456", {
    country: "GB",
    dialCode: "44",
    nationalNumber: "07911 123456",
  });
});

test("a full international number pasted or filled in picks its country", () => {
  const change = vi.fn();
  render(<PhoneField label="Phone" name="phone" defaultCountry="PT" onChange={change} />);
  const input = screen.getByRole("textbox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "+44 7911 123456" } });
  expect(input.value).toBe("7911123456");
  expect(countryButton().getAttribute("aria-label")).toBe("Country: United Kingdom (+44)");
  expect(hidden("phone").value).toBe("+447911123456");
  expect(change).toHaveBeenLastCalledWith("+447911123456", {
    country: "GB",
    dialCode: "44",
    nationalNumber: "7911123456",
  });
});

test("its button opens a panel to find a country by its name in the page's language; choosing one closes it", () => {
  const change = vi.fn();
  render(
    <PhoneField label="Telefone" locale="pt-PT" defaultValue="+351912345678" onChange={change} countryLabel="País" />,
  );
  const input = screen.getByRole("textbox", { name: "Telefone" }) as HTMLInputElement;
  expect(input.value).toBe("912345678");
  const button = screen.getByRole("button", { name: "País: Portugal (+351)" });
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  const panel = screen.getByRole("dialog", { name: "País" });
  expect(button.getAttribute("aria-controls")).toBe(panel.id);
  expect(panel.getAttribute("data-variant")).toBe("outlined");
  expect(panel.getAttribute("data-state")).toBe("active");
  expect(panel.getAttribute("data-background-color")).toBe("background");
  const search = within(panel).getByRole("combobox", { name: "País" }) as HTMLInputElement;
  expect(document.activeElement).toBe(search);
  fireEvent.change(search, { target: { value: "espa" } });
  const option = screen.getByRole("option", { name: /Espanha/ });
  // Its flag, its name and its code.
  expect(option.querySelector("svg")).not.toBeNull();
  expect(option.textContent).toContain("+34");
  fireEvent.click(option);
  expect(screen.getByRole("button", { name: "País: Espanha (+34)" })).toBeDefined();
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(document.activeElement).toBe(input);
  expect(change).toHaveBeenLastCalledWith("+34912345678", {
    country: "ES",
    dialCode: "34",
    nationalNumber: "912345678",
  });
  // Its code finds it too.
  fireEvent.click(screen.getByRole("button", { name: /^País/ }));
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "+351" } });
  expect(screen.getAllByRole("option").map((each) => each.textContent)).toEqual(["Portugal+351"]);
});

test("Escape closes the panel and gives the focus back to its button; a press outside or the focus leaving closes it", () => {
  render(<PhoneField label="Phone" defaultCountry="PT" />);
  const button = countryButton();
  fireEvent.click(button);
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  expect(document.activeElement).toBe(button);
  fireEvent.click(button);
  // A press inside keeps it.
  fireEvent.pointerDown(screen.getByRole("combobox"));
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
  fireEvent.pointerDown(document.body);
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  fireEvent.click(button);
  const search = screen.getByRole("combobox");
  // Moving inside keeps it; leaving closes it.
  fireEvent.blur(search, { relatedTarget: screen.getByRole("dialog") });
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
  fireEvent.blur(search, { relatedTarget: document.body });
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
  // Its button opens and closes it.
  fireEvent.click(button);
  fireEvent.click(button);
  expect(gone(screen.queryByRole("dialog"))).toBe(true);
});

test("the country at first: the one given, else the region of the locale given, else of the page's, else the United States", () => {
  render(<PhoneField label="Phone" locale="en-GB" />);
  expect(countryButton().getAttribute("aria-label")).toBe("Country: United Kingdom (+44)");
  cleanup();
  document.documentElement.lang = "fr";
  render(<PhoneField label="Phone" />);
  expect(countryButton().getAttribute("aria-label")).toBe("Country: France (+33)");
  cleanup();
  document.documentElement.lang = "";
  render(<PhoneField label="Phone" locale="und" />);
  expect(countryButton().getAttribute("aria-label")).toBe("Country: United States (+1)");
  cleanup();
  // A locale the browser can't read: English names, the United States.
  render(<PhoneField label="Phone" locale="not a locale!" />);
  expect(countryButton().getAttribute("aria-label")).toBe("Country: United States (+1)");
});

test("only the countries given, in the order of their names", () => {
  render(<PhoneField label="Phone" defaultCountry="PT" countries={["PT", "ES", "FR"]} />);
  fireEvent.click(countryButton());
  expect(screen.getAllByRole("option").map((each) => each.textContent)).toEqual([
    "France+33",
    "Portugal+351",
    "Spain+34",
  ]);
});

test("controlled: it shows the number it is given, and reads it again when it changes", () => {
  const change = vi.fn();
  const { rerender } = render(<PhoneField label="Phone" value="+351912345678" onChange={change} />);
  const input = screen.getByRole("textbox") as HTMLInputElement;
  expect(input.value).toBe("912345678");
  fireEvent.change(input, { target: { value: "912 345 679" } });
  expect(change).toHaveBeenLastCalledWith("+351912345679", expect.objectContaining({ country: "PT" }));
  // The parent takes it: the typed spacing stays.
  rerender(<PhoneField label="Phone" value="+351912345679" onChange={change} />);
  expect(input.value).toBe("912 345 679");
  rerender(<PhoneField label="Phone" value="+447911123456" onChange={change} />);
  expect(input.value).toBe("7911123456");
  expect(countryButton().getAttribute("aria-label")).toBe("Country: United Kingdom (+44)");
  rerender(<PhoneField label="Phone" value="" onChange={change} />);
  expect(input.value).toBe("");
  expect(countryButton().getAttribute("aria-label")).toBe("Country: United Kingdom (+44)");
});

test("disabled, the button too; an error turns it to the error color", () => {
  render(<PhoneField label="Phone" disabled required error="Wrong." />);
  const input = screen.getByRole("textbox") as HTMLInputElement;
  expect(input.disabled).toBe(true);
  expect(input.required).toBe(true);
  expect(box(input).getAttribute("data-state")).toBe("disabled");
  expect(box(input).getAttribute("data-color")).toBe("error");
  expect((countryButton() as HTMLButtonElement).disabled).toBe(true);
  expect(countryButton().getAttribute("data-color")).toBe("error");
  fireEvent.click(countryButton());
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("its parts take the field's look, then their own; on a filled field, its button the text on its fill", () => {
  render(
    <PhoneField
      label="Phone"
      color="green"
      size="large"
      countryButton={{ corner: "square" }}
      countryPanel={{ "data-kind": "panel" }}
      countryCombobox={{ empty: "Nada." }}
    />,
  );
  expect(countryButton().getAttribute("data-color")).toBe("green");
  expect(countryButton().getAttribute("data-size")).toBe("large");
  expect(countryButton().getAttribute("data-style-corner")).toBe("square");
  fireEvent.click(countryButton());
  expect(screen.getByRole("dialog").getAttribute("data-kind")).toBe("panel");
  expect(screen.getByRole("dialog").getAttribute("data-color")).toBe("green");
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "zzz" } });
  expect(screen.getByText("Nada.")).toBeDefined();
  cleanup();
  render(<PhoneField label="Phone" variant="filled" color="green" />);
  expect(countryButton().getAttribute("data-color")).toBe("inherit");
});

test("it builds on Box: its field box, container, label, hint, error, country button and panel", () => {
  buildsOnBox(
    (base) => <PhoneField label="Phone" {...(base as object)} />,
    (container) => container.querySelector("[data-field]")!,
    // Its prefix is its country button; aria attributes go to the input.
    { without: ["aria-describedby", "prefix"] },
  );
  buildsOnBox(
    (base) => <PhoneField label="Phone" container={base} />,
    (container) => container.firstElementChild!,
  );
  buildsOnBox(
    (base) => <PhoneField label="Phone" labelBox={base} />,
    (container) => container.querySelector('[id$="-label"]')!,
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => <PhoneField label="Phone" hint="Help." hintBox={base} />,
    (container) => container.querySelector('[id$="-hint"]')!,
  );
  buildsOnBox(
    (base) => <PhoneField label="Phone" error="Wrong." errorBox={base} />,
    (container) => container.querySelector('[id$="-error"]')!,
  );
  buildsOnBox(
    (base) => <PhoneField label="Phone" countryButton={base as object} />,
    (container) => container.querySelector("button")!,
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => {
      const drawn = <PhoneField label="Phone" countryPanel={base} />;
      return drawn;
    },
    (container) => {
      fireEvent.click(container.querySelector("button")!);
      return container.querySelector('[role="dialog"]')!;
    },
    { floating: true },
  );
});

test("aria attributes go to the input", () => {
  render(<PhoneField label="Phone" hint="Help." aria-describedby="note" />);
  expect(screen.getByRole("textbox").getAttribute("aria-describedby")!.split(" ")).toEqual([
    "note",
    expect.stringMatching(/-hint$/),
  ]);
});

test("on the server, the countries are named in English; a locale with no country's region gives the United States", () => {
  expect(renderToString(<PhoneField label="Phone" />)).toContain("Country: United States (+1)");
  render(<PhoneField label="Phone" locale="eo" />);
  expect(countryButton().getAttribute("aria-label")).toMatch(/\(\+1\)$/);
});

test("other keys in the panel leave it open", () => {
  render(<PhoneField label="Phone" />);
  fireEvent.click(countryButton());
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "a" });
  expect(gone(screen.queryByRole("dialog"))).toBe(false);
});

test("filled, its country panel fills in its own color, ignoring a background color passed; outlined, it takes it", () => {
  render(
    <PhoneField
      label="Phone"
      defaultCountry="PT"
      countryPanel={{ variant: "filled", backgroundColor: "background" }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /^Country/ }));
  expect(screen.getByRole("dialog").hasAttribute("data-background-color")).toBe(false);
  cleanup();
  render(<PhoneField label="Phone" defaultCountry="PT" countryPanel={{ backgroundColor: "red" }} />);
  fireEvent.click(screen.getByRole("button", { name: /^Country/ }));
  expect(screen.getByRole("dialog").getAttribute("data-background-color")).toBe("red");
});
