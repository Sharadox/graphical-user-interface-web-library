import { render } from "@testing-library/react";
import { useContext } from "react";
import { expect, test } from "vitest";
import {
  DEFAULT_INTERFACE_WORDS,
  InterfaceWords,
  defineInterfaceWords,
} from "@sharadox/graphical-user-interface-web-library/interface-words";
import { DEFAULT_VALIDITY_MESSAGES } from "@sharadox/graphical-user-interface-web-library/validity-message";

test("the library's own words: English by default, a site's translation merged over them", () => {
  expect(DEFAULT_INTERFACE_WORDS.validity).toBe(DEFAULT_VALIDITY_MESSAGES);
  expect(defineInterfaceWords()).toEqual(DEFAULT_INTERFACE_WORDS);
  const portuguese = defineInterfaceWords({ validity: { valueMissing: "Preencha este campo." } });
  expect(portuguese.validity.valueMissing).toBe("Preencha este campo.");
  expect(portuguese.validity.typeMismatchEmail).toBe("Enter an email address.");
});

test("handed to everything inside through a provider; the English ones without one", () => {
  const seen: unknown[] = [];
  const Reader = () => {
    seen.push(useContext(InterfaceWords).validity.valueMissing);
    return null;
  };
  render(<Reader />);
  render(
    <InterfaceWords.Provider value={defineInterfaceWords({ validity: { valueMissing: "Preencha este campo." } })}>
      <Reader />
    </InterfaceWords.Provider>,
  );
  expect(seen).toEqual(["Fill in this field.", "Preencha este campo."]);
});
