# @sharadox/graphical-user-interface-web-library

One generic, accessible, fully configurable component library: every interface piece in every variant, color, corner,
line, size and state, styled from a single source of truth that each brand configures.

Every piece is made here first, generically. A brand writes its own configuration (colors, gradients, defaults) once,
in its own library, and its sites use the pieces as they are. A new variant or option is added here, so every site
can use it. Every piece is shown in every combination on the design system's site, design.sharadox.com.

## Install

```sh
pnpm add @sharadox/graphical-user-interface-web-library
```

## Set up

```tsx
// <brand>-web-library: the brand's interface, once
import { defineInterface } from "@sharadox/graphical-user-interface-web-library/interface-configuration";

export const INTERFACE = defineInterface({
  colors: { gold: { rgb: { white: "180 140 60", black: "212 175 90" } }, brand: { of: "gold" } },
  defaultCornerStyle: "circle",
});
```

```tsx
// The site's root layout: the whole interface's style sheet, once
import { InterfaceStyle } from "@sharadox/graphical-user-interface-web-library/interface-style";

<html data-style-color="white">
  <head>
    <InterfaceStyle configuration={INTERFACE} />
  </head>
```

## One source of truth, cascading

Every value has exactly one source, and everything else points to it (`var(…)`). Changing a source anywhere changes
everything below it: on the page, in one part of it, or on one piece.

