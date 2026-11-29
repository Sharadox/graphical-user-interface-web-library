import { join } from "node:path";
import { compile } from "sass";

/**
 * A component's style sheet compiled to CSS, to check its rules.
 *
 * @example
 * expect(compiledStyle("avatar")).toMatch(/font-size: var\(--current-font-size\)/);
 */
export function compiledStyle(name: string): string {
  return compile(join(process.cwd(), `source/${name}/index.module.scss`), {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
}

/**
 * Every `font-size` a rule whose selector contains `selector` sets.
 *
 * @example
 * fontSizes(compiledStyle("card"), ".description"); // ["var(--current-font-size)"]
 */
export function fontSizes(sheet: string, selector: string): string[] {
  return [...sheet.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter(([, selectors]) => selectors!.includes(selector))
    .flatMap(([, , body]) => [...body!.matchAll(/font-size:\s*([^;]+);/g)].map(([, size]) => size!.trim()));
}
