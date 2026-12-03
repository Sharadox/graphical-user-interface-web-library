import { renderToString } from "react-dom/server";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { PhoneField } from "@sharadox/sharadox-design-web-library/phone-field";
import { buildsOnBox } from "@sharadox/sharadox-design-web-library/test-fixture/builds-on-box";
import { checksRules } from "@sharadox/sharadox-design-web-library/test-fixture/checks-rules";
import { speaksValidityMessages } from "@sharadox/sharadox-design-web-library/test-fixture/speaks-validity-messages";

afterEach(() => {
  cleanup();
  document.documentElement.lang = "";
  vi.restoreAllMocks();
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
  expect(field.getAttribute("data-size")).toBe("32");
  // Its country button keeps no room for an edge it doesn't draw, so the field is exactly its size (a 16 one too).
  expect(field.querySelector("button")!.getAttribute("data-outline")).toBe("none");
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
  // Floating over the page: opaque transparency (its see-through alphas mirrored), on by default.
  expect(panel.getAttribute("data-opaque-transparency")).toBe("");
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

/** The browser's languages, for one test. */
const browserLanguages = (languages: string[]) => vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);

test("the country at first: the browser's region, else the region of the locale given or the page's, else the fallback", () => {
  const languages = browserLanguages(["fr", "en-GB", "pt-PT"]);
  render(<PhoneField label="Phone" locale="pt-PT" fallbackCountry="ES" />);
  // The first of the browser's languages that names a region (named in the locale's language).
  expect(countryButton().getAttribute("aria-label")).toBe("Country: Reino Unido (+44)");
  cleanup();
  languages.mockReturnValue(["fr"]);
  render(<PhoneField label="Phone" locale="pt-PT" fallbackCountry="ES" />);
  expect(countryButton().getAttribute("aria-label")).toBe("Country: Portugal (+351)");
  cleanup();
  document.documentElement.lang = "de-AT";
  render(<PhoneField label="Phone" fallbackCountry="ES" />);
  expect(countryButton().getAttribute("aria-label")).toBe("Country: Österreich (+43)");
  cleanup();
  // A language alone says no country: the fallback a local company passes.
  document.documentElement.lang = "pt";
  render(<PhoneField label="Telefone" fallbackCountry="PT" />);
  expect(countryButton().getAttribute("aria-label")).toBe("Country: Portugal (+351)");
  cleanup();
  // No page language: the countries are named in the browser's first language.
  document.documentElement.lang = "";
  render(<PhoneField label="Phone" fallbackCountry="ES" />);
  expect(countryButton().getAttribute("aria-label")).toBe("Country: Espagne (+34)");
  cleanup();
  // The one given wins over every guess.
  languages.mockReturnValue(["en-GB"]);
  render(<PhoneField label="Phone" defaultCountry="FR" />);
  expect(countryButton().getAttribute("aria-label")).toBe("Country: France (+33)");
});

test("without a guess or a fallback, no country: the person picks one, or types a full international number", () => {
  browserLanguages(["fr"]);
  document.documentElement.lang = "pt";
  const change = vi.fn();
  render(<PhoneField label="Phone" name="phone" countryLabel="Country" onChange={change} />);
  const button = screen.getByRole("button", { name: "Country" });
  expect(button.textContent).not.toContain("+");
  expect(button.querySelector("svg")).not.toBeNull();
  const input = screen.getByRole("textbox", { name: "Phone" });
  // A national number with no country is no number yet.
  fireEvent.change(input, { target: { value: "912345678" } });
  expect(hidden("phone").value).toBe("");
  expect(change).toHaveBeenLastCalledWith("", { country: undefined, dialCode: "", nationalNumber: "912345678" });
  // Choosing a country makes it one.
  fireEvent.click(button);
  fireEvent.click(screen.getByRole("option", { name: /^Portugal/ }));
  expect(change).toHaveBeenLastCalledWith("+351912345678", {
    country: "PT",
    dialCode: "351",
    nationalNumber: "912345678",
  });
  expect(hidden("phone").value).toBe("+351912345678");
  cleanup();
  render(<PhoneField label="Phone" name="phone" />);
  fireEvent.change(screen.getByRole("textbox", { name: "Phone" }), { target: { value: "+44 7911 123456" } });
  expect(screen.getByRole("button", { name: /^Country: / }).getAttribute("aria-label")).toBe(
    "Country: Reino Unido (+44)",
  );
  expect(hidden("phone").value).toBe("+447911123456");
  cleanup();
  // A locale the browser can't read: English names, and no country.
  render(<PhoneField label="Phone" locale="not a locale!" />);
  expect(screen.getByRole("button", { name: "Country" })).toBeTruthy();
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
      size={48}
      countryButton={{ corner: "square" }}
      countryPanel={{ "data-kind": "panel" }}
      countryCombobox={{ empty: "Nada." }}
    />,
  );
  expect(countryButton().getAttribute("data-color")).toBe("green");
  expect(countryButton().getAttribute("data-size")).toBe("48");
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
    // Shown, the field has errors: the error color wins over any.
    { without: ["color"] },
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

test("on the server, no guess: the fallback, else no country (the browser's guess comes once it runs)", () => {
  expect(renderToString(<PhoneField label="Phone" />)).toContain('aria-label="Country"');
  expect(renderToString(<PhoneField label="Phone" fallbackCountry="PT" />)).toContain("Country: Portugal (+351)");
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

test("its rules check its E.164 value once something was typed and it was left, live from then on", () => {
  checksRules(
    (value, rules, color) => (
      <PhoneField label="Phone" defaultCountry="PT" value={value} rules={rules} onChange={() => {}} color={color} />
    ),
    { values: ["", "+351212345678", "+351912345678"], right: (value) => value === "" || value.startsWith("+3519") },
  );
  render(
    <PhoneField
      label="Phone"
      defaultCountry="PT"
      rules={[{ test: (value) => value.startsWith("+3519"), message: "A mobile number." }]}
    />,
  );
  const input = screen.getByRole("textbox", { name: "Phone" });
  fireEvent.change(input, { target: { value: "212" } });
  fireEvent.blur(input);
  expect(screen.getByText("A mobile number.").tagName).toBe("LI");
  expect(box(input).getAttribute("data-color")).toBe("error");
  expect(countryButton().getAttribute("data-color")).toBe("error");
});

test("the browser's checks of its control in its own words (`validityMessages`)", async () => {
  await speaksValidityMessages((validityMessages) => (
    <PhoneField label="Phone" required validityMessages={validityMessages} />
  ));
});