- **Colors** are RGB channels per color style: `--red-color-rgb: 220 38 38` in white, `255 69 58` in black. Every
  other value of a color is derived from them, in every scope:

  | Variable                                                                              | What                                                                                          |
  | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
  | `--red-color-rgb`                                                                     | the source                                                                                    |
  | `--red-on-color-rgb`, `--red-hover-color-rgb`, `--red-active-color-rgb`               | its parts' channels: text on its fill (foreground), hovered text and pressed text (red's own) |
  | `--red-background-color-rgb`, `--red-border-color-rgb`                                | what it fills and tints with, and its border (red's own)                                      |
  | `--red-color-rgb-alpha`                                                               | its alpha: `var(--color-rgb-alpha)` (100%)                                                    |
  | `--red-color`                                                                         | `rgb(var(--red-color-rgb) / var(--red-color-rgb-alpha))`                                      |
  | `--red-on-color`, `--red-hover-color`, `--red-active-color`, `--red-background-color` | each part's color                                                                             |
  | `--red-transparent-color-rgb-alpha`, `--red-transparent-color`                        | its background at `--transparent-color-rgb-alpha` (15%)                                       |
  | `--red-transparent-hover-color`, `--red-transparent-active-color`                     | at `--transparent-hover-…` and `--transparent-active-color-rgb-alpha`                         |
  | `--red-border-color`                                                                  | its border at the transparent alpha                                                           |
  | `--red-color-paint`                                                                   | its fill: its gradient, or the flat color                                                     |
  | `--red-color-gradient`, `--red-transparent-color-gradient`…                           | a gradient color's gradients, at each alpha (unset when flat)                                 |

- **Colors that are other colors:** foreground (black in white, white in black), background, brand (foreground),
  information (blue), success (green), warn (yellow), error (red). They take everything from that color. Text on
  foreground and brand is the background color; on black it is white, on white black. Middleground is a color like
  any other.
- **Index**, every component's color by default: middleground text that turns foreground when hovered and pressed,
  on foreground's fill and border (`{ of: "middleground", on: "background", hover: "foreground", background:
"foreground", border: "foreground" }`). Titles take their color's active color, so foreground on index, or the fill's text color on a filled box.
- **Gradient colors** list the colors they pass through: `rainbow` is red, yellow, green, cyan, blue and magenta, in
  the direction of `--gradient-angle` (90deg). Its fill, text (outlined, transparent, inline), hover backgrounds and
  outlined border (on whole lines) are the gradient at each alpha; dotted and dashed lines show the gradient too, in the browser's own dots
  and dashes (`background-clip: border-area`; Chrome, Safari), and fall back to foreground elsewhere (Firefox). Icons
  take the gradient wherever the text does (every `svg[fill="currentColor"]` in a box, through an SVG paint server
  `InterfaceStyle` draws once the page runs); where one flat color is needed (focus rings, icons before the page runs)
  it is foreground, and text and icons on its fill are foreground.
- **A new color** needs only its channels: `defineInterface({ colors: { gold: { rgb: { white, black } } } })`,
  optionally a `gradient` (color names) and its parts: `on`, `hover`, `active` (its hover color by default),
  `background`, `border` and `highlight` (a mark's tint; both its background color by default), each another color's
  name. Index's highlight is the brand: a mark in index text sits on the brand's 15% tint.
- **The focus ring** shows only for the keyboard (`:focus-visible`; a field's only when its control was reached by
  the keyboard, `…/focus-source`): outside the piece, 4px away (`--focus-offset`), twice a line thick
  (`--focus-thickness`), in the `focus` color (magenta by default, `colors: { focus: { of: "blue" } }` to change it),
  following the piece's corners. Scrolling lists leave room for it inside them.
- **Positions:** every place something can sit on a box, from 0 to 1 of its width and height. Physical (`center`,
  `top`, `bottom`, `left`, `right`, `top-left`, `top-right`, `bottom-left`, `bottom-right`) and logical, following
  the reading direction (`start`, `end`, `start-start`, `start-end`, `end-start`, `end-end`, `top-start`,
  `top-end`, `bottom-start`, `bottom-end`); a brand adds its own (`positions: { "a-quarter": { inline: 0.25, y: 0 }
}`).
- **Styles** switch only sources. `data-style-color` (`white`, `black`, `inherit` for the device's preference),
  `data-style-corner` (`square` 0, `rounded` 4px (the default), `circle` 24px: every size's ends are round) and `data-style-line` (`line`, `dotted`,
  `dashed`) work on `<html>` (through `@sharadox/style-web-library`, which remembers the choice) and on any element,
  for it and everything inside.
- **A piece's color** (`data-color="red"`) points its `--current-*` values at red; they are derived on the piece, so
  changing an alpha on one piece changes only that piece.
- **Shared values** sit once on the root: the scale (`--scale-0` … `--scale-128`: 0 4 8 10 12 14 16 24 32 64 128), the
  breakpoints (640, 960, 1280), sizes (each named by its height in pixels: `--size-<height>-<value>`, such as
  `--size-16-minimum-size` 16 and `--size-16-font-size` 10; `16`, `24`, `32` the default and `48`, with 10, 12, 14 and
  16 pixel text and icons; `data-size="24"` points a box's `--current-*` values at them), corners, lines, timings (`--quick-duration` 0.1s, `--duration` 0.25s), the
  glass blur, font weights, the wrapper (1280 wide with its 16 a side and 32 above and below inside, `--wrapper-block-padding`), the focus ring (`--focus-thickness` twice
  the line, `--focus-offset` 4px outside), the glow (`--glow-range` 128, `--glow-overflow` 8, `--glow-size` 60% of the
  box's width plus 60% of its height, at least 64, `--glow-opacity` 50%, `--glow-breathe-duration` 4s,
  `--glow-float-duration` 7s, `--glow-press-scale` 1.35).
- **Lines are straight.** A line that parts or marks (a separator, a quote's line, the tab list's line, the steps'
  connectors, the code header's line, table rows, chart grid and axis lines, the bar's and its phone menu's line, the
  scrollbar's line) is never curved, whatever corner it is given; only a piece's outline follows the corner style.
- **Per breakpoint:** every attribute has a version per breakpoint, mobile first (`data-color-960="blue"`), set by any
  property given as `{ base: "red", 960: "blue" }`.

## API

| Import                      | Export                                                                                                                                                                                                                                   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `…/interface-configuration` | `defineInterface(overrides?)`, `DEFAULT_INTERFACE`, `isReference`, `INHERIT_COLOR_STYLE`                                                                                                                                                 | A brand's interface: the defaults with its changes, checked                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `…/style-sheet`             | `interfaceStyleSheet(configuration)`                                                                                                                                                                                                     | The whole interface as CSS                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `…/interface-style`         | `InterfaceStyle({ configuration })`                                                                                                                                                                                                      | That CSS in a `<style>` element, for the root layout, with `InterfaceGradients`                                                                                                                                                                                                                                                                                                                                                                                                           |
| `…/interface-gradients`     | `InterfaceGradients({ configuration })`                                                                                                                                                                                                  | Once the page runs, the paint servers (hidden SVG gradients, at the end of the body) a gradient color's icons are filled with, as its text is painted with its gradient                                                                                                                                                                                                                                                                                                                   |
| `…/interface-gradient`      | `interfaceGradientId(name)`, `gradientLine(angle)`, `interfaceGradients(configuration)`                                                                                                                                                  | Each gradient color's paint server: its id, the line a CSS angle draws across a box, its colors                                                                                                                                                                                                                                                                                                                                                                                           |
| `…/responsive`              | `responsiveAttributes(name, value, fallback?)`, `responsiveMap(value, each)`, `responsiveProperties(name, value, fallback, convert?)`, `responsiveStyle(values)`, `cssLength(length)`                                                    | `data-*` attributes for a value or a value per breakpoint; a value (or each per breakpoint) turned into another; a free value (a track list, a length) as custom properties per breakpoint                                                                                                                                                                                                                                                                                                |
| `…/responsive-property`     | `RESPONSIVE_PROPERTIES`                                                                                                                                                                                                                  | Every custom property a piece sets per breakpoint, which the style sheet switches from each width                                                                                                                                                                                                                                                                                                                                                                                         |
| `…/box-axis`                | `boxAxes(scale)`, `VARIANT_AXIS`, `OUTLINE_AXIS`, `DIRECTION_AXIS`, `JUSTIFY_AXIS`, `ALIGN_AXIS`, `TEXT_ALIGN_AXIS`, `BOX_INITIAL_VALUES`                                                                                                | The ways a box varies, and each value's look                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `…/box`                     | `Box(properties)`, `lookAttributes(look)`, `partProperties(piece, part)`, `ownProperties(caller, own)`, `defined(properties)`                                                                                                            | The base of every piece, and the look a piece's parts take from it                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `…/glow-layer`              | `GlowLayer({ attributes, boundary? })`                                                                                                                                                                                                   | The glow modification's layer, outside its box or inside it                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `…/spinner`                 | `Spinner({ color?, size?, className? })`                                                                                                                                                                                                 | The icon library's `spinner` drawn inline, its eight bars lit one after another clockwise, leaving a trail                                                                                                                                                                                                                                                                                                                                                                                |
| `…/button`                  | `Button(properties)`                                                                                                                                                                                                                     | A button, or with `href` a link that looks the same (a client component)                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `…/button-axis`             | `BUTTON_AXES`                                                                                                                                                                                                                            | Every value a button is shown in (readable on the server)                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `…/size`                    | `SIZES`, `sizeDown(size)`                                                                                                                                                                                                                | The interactive sizes by height (`[16, 24, 32, 48]`), and one size down (48 → 32 → 24 → 16, 16 at the least)                                                                                                                                                                                                                                                                                                                                                                              |
| `…/choice`                  | `Choice({ label, options (value, label, icon?), value, onChange, …look })`                                                                                                                                                               | A segmented choice: a radio group, one tab stop, arrow keys                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `…/button-group`            | `ButtonGroup({ label, toolbar?, orientation?, …look })`                                                                                                                                                                                  | Buttons joined into one: a segmented group, or a toolbar (one tab stop, arrow keys); its look goes to its buttons                                                                                                                                                                                                                                                                                                                                                                         |
| `…/interface-styles`        | `interfaceStyles(configuration)`                                                                                                                                                                                                         | The color, corner and line styles as remembered `style-web-library` groups                                                                                                                                                                                                                                                                                                                                                                                                                |
| `…/style-switch`            | `StyleSwitch({ configuration, group, label, labels? })`                                                                                                                                                                                  | A `Choice` that switches a style group for the whole page                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `…/field`                   | `Field({ label, hideLabel?, hint?, error?, rules?, validityMessages?, value?, id?, children: (control) => … })`, `fieldErrors`, `useFieldCheck`                                                                                          | A control's label, hint and live error list, linked for assistive technology                                                                                                                                                                                                                                                                                                                                                                                                              |
| `…/text-field`              | `TextField({ label, hint?, error?, prefix?, suffix?, multiline?, …input })`                                                                                                                                                              | A text field (or with `multiline` a text area) in an outlined field box                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `…/toggle-mark`             | `ToggleMark({ type, label, checked, onChange })`                                                                                                                                                                                         | A drawn mark that follows the pointer (and its words), a native checkbox or radio inside (used by the two below)                                                                                                                                                                                                                                                                                                                                                                          |
| `…/checkbox`                | `Checkbox({ label, value?, checked?, defaultChecked?, onChange?, …look })`                                                                                                                                                               | Any variant, kept when checked (only the check shows); a radio inside a `RadioGroup`                                                                                                                                                                                                                                                                                                                                                                                                      |
| `…/radio-group`             | `RadioGroup({ label, children, name?, value? (string \| null), defaultValue?, onChange?(value \| null), error?, …base })`                                                                                                                | Its `Checkbox`es become radios sharing a name: one choice or none (pressing the chosen one unchecks it)                                                                                                                                                                                                                                                                                                                                                                                   |
| `…/switch`                  | `Switch({ label, checked?, defaultChecked?, onChange?, …look })`                                                                                                                                                                         | On/off; flips at once, busy while an async change runs, back if refused                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `…/wrapper`                 | `Wrapper(box)`                                                                                                                                                                                                                           | The page's width: up to 1280 with its 16 a side inside, centered                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `…/grid`                    | `Grid({ columns?, rows?, columnMinimum?, rowMinimum?, areas?, autoFlow?, autoColumns?, autoRows?, rowGap?, columnGap?, justifyItems?, alignItems?, placeItems?, justifyContent?, alignContent?, placeContent?, …box })`                  | A grid for any layout, every value per breakpoint too, items stretched by default                                                                                                                                                                                                                                                                                                                                                                                                         |
| `…/grid-item`               | `GridItem({ area?, columnSpan?, columnStart?, columnEnd?, rowSpan?, rowStart?, rowEnd?, justifySelf?, alignSelf?, placeSelf?, …box })`                                                                                                   | One item of a grid, placed and aligned on its own                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `…/scroll-area`             | `ScrollArea({ label, orientation?, fade?, snap?, snapAlign?, content?, …box })`                                                                                                                                                          | A box that scrolls on its own: faded edges where there is more, a tab stop once it scrolls, snapping                                                                                                                                                                                                                                                                                                                                                                                      |
| `…/card`                    | `Card({ title?, headingLevel?, description?, action?, children })`                                                                                                                                                                       | One thing: content on one side, its actions centered on the other                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `…/separator`               | `Separator({ orientation?, color?, line? })`                                                                                                                                                                                             | A horizontal (or vertical) line in the line style; a gradient color's is its gradient on whole lines                                                                                                                                                                                                                                                                                                                                                                                      |
| `…/badge`                   | `Badge(box)`                                                                                                                                                                                                                             | A short label in running text                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `…/indicator`               | `Indicator({ count?, maximum?, showZero?, label?, horizontal?, vertical?, …base })`, `indicatorText`                                                                                                                                     | A mark over any corner or edge of a piece: a dot, a count (99+) or short content; any box's `indicator`                                                                                                                                                                                                                                                                                                                                                                                   |
| `…/avatar`                  | `Avatar({ name?, picture?, text?, swatch?, gradient?, icon?, label?, …base })`, `initial(name)`                                                                                                                                          | A small square showing one thing: a picture, a CSS gradient, any text (else the name's first character), an icon, children, or its color alone (`swatch`, rainbow too); with nothing, the user icon                                                                                                                                                                                                                                                                                       |
| `…/image`                   | `Image({ src, alt` or `decorative, ratio?, width?, height?, fit?, position?, sizes?, fallback?, picture?, image?, skeleton?, …box })`                                                                                                    | A next/image picture in a frame: the corner style, a ratio, a skeleton until it loads, a fallback when it fails                                                                                                                                                                                                                                                                                                                                                                           |
| `…/listbox`                 | `Listbox({ id, labelledBy, options, chosen, active, onActive, onChoose, empty? })`                                                                                                                                                       | The list a select or combobox opens: a glass panel, the chosen one checked                                                                                                                                                                                                                                                                                                                                                                                                                |
| `…/select`                  | `Select({ label, options, value?, defaultValue?, onChange?, name?, placeholder? })`                                                                                                                                                      | A select drawn by the interface, with a native select's keyboard                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `…/combobox`                | `Combobox({ label, options, … , empty? })`, `matches(label, typed)`                                                                                                                                                                      | A text field that filters its options as you type                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `…/number-field`            | `NumberField({ label, value?, min?, max?, step?, decreaseLabel, increaseLabel })`                                                                                                                                                        | A number between a minus and a plus section                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `…/search-field`            | `SearchField({ label, value?, defaultValue?, onChange?, onDebouncedChange?, debounceDelay?, onSearch?, suggestions? })`                                                                                                                  | A search input in a search landmark: a clear button, Escape clears, Enter searches, optional suggestions                                                                                                                                                                                                                                                                                                                                                                                  |
| `…/phone-field`             | `PhoneField({ label, value? (E.164), defaultValue?, onChange?(value, parts), fallbackCountry?, countries?, locale?, name? })`                                                                                                            | A national number and a country button (flag and code) opening a searchable country list; E.164 value                                                                                                                                                                                                                                                                                                                                                                                     |
| `…/phone-number`            | `DIAL_CODES`, `internationalPhoneNumber(country, national)`, `readPhoneNumber(text, preferred?)`                                                                                                                                         | Every country's calling code (a compact table), E.164 numbers, and reading international ones                                                                                                                                                                                                                                                                                                                                                                                             |
| `…/tag-input`               | `TagInput({ label, value?, defaultValue?, onChange?, name?, maxTags?, allowDuplicates?, validate?, onReject?, suggestions? })`                                                                                                           | Tags as badges one size down before an input: Enter or a comma adds, Backspace removes, paste splits, the arrows move                                                                                                                                                                                                                                                                                                                                                                     |
| `…/dialog`                  | `Dialog({ open, onClose, title, closeLabel, children, …look })`                                                                                                                                                                          | A modal in the middle of the screen that leaves the way it came                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `…/modal`                   | `Modal({ …Dialog's, classes, attributes? })`                                                                                                                                                                                             | What Dialog and Drawer are: the browser's modal dialog, its panel, header, close button and leaving                                                                                                                                                                                                                                                                                                                                                                                       |
| `…/drawer`                  | `Drawer({ open, onClose, title, closeLabel, edge?, extent?, children, …look })`                                                                                                                                                          | A modal side sheet sliding in from any edge (start, end, left, right, top, bottom), its content starting at the top (`justify`)                                                                                                                                                                                                                                                                                                                                                           |
| `…/popover`                 | `Popover({ trigger, children, open?, defaultOpen?, onOpenChange?, modal?, horizontal?, vertical?, …look })`                                                                                                                              | A panel anchored to any trigger, in the top layer: focus in and back, Escape, a press outside                                                                                                                                                                                                                                                                                                                                                                                             |
| `…/form`                    | `Form({ onSubmit?, action?, onResult?, error?, errorBox?, children, …look })`                                                                                                                                                            | Checks every field's rules before sending, busy while it sends, a form-level error alert                                                                                                                                                                                                                                                                                                                                                                                                  |
| `…/form-context`            | `FormContext` (`{ pending, register(field) }`)                                                                                                                                                                                           | Where fields register with their form, and whether it is sending (read by `Field` and `Button`)                                                                                                                                                                                                                                                                                                                                                                                           |
| `…/validity-message`        | `validityMessage(control, messages?)`, `DEFAULT_VALIDITY_MESSAGES`, `fillMessage(text, details)`                                                                                                                                         | What the browser's checks find wrong with a control, in the library's words (translatable)                                                                                                                                                                                                                                                                                                                                                                                                |
| `…/interface-words`         | `InterfaceWords` (context), `defineInterfaceWords(overrides)`, `DEFAULT_INTERFACE_WORDS`                                                                                                                                                 | The library's own words for a site (validity messages), English by default                                                                                                                                                                                                                                                                                                                                                                                                                |
| `…/focusable`               | `focusableElements(container)`                                                                                                                                                                                                           | What the Tab key reaches inside a container, in the page's order                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `…/tip`                     | `Tip({ text, label, horizontal?, vertical?, icon?, …look })`                                                                                                                                                                             | A question mark showing a tip on hover, focus or tap, anywhere around it; the bubble is its button's variant, at rest                                                                                                                                                                                                                                                                                                                                                                     |
| `…/notification`            | `NotificationProvider({ label, dismissLabel, duration?, horizontal?, vertical?, …look })`, `useNotification()`                                                                                                                           | Notifications anywhere along each axis (the end of the top by default), in their tone's color                                                                                                                                                                                                                                                                                                                                                                                             |
| `…/skeleton`                | `Skeleton({ label, shape?, lines?, rows?, height?, color?, colorStyle?, corner? })`                                                                                                                                                      | Shimmering shapes like what is loading (a `block` fills it: a picture)                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `…/skeleton-value`          | `SkeletonValue({ label?, width?, circle?, color?, colorStyle?, corner? })`                                                                                                                                                               | A shimmering shape for one value                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `…/copy-button`             | `CopyButton({ value, label, copiedLabel, onCopied?, …look })`                                                                                                                                                                            | Copies a value and says so for two seconds; `square` shows only its icon (its label its name)                                                                                                                                                                                                                                                                                                                                                                                             |
| `…/code-boxes`              | `CodeBoxes({ label, digitLabel, ofLabel, name?, length?, onComplete?, …look })`                                                                                                                                                          | One field box per digit of a one-time code; typing on a filled box replaces it, Delete removes the next character like a text editor                                                                                                                                                                                                                                                                                                                                                      |
| `…/navigation`              | `Navigation({ brand, label, links, actions?, menuLabel, closeLabel, collapse? })`                                                                                                                                                        | The sticky bar, edge to edge with its content in a wrapper, and a phone menu in its own box below `collapse` (960)                                                                                                                                                                                                                                                                                                                                                                        |
| `…/bar-surface`             | `BAR_SURFACE`, the `glass` style mixin (`@use "bar-surface"`)                                                                                                                                                                            | The surface of what floats over the scrolling page (the bar and its menu, a sticky side menu): one source                                                                                                                                                                                                                                                                                                                                                                                 |
| `…/skip-link`               | `SkipLink({ label, href?, vertical?, horizontal? })`                                                                                                                                                                                     | The first link, to the main content, shown only to the keyboard                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `…/tabs`                    | `Tabs({ label, tabs (value, label, content, icon?), value?, defaultValue?, onChange?, …look })`                                                                                                                                          | Tab buttons over the chosen tab's panel, with the arrow keys                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `…/accordion`               | `Accordion({ items, multiple?, open?, defaultOpen?, onChange? })`                                                                                                                                                                        | Titles that open and close their content smoothly                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `…/date-picker`             | `DatePicker({ label, date?, time?, timeZone?, seconds?, value? (parts), onChange?, hourCycle?, minuteStep?, min?, max?, disabledDays?, standalone?, selection? ("single" \| "range"), startLabel?, endLabel?, spanDisabled?, …labels })` | A field opening a panel in its look: a calendar (months and years to jump), time columns (24h/12h switch), a zone list; `standalone` shows the panel's content by itself in the page (no field, never closing); `selection="range"` picks a start then an end (`{ start, end }`, ends filled, days between tinted, a hover preview, each end its own time, never before the start on one day; hidden `<name>` as an ISO interval, `<name>-start`, `<name>-end` and their `-date`/`-time`) |
| `…/focus-source`            | `focusedByPointer()`                                                                                                                                                                                                                     | Whether the last focus came from a pointer (fields hide their keyboard ring then)                                                                                                                                                                                                                                                                                                                                                                                                         |
| `…/button-default`          | `ButtonDefault` (a context of Button properties)                                                                                                                                                                                         | Defaults for the buttons inside (Navigation makes its actions transparent); what a button is given wins                                                                                                                                                                                                                                                                                                                                                                                   |
| `…/floating-variant`        | `floatingVariant(look)`, `floatingBackgroundColor(look)`                                                                                                                                                                                 | A floating panel's variant (an inline piece's is outlined) and its background color (the background's, unless filled)                                                                                                                                                                                                                                                                                                                                                                     |
| `…/top-layer`               | `useTopLayer(panel, shown, { placement?, matchWidth? })`; Sass `@include top-layer.panel($area)`, `top-layer.placement` (an anchor's `data-horizontal`, `data-vertical`)                                                                 | A floating panel (`popover="manual"`) in the top layer, beside its parent: never clipped, flipping where there's no room                                                                                                                                                                                                                                                                                                                                                                  |
| `…/top-layer-position`      | `topLayerPosition(anchor, panel, viewport, placement, rightToLeft?)`                                                                                                                                                                     | Where a panel goes where CSS anchor positioning isn't supported: flips and the viewport clamp                                                                                                                                                                                                                                                                                                                                                                                             |
| `…/date-time`               | `toIsoDate`, `toIsoTime`, `toTimestamp`, `toTimestampWithTimeZone`, `toInstant`, `parseIso`, `formatParts`, `timeZones`…                                                                                                                 | Date and time parts (`{ year, month, day, hour, minute, second, utcTimeZone }`) as ISO, instants and any display style                                                                                                                                                                                                                                                                                                                                                                    |

### Box

```tsx
<Box
  as="section"
  variant="outlined" // filled | outlined | transparent | inline; none: plain
  background="index" // index (the variant's own) | none (none in any state)
  backgroundColor="background" // the background's color (any color): its 15% tint, at rest too; a filled box's fill
  color="brand" // any color; everything inside takes it
  colorStyle="black" // this box and everything inside
  corner="circle"
  line="dashed"
  size={48} // its height in pixels, its font and icons: 16 (10px) | 24 (12px) | 32 (14px, the default) | 48 (16px)
  outline="none" // index (default: its variant's edge) | none (no edge, no section lines: its size less both edges)
  direction={{ base: "top-to-bottom", 960: "left-to-right" }}
  justify="start" // start | center (default) | end | left | right | space-between
  align="stretch" // start | center (default) | end | stretch | baseline
  textAlign="start" // center by default
  gap={16} // a step of the scale
  padding={24}
  prefix={<Icon name="user" />} // a section, at least square
  suffix="→"
  square // one icon or character, no padding
  interactive // sections and states (hover and pressed looks); the hand cursor only where a click does something
  state="hover" // index (default: follows the pointer) | enabled | hover | active | loading | disabled, set for good
  icon="plus" // first in the content
  glass={false} // on by default
  glow={{ horizontal: "end", vertical: "start", boundary: "inside" }} // or just glow; cursor: true follows the pointer
  indicator={{ count: 3 }} // or just indicator (a dot); any place, content, label and look
>
  …
</Box>
```

A box is flex and centered on both axes and in its text. Its values (`--box-*`) don't pass to boxes inside it. The
variants:

- **filled:** the color's background (or gradient), with its `on` color as text, and no border;
- **outlined:** the color's text and border, with the transparent color behind it and the hover and active text on
  hover and while pressed; a border parts its sections (prefix, content, suffix);
- **transparent:** like outlined, with no border;
- **filled** boxes part their sections with a line in their text color, too;
- **inline:** no padding, no background and no border, inside running text.

Filled and transparent boxes have no border at all: the line's thickness is padding instead, around them and between
their sections, so every variant is the same size.

States: `index` (the default) leaves a box to the pointer, so it turns when hovered and pressed. Any other state is set
and stays: `enabled` never turns, `hover` looks hovered, `active` and `loading` look pressed (active keeps the hand cursor; loading
and disabled show the default one; a button set active ignores clicks), `disabled` is at 50% opacity. While loading, the spinner replaces the words and keeps
their size.

Each modification is a property of its own, set on any variant and any component: **`glass`** (on by default; `false`
takes it away) blurs what is behind a box with a see-through background (an outlined or transparent box only once
hovered or pressed: wholly transparent, nothing shows through a blur; listboxes, calendars, notifications and the bar
glass their own backgrounds); **`opaqueTransparency`** mirrors every see-through alpha of the box's background, each
becoming 100% less itself (the resting 15% becomes 85%, the hover and pressed ones likewise), from the configured
alphas, so a brand's alpha configuration still drives it; it is not a variant: the variant keeps all its behavior.
It is off on a plain box and on by default on everything that floats over the page (the bar and its phone menu, a
dialog's and a drawer's panel and backdrop, a popover's panel, tips, menus, lists, the date picker's and the phone field's panels, the notification
bell's panel, a chart's tip, notifications, a sticky side menu, the skip link; and the scrollbars' background);
`opaqueTransparency={false}` turns it off; **`glow`** is a soft light in the box's color, sized to the box, that breathes and
floats, rests at its `horizontal` and `vertical` positions (`center` and `end`: the middle of the bottom, by default)
and glides toward the pointer while it is within `--glow-range` of the box (held to its edges), back when it leaves,
and swells while the box is pressed. With `cursor: true` it shows only while the pointer is near, where the pointer is.
`boundary`: `outside` (the default) puts it behind the box, a little past its edges (a filled box hides its middle; an outlined one lets it show through), anchored to the box (CSS anchor
positioning); `inside` clips it to the box, over its fill (in its text's color) and under its content. It costs nothing
off screen (`followPointerPosition` from `@sharadox/pointer-web-library`) and keeps still for reduced motion.

**`indicator`** puts a little mark over any corner or edge of a box (and so of every piece): `indicator` alone is a
dot, `{ count }` a number (shown up to its `maximum`, 99 by default, then "99+"), `{ children }` any short content.
It sits centered on its place, any `horizontal` and `vertical` position of the interface (logical ones follow the
reading direction; per breakpoint too), `end` and `end` by default (the bottom corner at the end of the line). It is a
box itself: 16, filled and active by default, in its host's color (`inherit`: the host's color, or the text on its
fill, so it always shows), with a count of 0 hidden unless `showZero`, taking the host's color style, corner, line and glass, and any
look you give it. A dot is half its size's height (8 at 16). It pops in (not for reduced motion). Its drawn
content is never heard: give it a `label` ("3 unread"), visually hidden inside the host, so a host named by its
content announces it; a host named by `aria-label` says it there instead. A void element (`hr`, `img`) holds none, and
a host that clips its overflow clips it. `Indicator` (`…/indicator`) is the same piece on its own, for any positioned
element.

```tsx
<Button square icon="mail" aria-label="Inbox, 3 unread" indicator={{ count: 3 }} />
<Avatar name="Ana" indicator={{ color: "success", label: "Online", vertical: "start" }} />
<Button indicator={{ count: 120, label: "120 unread", horizontal: "start" }}>Inbox</Button>
```

### Every piece builds on Box

Box is the one place every look and behavior is written: each component takes **all of Box's properties** (variant,
color, color style, corner, line, size, state, glass, glow, indicator, prefix, suffix, icon, direction, justify, align, text
alignment, wrap, gap, padding, `as`, and any attribute) plus its own, and passes them down. So whatever a box can do,
every piece can, and a new piece built on another inherits everything the one below it does.

- **What you pass wins.** A component's own settings (an avatar is square and round, a card an outlined article) are
  only defaults. Only what accessibility needs (roles, linked ids, a real `<button>` or `<input>`) stays the
  component's.
- **`as`** changes the element (`div` by default), so each piece can take the right semantics where it is used.
- **Parts.** A piece made of several boxes takes the base properties on its main box. Each part (a select's options
  panel, a dialog's close button…) takes its own through a property named after it, starting from the piece's color,
  color style, corner, line, size and glass (`partProperties`), with its own winning:

```tsx
<Select label="Fruit" options={fruits} variant="filled" color="green" listbox={{ variant: "outlined" }} />
```

| Piece                                                     | Main box (takes the base properties) | Parts                                                                                                                                                                                                                                                                                 |
| --------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button, SkipLink                                          | the button or link                   | —                                                                                                                                                                                                                                                                                     |
| CopyButton                                                | the button                           | —                                                                                                                                                                                                                                                                                     |
| Card                                                      | the article                          | `body`, `actionBox`                                                                                                                                                                                                                                                                   |
| Skeleton                                                  | the column of shapes                 | `card`                                                                                                                                                                                                                                                                                |
| CodeBoxes                                                 | the group                            | `digit`                                                                                                                                                                                                                                                                               |
| Field                                                     | the column                           | `labelBox`, `hintBox`, `errorBox`                                                                                                                                                                                                                                                     |
| TextField                                                 | the field box                        | `container`, `labelBox`, `hintBox`, `errorBox`                                                                                                                                                                                                                                        |
| NumberField                                               | the field box                        | `container`, `labelBox`, `hintBox`, `errorBox`, `decreaseButton`, `increaseButton`                                                                                                                                                                                                    |
| Checkbox, ToggleMark                                      | the mark                             | `container`, `labelBox`                                                                                                                                                                                                                                                               |
| RadioGroup                                                | the group                            | `labelBox`, `errorBox`, `checkbox`                                                                                                                                                                                                                                                    |
| Switch                                                    | the track                            | `container`, `thumb`, `labelBox`                                                                                                                                                                                                                                                      |
| Choice, StyleSwitch                                       | the group                            | `option`                                                                                                                                                                                                                                                                              |
| Listbox                                                   | the list                             | `option`                                                                                                                                                                                                                                                                              |
| Select, Combobox                                          | the field box                        | `listbox`, `option`                                                                                                                                                                                                                                                                   |
| DatePicker                                                | the field box                        | `panel`, `calendar`, `navigation`, `previousMonthButton`, `nextMonthButton`, `day`, `monthButton`, `yearButton`, `monthSelector`, `month`, `yearSelector`, `year`, `timeBox`, `timeColumn`, `timeOption`, `hourCycleSwitch`, `timeZoneCombobox`, `rangeBoundaryDay`, `rangeInsideDay` |
| Dialog                                                    | the panel                            | `header`, `closeButton`                                                                                                                                                                                                                                                               |
| Drawer                                                    | the panel                            | `header`, `closeButton`                                                                                                                                                                                                                                                               |
| Popover                                                   | the panel                            | —                                                                                                                                                                                                                                                                                     |
| Form                                                      | the `form`                           | `errorBox` (an `Alert`)                                                                                                                                                                                                                                                               |
| Tip                                                       | the button                           | `bubble`                                                                                                                                                                                                                                                                              |
| NotificationProvider                                      | each notification                    | `region`, `closeButton`                                                                                                                                                                                                                                                               |
| Navigation                                                | the bar                              | `wrapper`, `brandBox`, `list`, `actionsBox`, `menuButton`, `menu`, `menuList`, `menuActionsBox`, `link`                                                                                                                                                                               |
| Tabs                                                      | the whole                            | `list`, `tab`, `panel`                                                                                                                                                                                                                                                                |
| Accordion                                                 | the whole                            | `item`, `heading`, `summary`, `contentBox`                                                                                                                                                                                                                                            |
| Avatar, Badge, Wrapper, Separator, Spinner, SkeletonValue | itself                               | —                                                                                                                                                                                                                                                                                     |

A variant or state passed to a piece styles its main box; give a part its own (`tab={{ variant: "outlined" }}`,
`option={{ state: "hover" }}`). A state never changes a variant: a chosen tab, option or day keeps the others' variant in
the active state (`chosen` on a Button: the active look, still taking clicks); a checked mark only shows its check; a
switch that is on only moves its knob. An error stays in the error color. Buttons stay `<button>`s (or links) whatever `as` says, labels
stay `<label>`s: their keyboard and click behavior depends on it. A piece's own event handlers join the caller's
(`ownProperties`): the caller's runs first, then the piece's, unless the caller prevented the event's default.

- **Neutral defaults.** Every piece starts the same: outlined, index, 32, the interface's corner and line, glass
  on, no glow; only defaults the owner set differ: code boxes 48 (any character, `characters="numbers"` for digits
  only); full-width lines square; switches and badges 16; notifications active, in the color they're given (any color; index without one), padded 8, 8 apart, 16 from the
  page's edges and the bar, one stack per position whatever the provider, their close button transparent; tabs, list options and navigation buttons transparent; the controls in a field's sections (number fields' minus and plus, square; the password's eye) transparent with no
  background, index; tips 16, their bubbles active; a checked mark, a chosen tab, option or day active (no check mark in lists); lists exactly their
  field's width, options 4px apart, wrapping. Sections (prefix, suffix) hold only real action buttons; an icon that only
  shows what a piece does sits in its main section (a select's chevron at the end, space-between; a copy button's icon
  beside its words). Every combination of
  every look exists with its natural behavior, even ones that won't be used.
- **States everywhere.** A pressable box (a button, link, label, control, field, something with `onClick` or a
  pressable role) follows the pointer by default (`state="index"`: outlined, transparent and inline turn on hover and
  while pressed; a filled box never changes, only its cursor); anything else starts `enabled`. A `state` you set stays. The hand cursor shows only where a click does something (a
  button, a link, a label, a control, something with `onClick` or a pressable role: `data-pressable`). Text and
  icons are always the size's text size (12, 14 or 16 pixels), avatars included.
- **The whole surface works.** A sectioned box's padding lives in its sections, so sections reach its edge; a control
  alone in a section or the content (an input, a select's button, the number field's minus and plus) fills it to the
  edge, keeping its text where it was (`--control-padding-*`, `--control-radius`). A click on the box's border goes
  to the section under the pointer. The line between sections sits between them in every `direction`, at every
  breakpoint (`--box-leading-*`).
- **Aria reaches the control.** An `aria-*` passed to a field, checkbox or switch goes to its real input or button
  (`splitAria`, `controlAria` in `…/control-aria`), joined with its own (a hint's and error's descriptions).
- **Defaults give way.** A piece's own looks (the bar's line, square corners and padding; glass backgrounds of lists,
  calendars and notifications; badges' and wrappers' padding) apply only while you pass none.
- **Gaps.** Elements inside a section sit 8px apart (`--element-gap`), 4px in an inline box, which also keeps its
  sections 4px from its text (`--inline-element-gap`); a `gap` you pass wins. A sized box's own line of text fits
  inside it, so every sized piece is exactly 16, 32 or 48 pixels tall.
- **`color="inherit"`** follows the parent's color (inside a filled parent: its text color, so it shows); with no
  color set a piece is index, as always.
- **What floats** (the bar, dialogs, notifications, tips' bubbles, the date picker's panel, lists) is active, in its
  piece's variant and color, on the `background` color's tint when outlined or transparent
  (`backgroundColor="background"`, or the one passed; `floatingBackgroundColor`), with opaque transparency (its 15%
  mirrored to 85%; `opaqueTransparency={false}` turns it off). A filled one always fills in its own
  color, in its color style, ignoring any `backgroundColor` passed (a filled dialog given `backgroundColor="background"`
  is never black). A field with an error opens its panel in the error color (an inline piece opens an outlined panel); the bar
  is above every floating panel (it lives in the top layer and is raised again after each), a modal dialog above it.
  Inside a filled piece, everything without a color of its own takes the fill's text color (`insidePartProperties`).
- **Floating panels** (lists, the date picker's panel, tips) open in the browser's top layer, so nothing that scrolls
  or clips can cut them; they sit beside their field and flip where there is no room (CSS anchor positioning, a script
  where it's unsupported). Your own floating pieces can use `useTopLayer` and the `top-layer` mixin.
- **Popovers** (`Popover`) are the generic floating panel: anchored to any trigger (a function given the trigger's
  attributes, or an element that takes them), in the top layer anywhere around it (`horizontal`, `vertical`; below
  and aligned by default), flipping where there is no room (placed by the `top-layer.placement` mixin's
  `data-horizontal`/`data-vertical`). A press on the trigger opens it (or `open`, controlled, with `onOpenChange`);
  the focus moves in (to `[data-autofocus]`, else the first thing the keyboard reaches, else the panel); Escape and its
  content's `close` close it and give the focus back to the trigger; a press outside closes it. The trigger has
  `aria-haspopup="dialog"`, `aria-expanded` and, while open, `aria-controls` and `chosen` (a `Button` looks pressed,
  like a select's button while its list is, and still takes presses; a trigger element's own `state` or `chosen`
  wins); the panel is a `dialog` named by the
  trigger (or its own `aria-label`). Non-modal by default (the focus leaving closes it); `modal` keeps the focus
  inside (Tab goes around, `aria-modal`). Its panel: outlined, index, active, padded 16, a column 8 apart, at most 400
  wide, with opaque transparency like every floating panel (`opaqueTransparency={false}` turns it off).
- **Drawers** (`Drawer`) are dialogs at an edge (the same `Modal`): `edge` `end` by default, `start` (both following
  the text's direction), `left`, `right`, `top` or `bottom`; as long as that edge, reaching `extent` from it (`small`
  320, `medium` 400, `large` 560, `full`), never more than the screen; the corners against the edge are square. They
  slide in from their edge and back out (none under reduced motion), over a dialog's backdrop.
- **Dialogs** lock the page's scroll while open (`…/scroll-lock`, `useScrollLock`, counted: the root's overflow hidden
  and its gutter kept where the scrollbar takes room (none added over overlay scrollbars), so nothing moves and nothing scrolls it, no flicker; the gutter keeps the scrollbar's track look
  without its thumb, the track's color over the page's and a top-layer stand-in drawing its line just inside the
  screen; the wheel and a finger move only a box of their own that can still scroll), take their color down to their index-colored children (`data-index-inherits`), write running text in
  middleground when index, sit over a backdrop like the bar's (the background's tint, mirrored to 85% with the panel's
  opaque transparency, and the glass blur) and leave as they came (only the panel and backdrop fade). The phone menu
  is part of the bar's own box: one surface (one background, one glass), its row fixed at the top, the menu under it
  parted by the bar's line, always filling the rest of the screen on any screen (a desktop whose bar is narrow too),
  whatever its items, scrolling only when they don't fit; padded 16 on every side. A link of the bar to the page already shown (the brand
  on the home page) scrolls smoothly to the top (at once under reduced motion), the keyboard going on from the page's
  start (its skip link, else its body). The bar's surface (`…/bar-surface`: `BAR_SURFACE` and the `glass` mixin) is
  also a sticky side menu's, from the same source.
- **Scrollbars:** the page always shows its scrollbar (its line and up/down buttons), even with nothing to scroll (the
  line is the scrollbar's own edge, always drawn), the thumb 4px from the line and the edge. Its background is a
  floating piece's: the `background` color's pressed tint with opaque transparency (85%), glassed where the browser
  can. The thumb is brand, transparent and active by default (`defineInterface({ defaultScrollbar: { color, variant,
state } })`: the color's pressed tint), and turns filled (the color's fill) when hovered and while grabbed (only the
  thumb); `filled` fills it at rest, `outlined` draws its outline; the state picks its tint (none `index` or
  `enabled`, the hover tint `hover`, the pressed one `active` and `loading`); `disabled` fades everything and never
  turns it. The line and the triangles are in the color's border color (its fill when filled).
  Every scrollbar inside a rounded box is cut by that box's corners and stays square itself (Sass `@use
"scrolling-box"`): a box that scrolls inside its own line draws that line as an outline over its scrollbars and clips
  itself to its shape (`own-line`: dialog and drawer panels, menus, lists, the bell's panel, tables), one with lines
  only along some edges clips itself (`corners`: the phone menu, a side bar), and one whose content scrolls inside it
  clips that content (`clipping`: scroll areas, code, a side menu). Each clips by the box's rounded shape, which
  browsers hit-test by too: a click in a cut-off corner never reaches the scrollbar's track, thumb or buttons.
- **Corners are real.** A click just outside a rounded corner misses the piece: a box's content and sections leave the
  pointer to the box, whose hit area follows its corners, and only the controls inside them (inset from the edge)
  take it themselves.

### Layout

```tsx
// Cards that rearrange themselves: as many columns as fit, each at least 240 wide, filling their cells.
<Grid as="ul" columns="auto-fit" columnMinimum={240} gap={16}>
  {projects.map((project) => <Card as="li" key={project.id} title={project.name} />)}
</Grid>

// A page layout from named areas: one column on phones, a side column from 960 wide.
<Grid
  columns={{ base: 1, 960: "240px 1fr" }}
  areas={{ base: "header, main", 960: "header header, side main" }}
  rowGap={{ base: 16, 960: 24 }}
  columnGap={32}
>
  <GridItem as="header" area="header">…</GridItem>
  <GridItem as="aside" area="side" alignSelf="start" />
  <GridItem as="main" area="main">…</GridItem>
</Grid>

// Spans and lines: the whole row is columnStart={1} columnEnd={-1}.
<GridItem columnSpan={{ base: 1, 640: 2 }} rowSpan={2} placeSelf="stretch">…</GridItem>
```

- **Grid**: `columns` and `rows` take a count of equal tracks, `auto-fit` or `auto-fill` (with `columnMinimum` /
  `rowMinimum`, 240 by default, never wider than the grid) or any CSS track list; `areas` takes rows parted by commas
  (or CSS's own quoted rows); gaps come from the scale (the box's `gap` for both by default). Its items fill their
  cells by default (as wide as their column, as tall as their row), the tracks in the middle of the grid;
  `placeItems`, `justifyItems` and `alignItems` change it (`placeItems="center"` centers them in their cells). Every value works per breakpoint. It takes every base property
  but the flex box's `justify`, `align` and `wrap`; with a prefix or a suffix, its content is the grid.
- **GridItem**: an `area` fills a named area; spans and lines win on their side (an end over a span).
- **Free values per breakpoint**: track lists, lengths and ratios can't be attribute values, so `responsiveProperties`
  writes them as custom properties (`--grid-columns-base`, `--grid-columns-960`) with a marking attribute
  (`data-grid-columns-960`), and the interface's style sheet switches each name in `RESPONSIVE_PROPERTIES` from its
  width.

```tsx
<Image src="/garden.jpg" alt="The Garden in Spring" />
<Image src="/garden.jpg" alt="The Garden in Spring" ratio={{ base: 1, 960: "16 / 9" }} corner="rounded" />
<Image src={portrait} alt="Ana" width={320} height={400} position="top" picture={{ preload: true }} />
<Image src="/pattern.png" decorative fallback={<Icon name="image" />} />
```

- **Image**: next/image (optimized, loaded at `sizes`: its width, else the screen's) in an outlined index frame (any
  base property wins) as wide as its container, in the picture's own shape (a static import's at once; an address's
  once it loads, the frame a square 128 wide, or `width` wide, until then). A `ratio`, a width and a height, or a height
  alone give the frame a shape of its own, which the picture fills (`fill`, then `fit` and `position`). Until it loads
  a `Skeleton` (one `block`) fills the frame in the image's look (color, color style, corner, line, size, glass; then
  its `skeleton` part), the frame marked busy; failing, its `fallback` (the image icon) shows, still named by its `alt`.
  `alt` is required unless it is `decorative`. `picture` takes anything next/image does; `image` a site's own
  component.

```tsx
<ButtonGroup label="Text Formatting" toolbar variant="transparent">
  <Button square icon="pencil" aria-label="Edit" />
  <Button square icon="copy" aria-label="Copy" />
  <Button square icon="trash" aria-label="Delete" variant="outlined" />
</ButtonGroup>
<ButtonGroup label="Zoom" orientation={{ base: "vertical", 640: "horizontal" }}>…</ButtonGroup>
```

- **ButtonGroup**: joined buttons, the inner corners square and the outer ones the corner style's, borders collapsed
  into one line (a filled button is parted by a straight line in its text color, inside its edge). Inline buttons are
  never joined: they keep their corners and the normal gap between elements (or the `gap` passed). Its look goes to
  every button (over a `ButtonDefault` around it); what a button passes wins. `toolbar`: `role="toolbar"`, one tab
  stop, arrows (wrapping) and Home and End; otherwise `role="group"`, each button a tab stop.

```tsx
<ScrollArea label="Messages" style={{ maxBlockSize: 320 }} align="stretch" gap={8} padding={16}>…</ScrollArea>
<ScrollArea label="Projects" orientation="horizontal" snap="mandatory" gap={16}>{cards}</ScrollArea>
```

- **ScrollArea**: a frame (every base property; no variant by default) around a viewport (`role="region"` named by
  `label`, a tab stop once it overflows, its focus ring on the frame) around its content (its layout: direction,
  justify, align, text alignment, wrap, gap, padding, and its `content` part). The sides it can still scroll toward
  fade (`fade`, on by default; the scrollbars never fade); it scrolls under the wheel (`data-lenis-prevent`), and a
  horizontal one also takes the wheel's turns down while it can still scroll that way; `snap` and `snapAlign` snap to
  the content's children.

### Button

```tsx
<Button type="submit" loading={saving}>Save</Button>
<Button href="/en/contact" variant="outlined">Contact</Button>
<Button href="/en#booking" link={SectionLink}>Book a Visit</Button>
<Button square icon="close" variant="transparent" aria-label="Close" />
```

Without `href` it is a `<button type="button">`. With one, it is next/link's `Link`, or the site's own `link`. It is
outlined in index by default. A disabled link loses its address.

```tsx
<SkipLink label="Skip to the Content" /> // first in the body; <main id="main">
```

The skip link goes straight to the main content and shows only when the keyboard reaches it: filled, brand and 32
by default, 16 pixels from the page's edges at its `vertical` and `horizontal` position (`start`, `center` or `end`
each, logical; the top start corner by default).

### Form controls

```tsx
<TextField label="Email" type="email" name="email" hint="We never share it." error={error} />
<TextField label="Password" type="password" rules={[
  { test: (value) => value.length >= 8, message: "At least 8 characters." },
  { test: (value) => /\d/.test(value), message: "At least one digit." },
]} />
<TextField label="Price" type="number" prefix="€" suffix=".00" />
<TextField label="Message" multiline rows={6} />
<Checkbox label="Remember me" name="remember" />
<RadioGroup label="Contact me by" name="contact" defaultValue="email">
  <Checkbox value="email" label="Email" />
  <Checkbox value="phone" label="Phone" />
</RadioGroup>
<Switch label="Email me" defaultChecked onChange={async (on) => (await save(on)).ok} />
<DatePicker label="Visit" name="visit" time {...words} />
<DatePicker standalone label="Delivery Day" name="delivery" min={today} {...words} />
<DatePicker standalone selection="range" label="Stay" name="stay" startLabel="Check-In" endLabel="Check-Out" {...words} />
```

A date picker is a field opening a panel (a calendar, time columns, a time zone list, any of them). With `standalone`
it shows that panel's content by itself in the page instead: no field and nothing to press, never in the top layer,
never closing (what is chosen stays shown; Escape only leaves the months or the years). Its box is the main box, a
`group` named by the label and described by the hint and error, outlined, index, enabled and 32 by default, and
takes every base property, then `panel`'s; `value`, `defaultValue`, `onChange` and `name` (hidden fields) work the
same. The calendar's previous and next month buttons show `chevron-start` and `chevron-end`, pointing along the reading
direction.

**Errors.** Every field built on `Field` (text, number, phone, search and tag fields, selects, comboboxes, date
pickers) lists what is wrong under it: a `ul` in the error color, one item per problem, describing the control
(`aria-describedby`) and marking it invalid (`aria-invalid`). While it has errors the whole field (its box, label,
hint and list) is in the error color, over any color passed, which comes back once fixed; the list's changes are
announced politely (a visually hidden `aria-live` region) once typing settles, about a second after the last change,
only when its words changed. It holds the `error`
passed (it always shows, first), then the message of every `rules` entry (`{ test: (value) => boolean, message }`,
`test` true when the value passes) the field's value breaks: a text, a number (or `undefined`), the E.164 number, the
tags, the chosen value, the date's parts. Nothing shows while a field is only focused and left empty: the rules are
checked once something was typed (or the value changed) and the field is left, or once its form's submit is attempted
(or the browser finds a control in it invalid); from then on on every change, so a solved problem leaves the list and a
new one joins it, and the list goes once nothing is wrong. A plain `form` isn't stopped: check it with
`fieldErrors(value, rules)` (the same messages) before sending it, or use `Form`, which does. `useFieldCheck` gives a
piece of your own the same check before it draws (pass it to `Field` as `check`).

**Validity messages.** What the browser's checks find wrong with a field's control (`required`, `type="email"` or
`url`, `minLength`, `maxLength`, `pattern`, `min`, `max`, `step`, what can't be read as a number or a date) shows in
the library's own words, plain sentences in English by default ("Fill in this field.", "Use at least 8 characters (3
now).", "Enter 5 or more.", "Enter 2 or 4."), never the browser's; a message the page set itself
(`setCustomValidity`) shows as it is. Translate them once for a site, around its layout, with `InterfaceWords` (the
library's own words, `…/interface-words`), and per field with `validityMessages` (text, number and phone fields; it
wins). Each message is a sentence whose details in braces are filled in (`{minimum}`, `{maximum}`, `{length}`,
`{step}`, `{lower}`, `{upper}`, `{type}`) or a function of them (for plurals). The keys (`ValidityMessages`):
`valueMissing`, `valueMissingCheckbox`, `valueMissingChoice` (radio buttons, a select), `valueMissingFile`,
`typeMismatchEmail`, `typeMismatchUrl`, `typeMismatch`, `tooShort`, `tooLong`, `patternMismatch`, `rangeUnderflow`,
`rangeOverflow`, `rangeUnderflowDate`, `rangeOverflowDate` (a date or a time), `stepMismatch` (the two nearest values
that fit), `stepMismatchDate`, `badInputNumber` and `badInput`. `validityMessage(control, messages?)` says it for any
control; `DEFAULT_VALIDITY_MESSAGES` are the English ones.

```tsx
export const PORTUGUESE_WORDS = defineInterfaceWords({
  validity: { valueMissing: "Preencha este campo.", tooShort: "Use pelo menos {minimum} caracteres ({length} agora)." },
});
<InterfaceWords.Provider value={PORTUGUESE_WORDS}>{children}</InterfaceWords.Provider>
<TextField label="Code" minLength={6} validityMessages={{ tooShort: "The code has {minimum} digits." }} />
```

**Forms.** `Form` (a Box `form`, a column 16 apart, padded 16 wherever its variant draws a surface: filled or
outlined, not transparent or none; a padding passed wins) checks its fields before sending. How fields register: every
`Field` inside it (so every field above) registers itself through `FormContext` with its control's id, whether its
value breaks one of its `rules` now (`broken`, from `useFieldCheck`; a passed `error` doesn't count: clear it
yourself) and what reveals its errors; it unregisters when it goes. A piece of your own that isn't built on `Field`
registers the same way: `useContext(FormContext)?.register({ id, broken, reveal })` in an effect, returning what it
gives back. On a submit attempt the form reveals every field's errors (even of fields never touched) and, while any
rule breaks, sends nothing and focuses the first broken field in the page's order. The browser's own checks
(`required`, `type="email"`/`url`, `min`/`max`, `minLength`/`maxLength`, `pattern`…) never show the browser's bubble
(the form is `noValidate`): each field reads them from its control and lists what is wrong in its own error list,
first, with the same timing as its rules (and they count as broken), in the library's words, not the browser's. A control outside any field that they find
invalid blocks the sending too, and the browser says why on it (`reportValidity`). Nothing
broken, it sends: with `onSubmit(data, event)` in the page, with a function `action` through React (a Next.js server
action), or the browser's own way to an `action` address. While `onSubmit`'s promise or the action runs, the form is
busy (`aria-busy`): every `Button type="submit"` inside shows its spinner, every other button and every field is
disabled (a `fieldset` around them, `display: contents`), and the button that lost the focus gets it back after.
`onResult({ status: "success", value } | { status: "error", error })` hears how it ended; with a function action it
wraps the action (which then needs the page to run; without `onResult` a server action is handed to React as it is
and works before hydration: read its result with `useActionState`). `error` shows a form-level message in an error
`Alert` before the fields (`errorBox` takes any alert property).

```tsx
<Form onSubmit={(data) => saveProfile(data)} onResult={(result) => result.status === "error" && setProblem("Couldn't save.")} error={problem}>
  <TextField label="Name" name="name" value={name} onChange={(event) => setName(event.target.value)}
    rules={[{ test: (value) => value.trim() !== "", message: "Required." }]} />
  <Button type="submit">Save</Button>
</Form>
<Form action={updateProfile}>…</Form> // a Next.js server action: busy while it runs, blocked while a rule breaks
```

A field box (`Box field`) is interactive with a text cursor and the field's font weight. It is active while its control has focus (typing
shows it), its keyboard ring circles the whole field, and a line parts each prefix and suffix from the input. Text fields are outlined index by default, and
switch to the error color when they have an error. A checkbox is drawn like a button in its variant, which it keeps when checked: its check shows and it is active. In a `RadioGroup`
it looks the same but becomes one of the group's native radios: one choice, sharing the group's name and looks. The
knob and checks move in 0.25 s.

Every component takes every look that applies to it (`…look`): `variant`, `color`, `colorStyle`, `corner`, `line`,
`size`, `glass` and `glow`, and `state` where it is interactive; pieces with content take `prefix`, `suffix` and
`icon`.

Positions are given along each axis apart, so every combination exists: `horizontal` is `start`, `center`, `end`
(following the reading direction) or `left`, `right`; `vertical` is `start`, `center`, `end` (or `top`, `bottom`). A
brand adds its own (`positions: { horizontal: { "a-quarter": { inline: 0.25 } } }`).

Motion: every piece comes in with a fade (and its own small move) and goes out the same way, backwards. Content that
changes cross-fades: `<CrossFade shown={key} items={{ … }} />` keeps every content in one place, so its size never
jumps. In your own pieces: `usePresence(open)` keeps one on the page while it leaves (`data-leaving`,
`onAnimationEnd`), and `@include presence.presence` (with `--presence-translate`, `--presence-scale`) draws it.

### Search, phone and tag fields

```tsx
<SearchField label="Search" hideLabel name="query" onSearch={search} onDebouncedChange={suggest} suggestions={found} />
<PhoneField label="Phone" name="phone" fallbackCountry="PT" countryLabel="Country" />
<TagInput label="Skills" name="skill" maxTags={5} suggestions={skills} onReject={(tag, reason) => say(reason)} />
```

A **search field** is a `type="search"` input in a search landmark (its `container`, a `form` with `role="search"`; its
`action` sends it without JavaScript). A search icon sits at the start of its main section; once something is typed, a
clear button (square, transparent with no background, index) takes its suffix. Escape clears, Enter calls `onSearch`,
`onChange` follows every keystroke and `onDebouncedChange` waits `debounceDelay` (300 ms) for the typing to pause.
With `suggestions` (found by the caller, shown as given) the input is a combobox opening a `Listbox` under it: the
arrows light one (none at first, so Enter searches the typed words), Enter or a click chooses it (`onSuggestion`, then
`onSearch` with its label). Parts: `container`, `labelBox`, `hintBox`, `errorBox`, `clearButton`, `listbox`, `option`.

A **phone field** holds the national number in a `tel` input (`autoComplete="tel"`, `inputMode="tel"`) and its country
in a button in the prefix: its flag (`@sharadox/icon-web-library/flag`), its calling code and a chevron. The button
opens a panel under the field (a dialog in the top layer, in the field's look) with a `Combobox` of the countries,
named in the page's language (`<html lang>`, or `locale`) through `Intl.DisplayNames` and sorted by name, each with its
flag and code: a name or a code finds one, choosing it puts the focus back in the number; Escape, a press outside or
leaving close it. A full international number typed, pasted or filled in (`+44 7911…`, `0044…`) picks its country.
The value is E.164 (`+351912345678`, a trunk zero dropped where it isn't dialled), given with its parts
(`onChange(value, { country, dialCode, nationalNumber })`) and in a hidden input named `name`. The country at first is
guessed: the first of the browser's languages naming a region (`en-GB`), else the region of `locale` or the page's
language (`pt-PT`); a language alone (`pt`) names none. Without a guess (on the server too), `fallbackCountry` (a local
company's own, `"PT"`), else none: the button shows a phone and no code, the value is `""` until a country is picked or
a full international number typed, and `country` is `undefined` in its parts. `defaultCountry` forces one over any
guess. No phone library: `…/phone-number` is a compact
table of the 245 calling codes. Parts: `container`, `labelBox`, `hintBox`, `errorBox`, `countryButton`, `countryPanel`,
`countryCombobox`.

A **tag input** shows its tags as outlined `Badge`s in a list, one size down from the field's per breakpoint (`sizeDown`:
48 holds 32, 32 holds 24, 24 holds 16; a 16 field holds 16 tags drawn without their outline, `outline="none"`, so the
field stays exactly 16 pixels tall), then an input, wrapping in its field box's main section, padded like every field's and spaced by the
section's element gap (the field's `gap` when given). Enter
or a comma adds the typed words (trimmed), a paste with commas, semicolons, tabs or lines adds each piece, Backspace in
the empty input removes the last tag. Each tag's remove button (the tag's size and outline) sits in its suffix, each its own tab
stop; from the start
of the input the arrow toward the start (or Up) reaches the last tag; the arrows (following the reading direction),
Home and End move between tags and back; Backspace or Delete removes the focused one. Duplicates (ignoring case and
accents, unless `allowDuplicates`), tags `validate` refuses and tags past `maxTags` are rejected through
`onReject(tag, "duplicate" | "invalid" | "maximum")`. `suggestions` that match the typed words and aren't added yet
open in a `Listbox`. With `name`, each tag is a hidden input. Parts: `container`, `labelBox`, `hintBox`, `errorBox`,
`tagBox`, `removeButton`, `listbox`, `option`.

A `ListboxOption` may carry `content` (a flag beside a name) shown in place of its label, which typing still matches.
A field box's click handler that prevents the default keeps the press its own (the box then presses no control).

### Text, code and QR codes

| Import             | Export                                                                                                                                                 | Description                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `…/text`           | `Text({ kind?, level?, dateTime?, cite?, htmlFor?, …base })`, `TEXT_KINDS`                                                                             | Any kind of text, in the element that means it, with that kind's look                                             |
| `…/code`           | `Code({ children, language?, detect?, inline?, lineNumbers?, wrapLines?, title?, copyable? })`                                                         | Highlighted code: a block (title, copy button, line numbers) or inline                                            |
| `…/code-highlight` | `highlightCode(code, { language?, detect? })`, `parseHighlight`, `splitLines`, `CODE_LANGUAGES`                                                        | Code as lines of tokens, synchronously (on the server too)                                                        |
| `…/qr-code`        | `QrCode({ value, label, errorCorrection?, quietZone?, center?, centerBox?, …base })`                                                                   | A QR code as SVG, in the piece's color, shaped by the corner style                                                |
| `…/qr-code-matrix` | `qrMatrix(value, level?)`, `centerHole(size)`, `qrModules(matrix, hole?)`, `qrOutlines(modules)`, `qrOutlinePath(outlines, radius)`, `QR_CORNER_RADII` | A QR code's modules, the outlines of the shapes they make, and the paths that draw them (outside corners rounded) |

```tsx
<Text kind="title">Account</Text>
<Text kind="heading" level={3}>Email</Text>
<Text>Press <Text kind="keyboard">Enter</Text> to <Text kind="strong">save</Text>.</Text>
<Text kind="caption" as="figcaption">The shop in 1998.</Text>
<Code language="tsx" title="page.tsx" lineNumbers copyable copyLabel="Copy" copiedLabel="Copied.">{source}</Code>
<Text>Run <Code inline language="sh">pnpm verify</Code> first.</Text>
<QrCode value="https://sharadox.com" label="Our site" center={<Icon name="bolt" />} />
```

**Text.** Say what the text is and it picks the element; `as` picks another. Every kind has a look, and every base
property overrides it.

| Kind                                             | Element                             | Look                                                                   |
| ------------------------------------------------ | ----------------------------------- | ---------------------------------------------------------------------- |
| `title`                                          | `h1`                                | 2.25 × the size's text, bold, in the title color (foreground on index) |
| `heading` (`level`, 2 by default)                | `h1`…`h6`                           | like `heading-<level>`                                                 |
| `heading-1` … `heading-6`                        | `h1` … `h6`                         | 2, 1.75, 1.5, 1.25, 1.125, 1 × the size's text, semibold, title color  |
| `subtitle`, `lead`                               | `p`                                 | 1.25 and 1.125 × the size's text, in the color (middleground on index) |
| `paragraph` (default)                            | `p`                                 | the size's text, in the color                                          |
| `label`                                          | `span` (`label` with `htmlFor`)     | the size's text, the interactive weight                                |
| `caption`                                        | `p` (`as="figcaption"` in a figure) | 0.875 × the size's text                                                |
| `quote`                                          | `blockquote`                        | a line at its start in the border color, 16 after it                   |
| `address`                                        | `address`                           | not italic                                                             |
| `text`                                           | `span`                              | running text: the color and size of the text around it                 |
| `emphasis`, `citation`, `definition`, `variable` | `em`, `cite`, `dfn`, `var`          | italic                                                                 |
| `strong`                                         | `strong`                            | semibold, in the title color                                           |
| `inline-quote`                                   | `q`                                 | the browser's quotation marks                                          |
| `abbreviation` (with `title`)                    | `abbr`                              | dotted underline                                                       |
| `time` (with `dateTime`)                         | `time`                              | as the text around it                                                  |
| `code`, `keyboard`, `sample`                     | `code`, `kbd`, `samp`               | monospace, 0.875 ×, on the color's 15% tint, 4 a side (a key outlined) |
| `mark`                                           | `mark`                              | on the color's highlight (its 15% tint; index: brand's), 4 a side      |
| `deleted`, `inserted`                            | `del`, `ins`                        | struck through, underlined                                             |
| `small-print`                                    | `small`                             | 0.875 ×                                                                |
| `subscript`, `superscript`                       | `sub`, `sup`                        | 0.75 ×, below or above the line                                        |

Text is the inline variant (no border, no padding, no minimum size), keeps its flow (a block, or inline in running
text: a flex box would break running text apart) and follows its container's alignment until `textAlign` is given.
Text on its own is index and 32; running text inherits the color and size around it until given its own.

**Code.** Highlighted on the server with highlight.js (core and 13 languages: TypeScript and TSX, JavaScript and JSX,
JSON, HTML and XML, CSS, SCSS, Bash, shell sessions, SQL, Markdown, YAML, Python, diffs; about 31 kB gzipped in all),
drawn as elements (never HTML). `language` takes a name or an alias; `detect` guesses among them (off by default).
Tokens take the interface's code colors (`--code-keyword-color`… from the palette, so each color style has its own;
`--monospace-font-family`), and on a fill (`--box-on-fill`) the fill's text at 100, 80 or 60%, so they always show.
A block is a `figure`: a header (its `title` in a `figcaption`, the copy button), then the lines in a `pre` that
scrolls sideways (copyable without a title: no header, a square copy button floating over the lines at their top end
corner, 8 from both edges, on the background color with opaque transparency, so the lines and their scrollbar run
from edge to edge and keep room at their end for it) and takes the keyboard's focus (its ring on the figure, which
clips the lines and their scrollbar at its corners), or wraps with `wrapLines`. Line numbers are drawn by the style sheet
and never copied. Parts: `header`, `block`, `copyButton`.

**QR code.** Any value (UTF-8) as SVG, crisp at any size: an outlined index box eight times its size's height wide
(128, 256, 384), its modules in its color on its background inside a 4-module quiet zone. Touching modules merge into one
shape with no gap between them; the corner style rounds only its outside corners (square: none, rounded: a quarter of
a module, circle: half a module, so line ends are round and a lone module is a dot), never its inside ones. A `center` sits over a hole in the middle and
raises the error correction to `high` unless one is given. One image to screen readers, named by `label`.

### Data and navigation

```tsx
<Table
  caption="Members"
  columns={[
    { key: "name", header: "Name", rowHeader: true, sortable: true },
    { key: "age", header: "Age", sortable: true, align: "end" },
    { key: "role", header: "Role", cell: (member) => <Badge>{member.role}</Badge> },
  ]}
  rows={members}
  selectable
  selectAllLabel="Select All"
  selectRowLabel={(member) => `Select ${member.name}`}
  onSelectionChange={setSelected}
  empty={<EmptyState icon="users" title="No Members Yet" text="Invite someone to start." />}
  loading={pending}
  loadingLabel="Loading members…"
/>
<Pagination label="Pages" count={12} previousLabel="Previous Page" nextLabel="Next Page" firstLabel="First Page"
  lastLabel="Last Page" href={(page) => `/en/articles?page=${page}`} />
<EmptyState icon="users" title="No Members Yet" text="Invite someone to start." actions={<Button>Invite</Button>} />
<Breadcrumb label="Breadcrumb" moreLabel="Show Every Page" items={[{ label: "Home", href: "/en" }, { label: "Account", href: "/en/account" }, { label: "Devices" }]} />
<Menu items={[{ label: "Edit", icon: "pencil", onSelect: edit }, { type: "separator" }, { label: "Delete", icon: "trash", destructive: true, onSelect: remove }]}>Actions</Menu>
<Steps label="Checkout" doneLabel="Done" steps={[{ label: "Account" }, { label: "Address" }, { label: "Payment" }]} current={1} onStepClick={setStep} />
```

- **`Table<Row>`** (`…/table`): `caption` (names it; `hideCaption` reads it aloud only), `columns` (`{ key, header,
cell?(row, index), value?(row), sortable?, compare?(first, second), align?: start | center | end, rowHeader?,
footer? }`), `rows` (or `children`: `tr`s of its own), `rowKey?(row, index)` (its `id`, or its index), `sort`,
  `defaultSort`, `onSortChange?(sort | null)` (`{ column, direction: ascending | descending }`; a press sorts
  ascending, then descending, then as given; `aria-sort` on the header), `selectable`, `selected`, `defaultSelected`,
  `onSelectionChange?(keys)`, `selectAllLabel`, `selectRowLabel?(row)` (selected rows are active), `stickyHeader` (on
  by default; give the box a height; it covers the rows in the table's own background: its fill on a filled table, the
  page's otherwise), `zebra`, `empty`, `loading`, `loadingRows` (3), `loadingLabel`.
  `compareValues(first, second)` is its default comparison: numbers and dates by size, words with their numbers in
  order, missing values last (either way). A semantic table (`caption`, `thead`, `tbody`, `tfoot`, `th scope`) in an
  outlined index box that scrolls across on narrow screens; rows parted by lines in the line style; cells as tall as
  the size and padded like a section, so the size sets the density.
- **`Pagination`** (`…/pagination`): `label` (the `nav`'s name), `count`, `page` / `defaultPage` (1) / `onChange?(page)`,
  `href?(page)` (link mode; `link` for the link component) or buttons, `previousLabel`, `nextLabel`, `firstAndLast`
  (buttons to the first and the last page: shown by default, `false` takes them away) with `firstLabel` and
  `lastLabel` (their names, needed while they show), `pageLabel?(page)`, `siblings` (1), `boundaries` (1), `compact`:
  `phone` (below 640 pixels, the default) | `always` | `never` (previous, `status?(page, count)` (`3 / 10`), next),
  `orientation`. The current page is active and `aria-current="page"` (on a fill, where being active looks the same,
  also underlined); previous, next, first and last are disabled at the ends; across, previous and next show
  `chevron-start` and `chevron-end`, first and last `chevron-double-start` and `chevron-double-end` (relative icons,
  pointing along the reading direction), and in a column `chevron-up`, `chevron-down`, `chevron-double-up` and
  `chevron-double-down`.
  `paginationRange(page, count, { siblings, boundaries })` gives the pages shown (`number | "ellipsis"`).
- **`EmptyState`** (`…/empty-state`): `title` (a heading, `headingLevel` 2), `text`, `actions`, `illustration` (or
  the `icon`, drawn large); a centered outlined column, padding 32, gap 16.
- **`Breadcrumb`** (`…/breadcrumb`): `label`, `items` (`{ label, href?, icon? }`, the last the current page:
  `aria-current="page"`, active), `maxItems` (4: beyond it the middle ones collapse into a `…` menu of their links),
  `moreLabel` (that menu's button's name), `link`, `orientation`. A `nav` around an `ol` of inline links, a chevron
  (`chevron-end`, inline, in the piece's color) between them pointing along the reading direction (down in a column).
- **`Menu`** (`…/menu`): its content is the button's (`children`, or `square` with an `icon` and an `aria-label`);
  `items`: `{ label, icon?, onSelect?, href?, disabled?, destructive?, checked?, onCheckedChange?, items? (a submenu) }`,
  `{ type: "separator" }`, `{ type: "group", label, items }`; `horizontal` (`aligned`, the default, start, center,
  end, left, right), `vertical` (`end`, the default, start, center), `onOpenChange?(open)`, `disabled`, `link`. The
  WAI-ARIA menu button: the arrows, Home and End, typeahead, Enter and Space, the arrow toward the end opening a
  submenu and the one back closing it, Escape (the focus going back), Tab, a press outside. A submenu's item ends in
  `chevron-end`, pointing along the reading direction. In the top layer like every floating panel.
- **`Steps`** (`…/steps`): `label`, `steps` (`{ label, description? }`), `current` (its index), `doneLabel` (what a
  done step's check says), `onStepClick?(index)` (done steps become buttons), `orientation` (by default
  `{ base: "vertical", 640: "horizontal" }`: a column on phones, each step on its own line, a row from 640; one value
  for every width, or any per breakpoint). An `ol`, the current step `aria-current="step"` and active, done ones a
  check, connectors in the line style. Across, a connector takes only the room between its step and the next (at least
  16, at the marker's middle, never over a marker or words); a step's words go under its marker once they don't fit
  beside it, and the next steps go on a new row once the row can't hold them.

| Piece      | Main box (takes the base properties) | Parts                                                                                                                                                     |
| ---------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Table      | the box around the table             | `table`, `captionBox`, `head`, `headerRow`, `headerCell`, `sortButton`, `body`, `row`, `cell`, `foot`, `footerRow`, `footerCell`, `emptyCell`, `checkbox` |
| Pagination | the `nav`                            | `list`, `pageButton`, `previousButton`, `nextButton`, `firstButton`, `lastButton`, `ellipsisBox`, `statusBox`                                             |
| EmptyState | the column                           | `illustrationBox`, `titleBox`, `textBox`, `actionsBox`                                                                                                    |
| Breadcrumb | the `nav`                            | `list`, `item`, `separator`, `crumb`, `current`, `moreButton` (the `…` menu's properties)                                                                 |
| Menu       | the button                           | `panel` (every level), `item`, `groupLabel`, `separator`                                                                                                  |
| Steps      | the `ol`                             | `step`, `stepContent`, `stepButton`, `marker`, `labelBox`, `descriptionBox`, `connector`                                                                  |

### Application pieces

The pieces the account system (and every application) is made of: sign-in, profile, picture, sessions and
notifications. Each only shows the data it is given and hands what people do out through callbacks: no fetching, no
uploading.

| Import                | Export                                                                                                                                                                    | Description                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `…/alert`             | `Alert({ title?, actions?, onClose?, closeLabel?, banner?, children, …look })`                                                                                            | A message in the page (not floating): any color, the role colors' icons; warn and error are alerts, the others statuses             |
| `…/countdown`         | `Countdown({ to, locale?, onEnd?, announce?, endLabel?, …look })`, `formatCountdown`, `countdownDuration`, `countdownAnnouncement`, `isCheckpoint`                        | Counts down to a time in a `time` element, `mm:ss` or `h:mm:ss`; heard only at checkpoints                                          |
| `…/file-drop`         | `FileDrop({ label, description?, accept?, multiple?, maxSize?, maxFiles?, onFiles, onReject?, errors?, showFiles?, … })`, `acceptsFile`, `sortFiles`, `formatFileSize`    | A drop zone with a real file input behind its choose button; active while files are over it; messages for files turned away         |
| `…/crop-rectangle`    | `cropRectangle(picture, aspectRatio, zoom, center)`, `roundRectangle(rectangle, picture)`                                                                                 | The part of a picture a crop frame shows, held inside it                                                                            |
| `…/picture-picker`    | `PicturePicker({ chooseLabel, frameLabel, zoomLabel, zoomOutLabel, zoomInLabel, saveLabel, cancelLabel, aspectRatio?, outputWidth?, type?, onCrop, … })`                  | Picks a picture (a FileDrop), crops it in a square frame (drag, pinch, wheel, zoom slider and −/+ buttons, keys), hands out a Blob  |
| `…/side-menu`         | `SideMenu({ label, items (id, label, icon?), orientation?, rootMargin?, onCurrentChange?, …base })`                                                                       | The application area's sticky menu: glides to its page's sections, marks the one being read                                         |
| `…/notification-bell` | `NotificationBell({ label, notifications (id, message, color?, time, read?), emptyLabel, unreadLabel, onRead?, onReadAll?, onClear?, … })`, `relativeTime`, `unreadCount` | A bell with the unread count that opens the latest notifications in a panel beside it                                               |
| `…/color-icon`        | `colorIcon(color)`, `colorRole(color)`                                                                                                                                    | The role colors' icons (success, information, warn, error) and roles (alert for warn and error), shared by notifications and alerts |

| Piece            | Main box (takes the base properties) | Parts                                                                                                       |
| ---------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Alert            | the message                          | `contentBox`, `body`, `actionsBox`, `closeButton`                                                           |
| Countdown        | the `time`                           | —                                                                                                           |
| FileDrop         | the zone                             | `button`, `fileList`, `errorBox`                                                                            |
| PicturePicker    | its column                           | `dropZone`, `frame`, `zoomBox`, `zoomOutButton`, `zoomSlider`, `zoomInButton`, `saveButton`, `cancelButton` |
| SideMenu         | the `nav`                            | `list`, `item`                                                                                              |
| NotificationBell | the bell button                      | `panel`, `header`, `indicator`, `list`, `item`, `readButton`, `readAllButton`, `clearButton`                |

```tsx
<Alert color="error" title="Couldn't Save" actions={<Button>Try Again</Button>} onClose={hide} closeLabel="Dismiss">
  The connection dropped.
</Alert>
<Alert banner color="information">The service is under maintenance tonight.</Alert>

<Countdown to={code.expiresAt} locale="pt" endLabel="O código expirou." onEnd={() => setExpired(true)} />

<FileDrop label="Choose Files" description="Drop files here, or" accept="image/*,.pdf" multiple maxFiles={3}
  maxSize={5_000_000} errors={{ type: "Only pictures and PDFs.", size: "Up to 5 MB.", count: "Up to 3 files." }}
  showFiles onFiles={setFiles} />

<PicturePicker chooseLabel="Choose a Picture" dropLabel="Drop a picture here, or"
  frameLabel="Picture: drag or use the arrow keys to move it, + and − to zoom" zoomLabel="Zoom" zoomOutLabel="Zoom Out"
  zoomInLabel="Zoom In" saveLabel="Save" cancelLabel="Choose Another" onCrop={({ blob }) => savePicture(blob)} />

<SideMenu label="On This Page" items={[{ id: "name", label: "Name", icon: "user" }, { id: "email", label: "Email" }]} />

<NotificationBell label="Notifications" notifications={latest} emptyLabel="Nothing new."
  unreadLabel={(count) => `${count} unread`} onRead={markRead} readLabel="Mark as Read"
  onReadAll={markAllRead} readAllLabel="Mark All as Read" onClear={clear} clearLabel="Clear" />
```

- **Alert:** outlined, index, 32, padded 8, enabled; the role colors (`success`, `information`, `warn`,
  `error`) show their icon (`success`, `information`, `warning`, `error`) at the text's size, any other color none.
  Warn and error are `role="alert"`, every other color `role="status"`. Its `contentBox` holds the body and the
  actions, which sit after the text while it keeps 256 beside them and wrap under it otherwise. Its close button (with
  `onClose`) is transparent, square, in the alert's color, at the end. `banner` spans its container with square
  corners unless given others.
- **Countdown:** outlined, index, 32, exactly the size's height, padded along its line like every box of its size
  (the size's section padding, 8 at every size, and the edge) until given a padding; tabular digits in the locale's numbering. It redraws on each second's boundary,
  only its end while the page is hidden; `onEnd` runs once. Its polite live region speaks at each whole minute, at 30
  and 10 seconds (`Intl.DurationFormat`, or `announce(seconds)`), and says `endLabel` at the end.
- **FileDrop:** outlined, index, 32, padded 24, a column 8 apart, enabled; active while files are dragged over it
  (text and links change nothing), disabled with `disabled`. One file unless `multiple` (`maxFiles` 1). The input is
  out of sight and out of the tab order: the button is what the keyboard reaches. Messages (one per reason, passed in)
  show in an `alert` in the error color and describe the button.
- **PicturePicker:** after a picture is chosen, the frame (outlined, the picture's own shape, 320 wide and tall at most,
  square-cornered whatever the corner style, so nothing of the picture is cut off) shows the whole picture, and over it
  the part cropped (of `aspectRatio`; at first the largest that fits, centered), outlined in three cyan lines (the
  line's thickness and style), one per corner style, all at once: square (0), rounded (`--rounded-corner-radius`, 4 by
  default, however little it shows) and circle (50%). No preview. Drag moves the crop (the pointer is captured; no page
  scroll on touch), two fingers pinch, the wheel zooms without scrolling the page; the frame takes the focus: arrows
  move the crop by a twentieth of it, + (or =) and − zoom by 0.25. Under the frame, the zoom's row (at most 320 wide):
  a square minus button (`zoomOutLabel`), the zoom slider (an adjustable `Progress` named `zoomLabel`, its label row
  hidden, 1 to `maxZoom` by 0.05, read as a percent) and a square plus button (`zoomInLabel`); each button zooms by
  0.25 and is disabled at its limit. Save draws the part on a canvas (`outputWidth` wide, `type`, `quality`) and is
  busy while `onCrop`'s promise runs.
- **SideMenu:** a sticky `nav` 16 under the site's bar (`--bar-inset-block-start`, else `--bar-height`), transparent
  on exactly the bar's surface (`BAR_SURFACE`: active, the background color's tint, the same glass); a row that
  scrolls across on phones and a column from 640 by default (`orientation`, per breakpoint). Items are transparent links
  from the start; the current one is active with `aria-current="location"`. A section is being read while it crosses
  the top half of the screen (`rootMargin`), the first in the menu's order; at the very bottom of the page, the last.
  Choosing glides there (or jumps for reduced motion), marks it at once and keeps it marked (where it lands, the
  section before may still show above it) until the person scrolls themselves (wheel, touch, keys, pointer), writes the address's hash and moves the focus to the section (`tabindex="-1"` when
  it has none). Give the sections a `scroll-margin-top` that clears the bar.
- **NotificationBell:** a square icon button like any other (outlined, index, 32, following the pointer, any look;
  active while open; not square with a prefix or a suffix). While any is unread, its `indicator` holds the count (99+)
  over its corner (an `Indicator`: 16, filled, in the bell's color, active, at the end of the end; its `indicator` part takes any
  place, maximum and look); the bell's name says the count, so the drawn one isn't heard. Its panel is a non-modal `dialog` in the top layer below it, at its end, 16 clear of the screen's edge, in the
  bell's variant (outlined for an inline one), active, on the background's tint; it takes the focus as it opens.
  Escape closes it and gives the focus back to the bell; a press outside or the focus leaving both closes it. When an
  action removes the focused button (marking read, all read, clearing), the focus goes to the next item's read button
  (else the one before), or to the panel.
  Each notification is a transparent `li` in its color (the role colors' icons), its message (600 while unread) and a
  `time` saying how long ago (written again every minute while open).

### Progress, range and charts

```tsx
<Progress label="Upload" value={uploaded} maximum={size} showValue />
<Progress label="Loading" indeterminate />
<Progress label="Volume" adjustable name="volume" defaultValue={40} showValue valuePosition="inside" />
<Progress label="Raised" value={1250} maximum={5000} showValue currency="EUR" locale="pt-PT" color="success" />
<Progress label="Level" orientation="vertical" adjustable value={level} onChange={setLevel} unit="liter" showValue />
<Range label="Price" lowLabel="Lowest Price" highLabel="Highest Price" maximum={500} currency="EUR" name="price" showValue />
<PieChart label="Spending" donut currency="EUR" data={[{ label: "Rent", value: 800 }, { label: "Food", value: 300 }]} />
<BarChart label="Sales" labels={["Jan", "Feb"]} series={[{ label: "Shop", values: [10, 40] }]} stacked orientation="horizontal" />
<LineChart label="Visits" labels={["Mon", "Tue"]} series={[{ label: "Visits", values: [120, 180] }]} area />
<LineChart label="Readings" labels={hours} series={sensors} direction="top-to-bottom" renderer="web-gl" />
```

| Import                                                                            | Export                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `…/progress`                                                                      | `Progress({ label, hideLabel?, value?, defaultValue?, onChange?(value), minimum? (0), maximum? (100), step? (1), adjustable?, indeterminate?, name?, showValue?, valuePosition?, orientation?, disabled?, …format, column?, header?, labelBox?, headerValueBox?, container?, fill?, thumb?, valueBox?, …base })`                                                                                                                                                                                                   |
| `…/range`                                                                         | `Range({ label, lowLabel, highLabel, value? ([low, high]), defaultValue?, onChange?([low, high]), minimum?, maximum?, step?, name? (<name>-low, <name>-high), showValue?, valuePosition?, orientation?, disabled?, …format, parts as Progress, …base })`                                                                                                                                                                                                                                                           |
| `…/track`                                                                         | `Track(…)`: the body Progress and Range share (one or more values, thumbs, fill between)                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `…/track-value`                                                                   | `shareOf(value, minimum, maximum)`, `snap(value, range)`, `keyboardValue(key, value, keys)`, `pointerValue(position, length, thumb, range)`, `widestTexts(range, text, limit?)`                                                                                                                                                                                                                                                                                                                                    |
| `…/value-format`                                                                  | `formatValue(value, format, share?)`, `formatShare(share, format?)`; format: `{ locale?, currency?, unit?, unitDisplay?, fractionDigits?, format?(value) }`                                                                                                                                                                                                                                                                                                                                                        |
| `…/pie-chart`                                                                     | `PieChart({ label, description?, data ({ label, value, color? }[]), donut?, innerRadius?, direction?, renderer?, legend? (true), legendPosition?, height?, …format, mark?, legendBox?, legendItem?, bubble?, …base })`                                                                                                                                                                                                                                                                                             |
| `…/bar-chart`                                                                     | `BarChart({ label, description?, labels, series ({ label, values, color? }[]), orientation? (vertical), direction?, renderer?, stacked?, axes? (true), grid? (true), legend? (several series), legendPosition?, height?, …format, parts as PieChart, …base })`                                                                                                                                                                                                                                                     |
| `…/line-chart`                                                                    | `LineChart({ label, description?, labels, series, area?, points? (`automatic`, `always`, `never`), direction?, renderer?, axes?, grid?, legend?, legendPosition?, height?, …format, parts as PieChart, …base })`                                                                                                                                                                                                                                                                                                   |
| `…/chart-frame`                                                                   | `ChartFrame({ model(size, flow), flow(direction), tip(item), table(), entries?, direction?, renderer?, … })`, `markProperties(own, part, variant)`, `markVariant(variant, focus?)`: the engine joining model, renderer, interaction and accessibility; on a filled chart marks are filled and, while one is focused, every other turns transparent; on any other they rest transparent and pressed (their color's tint), the focused one filled                                                                    |
| `…/chart-direction`                                                               | `ChartDirection` (Box's: `left-to-right`, `right-to-left`, `top-to-bottom`, `bottom-to-top`), `chartFlow(direction?, fallback)`, `isHorizontalFlow(direction)`, `directionAt(direction, viewportWidth?)`                                                                                                                                                                                                                                                                                                           |
| `…/chart-layout`                                                                  | `chartLayout(options)`: the axes laid out, no drawing: plot, `value()`, `baseline`, `slot()`, `middle()`, grid, axis and words (`ChartLayout`)                                                                                                                                                                                                                                                                                                                                                                     |
| `…/chart-geometry`                                                                | `ChartShape` (rectangle, circle, sector, area, line), `ChartMark`, `ChartItem`, `ChartModel`; `shapePath`, `shapeBounds`, `shapeContains`, `pointAt`, `areaOutline`, `short`                                                                                                                                                                                                                                                                                                                                       |
| `…/chart-point-display`                                                           | `ChartPointDisplay` (`automatic`: every dot hidden while two neighbors of a line sit closer than a dot's size along the categories; `always`; `never`), `pointsShown(display, lines, radius, along)`; the point hovered or reached always shows its dot                                                                                                                                                                                                                                                            |
| `…/bar-chart-model`, `…/line-chart-model`, `…/pie-chart-model`                    | `barChartModel(options)`, `lineChartModel(options)`, `pieChartModel(options)`: each chart's marks and items, pure                                                                                                                                                                                                                                                                                                                                                                                                  |
| `…/chart-renderer`                                                                | `ChartRenderer` (`svg`, `web-gl`, `automatic`), `CHART_WEB_GL_THRESHOLD` (3000), `chartRenderer(renderer?, marks)`                                                                                                                                                                                                                                                                                                                                                                                                 |
| `…/chart-svg-renderer`                                                            | `ChartSvgRenderer({ model, statusOf, look, paint })`: marks drawn alike share one Box group (`chartBatches`), each mark a lean element                                                                                                                                                                                                                                                                                                                                                                             |
| `…/chart-web-gl-renderer`                                                         | `ChartWebGlRenderer({ model, width, height, mirrored, statusOf, look, onUnavailable })`: the marks on a canvas, in the colors the browser resolves                                                                                                                                                                                                                                                                                                                                                                 |
| `…/chart-web-gl`, `…/chart-web-gl-scene`, `…/chart-tessellation`, `…/chart-color` | `drawWebGl(gl, scene, { owner, pixelWidth, pixelHeight })`, `releaseWebGl(gl, owner)`, `MAXIMUM_GRADIENT_STOPS`; `chartWebGlScene(options)`; `fillTriangles(shape, radius?)`, `strokeTriangles(points, thickness, closed)`, `segmentTriangles(points, thickness)`, `shapeOutline(shape, radius?)`; `parseColor(css)`; `…/chart-web-gl-context`: `sharedWebGl(width, height)`, `releaseSharedWebGl()`; `…/chart-batch`: `chartBatches(marks, keyOf)`; `…/chart-data-table`: `fillChartTable(table, label, numbers)` |
| `…/chart-interaction`                                                             | `markStatus(mark, interaction)`, `groupStatus(group, interaction)`: `rest`, `self`, `other` or `hover`, the same for every renderer                                                                                                                                                                                                                                                                                                                                                                                |
| `…/chart-spatial-index`                                                           | `chartSpatialIndex(items, width, height, reach?)`: `find(point)`, the box or slice holding it, else the nearest point                                                                                                                                                                                                                                                                                                                                                                                              |
| `…/chart-keyboard`                                                                | `chartKeySteps(direction, mirrored)`: each arrow's step through the items                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `…/chart-palette`                                                                 | `CHART_PALETTE` (index, blue, green, yellow, red, magenta, cyan), `chartColors(own, given, { filled? })`                                                                                                                                                                                                                                                                                                                                                                                                           |
| `…/chart-paint`                                                                   | `parseGradient(css)`, `gradientLine(angle, width, height)`: a gradient color's CSS gradient as an SVG one                                                                                                                                                                                                                                                                                                                                                                                                          |
| `…/chart-scale`                                                                   | `niceTicks(lowest, highest, count? (5))`, `scale(domain, range)`                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `…/chart-axis`                                                                    | `ChartAxis({ layout })`: a layout's grid, baseline and words in SVG                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `…/chart-series`                                                                  | `seriesValue`, `seriesTip`, `seriesTable`                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

**Progress** fills its track (the main box: outlined index 32) with a fill (a part, filled in the track's color; on
a filled track, in the text on its fill) up to the value's share of `minimum`–`maximum`. It is a `progressbar`, or
sweeping while `indeterminate` (resting over the whole track, half seen, under reduced motion). `adjustable` makes it a
slider drawn like a `Switch`: the track 16 by default and left to the pointer (hover, and active while a knob is
dragged); a knob the switch's (a square of the track's inner height, a line inside its border, in the corner style) at
the value's share (role `slider`, aria value, minimum, maximum, value text and orientation); the chosen area from the
start takes the knob in: one filled bar (state index), as tall as the knob, its end the knob, rounded like it, with no
gap and no inner corners in any corner style, size, orientation and direction (the fill draws the knob, which paints
only a variant given to its `thumb` part). The
pointer drags it (a press anywhere on the track moves it there) and the keyboard moves (arrows by `step`, Page Up and Page
Down by a tenth, Home and End; right to left, the left arrow raises it), with `value`/`defaultValue`/`onChange` and a
hidden input named `name`. `showValue` shows the value, a percent of the range by default, or a `currency`, a `unit`
(any `Intl.NumberFormat` unit) or a `format` of your own, in the `locale`; at the `end` (default horizontal), `start`,
`above`, `below` (default vertical) or `inside` (centered on the track and always whole: in the track's color over
the track, and in the fill's text over the bar, knobs included, so a value wider than the chosen area still reads;
on a filled track, whose fill is filled in its text, white or black, whichever reads on it).
Each value shown is isolated (`<bdi>`), so a range reads from its first value to its last in either direction (in
right-to-left text, the low value on the right, where its knob is), and keeps the room of the widest text its range
can show, whatever the format (`widestTexts` from `…/track-value`: every shape of text, stacked unseen in the value's
cell, with tabular digits), so a value growing from 999 € to 1000 € never resizes the bar.
`orientation="vertical"` fills upward; horizontal fills from where the text starts. Like a field, it shows its `label`
above it, in a row with the formatted value at its end (none while indeterminate; none with `showValue`, so the
value shows once, where `showValue` puts it): the label names the progress bar,
the slider or the range's group (`aria-labelledby`), and `hideLabel` hides the row from sight only. The column around
everything (`column`), the row (`header`), the label (`labelBox`, the track's look first, like a field's label) and
the value in it (`headerValueBox`) are parts. **Range** is the same with two
knobs, the chosen area one bar from knob to knob (its ends the knobs), neither passing the other. `prefix`, `suffix` and `icon` go to the `container` part (the
track holds only its fill); every `aria-*` goes to the progress bar or the sliders.

**Charts** are an engine of four layers, with no chart dependency. The **model** (pure functions, no React or DOM:
`chartLayout`, `barChartModel`, `lineChartModel`, `pieChartModel`) lays out the data, the scales, the axes and every
mark's geometry. A **renderer** draws the marks: SVG by default (marks drawn alike share one box carrying their look, each mark a
plain element of its shape; entry animations run per group, never per mark), or the graphics card (WebGL) automatically past `CHART_WEB_GL_THRESHOLD` (3000) marks, or forced with
`renderer="web-gl"` (`"svg"` forces SVG; where WebGL is missing or fails, SVG draws). WebGL draws the same colors: for
each role, color and status its marks take, a hidden box of the same look is resolved by the browser
(`getComputedStyle`: background, gradient, border, corner radius, line thickness). Every chart on the page shares one
WebGL context off the page (browsers allow about sixteen) and copies its drawing to its own canvas; points and a
line's round joins are drawn as round points, one vertex each. It draws again whenever the
style changes (a style chosen on the page, a class or style around it, the system's color scheme). The axes, the
legend and the tip are the same in both (axes SVG, legend and tip HTML). The **interaction** is shared: the pointer
finds its item through a spatial index (the box or slice holding it, else the nearest point, anywhere over a line
chart), the keyboard goes through the items in reading order (focus the chart, then the arrows, Home, End; Escape
hides), and both show its tip and focus it. The **accessibility** is shared too: the drawing is an image named by
`label` and described by `description`, each item's words are heard as the keyboard reaches it (a polite live
region), and every number is in a visually hidden table, filled straight in the page (at once up to 200 rows, once
the page is idle past them); an item's words are made only when it is reached. The categories' words are thinned
evenly where they don't all fit, never overlapping, the first and the last always shown.

`direction` (Box's words) says the way the categories run: across (`left-to-right`, `right-to-left`; the values
upward, their words at the side the categories start from) or down or up (`top-to-bottom`, `bottom-to-top`; the
values from where the text starts, their words below); a bar chart's direction wins over its `orientation`
(`horizontal` means `top-to-bottom`); a pie turns clockwise, or counterclockwise `right-to-left`. None follows the
text's direction: the drawing is laid out left to right and mirrored whole by its style sheet where the text runs
right to left (`:dir(rtl)`, so it is right from the server's first paint), its words never mirrored, the pointer, the
tip and the arrows turning with it (so the values' axis sits at the right, as it does with `right-to-left`). A
direction per breakpoint follows the viewport's width: until the client has measured it (on the server too), the chart
shows its loading state (the skeleton's shimmer over its drawing, the figure `aria-busy`), then draws once in the
direction that applies; a single direction (or none) draws on the server as it is. A line chart's `points` are
`automatic` by default: every dot hides while neighboring points sit closer than a dot's own size (the one hovered or
reached still shows it); `always` and `never` force them.

The figure is outlined index 32, padded 16, with every base property but `direction`, measured so the chart draws
in real pixels at any width; its height is eight times the size's (128, 256, 384) unless `height` is given, and its
text the size's. Each series or slice takes its own `color`, else the palette in `CHART_PALETTE`'s order starting
from the chart's color (or the `mark` part's), which takes index's place (index, as neutral as a black or a brand,
would look the same); on a filled chart, where its own color would vanish, the first is the
text on its fill (`inherit`), then the palette without the fill's color or index (the legend, drawn on the fill, takes
its text too). Each mark (slice, bar, point, line, area, legend swatch) follows one rule: hovering it or reaching it
with the keyboard focuses it (a line chart's whole series: its points, line and area), and hovering a legend entry
focuses its series. On a filled chart the marks are filled, and while one is focused every other turns transparent
(its pressed tint); on any other variant they rest transparent in their pressed tint, and the focused one fills. A
line chart's areas rest transparent on every variant, filling while their series is focused. A bar's four corners
follow the corner style, the radius never past half its smaller side (`rx` and `ry` both
`min(var(--corner-radius), half)`): a thin bar has round ends, a wide one round corners and straight sides, never an
oval. A gradient color (`rainbow`) paints its marks with its gradient: SVG can't paint with a CSS gradient, so the
frame reads the box's computed gradient back (`--box-background-image`, else `--current-color-gradient`) and draws it
as an SVG `linearGradient` across the drawing (WebGL as a gradient in its shader). With the legend beside it
(`start`, `end`), the drawing keeps at least four times the size's height across, and the legend (a column in the
middle) goes under it (or over it) when there isn't room. Values are plain numbers, or a currency, a unit or a format
of your own, like Progress's. In SVG, bars grow in, lines draw in and pies turn in only where motion is welcome.

## Develop

`pnpm verify` runs formatting, lint, type-check, tests with 100% coverage, benchmarks and the build. Branches follow
`<feature>.development` → `development` → `index`, and releases are `v<version>` tags on `index`.

## License

Licença Sharadox de Código Aberto, versão 0.1.0. See [português](LICENCA.md) (the binding text) and the
[English translation](LICENSE.md).
