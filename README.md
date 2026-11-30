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
  and dashes (`background-clip: border-area`; Chrome, Safari), and fall back to foreground elsewhere (Firefox); where
  one flat color is needed (icons, focus rings) it is foreground, and text on its fill is foreground.
- **A new color** needs only its channels: `defineInterface({ colors: { gold: { rgb: { white, black } } } })`,
  optionally a `gradient` (color names) and its parts: `on`, `hover`, `active` (its hover color by default),
  `background` and `border` (its background color by default), each another color's name.
- **The focus ring** shows only for the keyboard (`:focus-visible`; a field's only when its control was reached by
  the keyboard, `…/focus-source`): outside the piece, 4px away (`--focus-offset`), twice a line thick
  (`--focus-thickness`), in the `focus` color (cyan by default, `colors: { focus: { of: "blue" } }` to change it),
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
- **Shared values** sit once on the root: the scale (`--scale-0` … `--scale-128`: 0 4 8 12 14 16 24 32 64 128), the
  breakpoints (640, 960, 1280), sizes, corners, lines, timings (`--quick-duration` 0.1s, `--duration` 0.25s), the
  glass blur, font weights, the wrapper (1280 wide with its 16 a side and 32 above and below inside, `--wrapper-block-padding`), the focus ring (`--focus-thickness` twice
  the line, `--focus-offset` 4px outside), the glow (`--glow-range` 128, `--glow-overflow` 8, `--glow-size` 60% of the
  box's width plus 60% of its height, at least 64, `--glow-opacity` 50%, `--glow-breathe-duration` 4s,
  `--glow-float-duration` 7s, `--glow-press-scale` 1.35).
- **Per breakpoint:** every attribute has a version per breakpoint, mobile first (`data-color-960="blue"`), set by any
  property given as `{ base: "red", 960: "blue" }`.

## API

| Import                      | Export                                                                                                                        | Description                                                                                                              |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `…/interface-configuration` | `defineInterface(overrides?)`, `DEFAULT_INTERFACE`, `isReference`, `INHERIT_COLOR_STYLE`                                      | A brand's interface: the defaults with its changes, checked                                                              |
| `…/style-sheet`             | `interfaceStyleSheet(configuration)`                                                                                          | The whole interface as CSS                                                                                               |
| `…/interface-style`         | `InterfaceStyle({ configuration })`                                                                                           | That CSS in a `<style>` element, for the root layout                                                                     |
| `…/responsive`              | `responsiveAttributes(name, value, fallback?)`                                                                                | `data-*` attributes for a value or a value per breakpoint                                                                |
| `…/box-axis`                | `boxAxes(scale)`, `VARIANT_AXIS`, `DIRECTION_AXIS`, `JUSTIFY_AXIS`, `ALIGN_AXIS`, `TEXT_ALIGN_AXIS`, `BOX_INITIAL_VALUES`     | The ways a box varies, and each value's look                                                                             |
| `…/box`                     | `Box(properties)`, `lookAttributes(look)`, `partProperties(piece, part)`, `ownProperties(caller, own)`, `defined(properties)` | The base of every piece, and the look a piece's parts take from it                                                       |
| `…/glow-layer`              | `GlowLayer({ attributes, boundary? })`                                                                                        | The glow modification's layer, outside its box or inside it                                                              |
| `…/spinner`                 | `Spinner({ color?, size?, className? })`                                                                                      | Eight bars lit one after another clockwise, leaving a trail                                                              |
| `…/button`                  | `Button(properties)`                                                                                                          | A button, or with `href` a link that looks the same (a client component)                                                 |
| `…/button-axis`             | `BUTTON_AXES`                                                                                                                 | Every value a button is shown in (readable on the server)                                                                |
| `…/choice`                  | `Choice({ label, options (value, label, icon?), value, onChange, …look })`                                                    | A segmented choice: a radio group, one tab stop, arrow keys                                                              |
| `…/interface-styles`        | `interfaceStyles(configuration)`                                                                                              | The color, corner and line styles as remembered `style-web-library` groups                                               |
| `…/style-switch`            | `StyleSwitch({ configuration, group, label, labels? })`                                                                       | A `Choice` that switches a style group for the whole page                                                                |
| `…/field`                   | `Field({ label, hideLabel?, hint?, error?, id?, children: (control) => … })`                                                  | A control's label, hint and error, linked for assistive technology                                                       |
| `…/text-field`              | `TextField({ label, hint?, error?, prefix?, suffix?, multiline?, …input })`                                                   | A text field (or with `multiline` a text area) in an outlined field box                                                  |
| `…/toggle-mark`             | `ToggleMark({ type, label, checked, onChange })`                                                                              | A drawn mark that follows the pointer (and its words), a native checkbox or radio inside (used by the two below)         |
| `…/checkbox`                | `Checkbox({ label, value?, checked?, defaultChecked?, onChange?, …look })`                                                    | Any variant, kept when checked (only the check shows); a radio inside a `RadioGroup`                                     |
| `…/radio-group`             | `RadioGroup({ label, children, name?, value? (string \| null), defaultValue?, onChange?(value \| null), error?, …base })`     | Its `Checkbox`es become radios sharing a name: one choice or none (pressing the chosen one unchecks it)                  |
| `…/switch`                  | `Switch({ label, checked?, defaultChecked?, onChange?, …look })`                                                              | On/off; flips at once, busy while an async change runs, back if refused                                                  |
| `…/wrapper`                 | `Wrapper(box)`                                                                                                                | The page's width: up to 1280 with its 16 a side inside, centered                                                         |
| `…/card`                    | `Card({ title?, headingLevel?, description?, action?, children })`                                                            | One thing: content on one side, its actions centered on the other                                                        |
| `…/separator`               | `Separator({ orientation?, color?, line? })`                                                                                  | A horizontal (or vertical) line in the line style; a gradient color's is its gradient on whole lines                     |
| `…/badge`                   | `Badge(box)`                                                                                                                  | A short label in running text                                                                                            |
| `…/avatar`                  | `Avatar({ name?, picture?, label?, …base })`, `initial(name)`                                                                 | A picture as its background, else the name's first character, else the user icon                                         |
| `…/listbox`                 | `Listbox({ id, labelledBy, options, chosen, active, onActive, onChoose, empty? })`                                            | The list a select or combobox opens: a glass panel, the chosen one checked                                               |
| `…/select`                  | `Select({ label, options, value?, defaultValue?, onChange?, name?, placeholder? })`                                           | A select drawn by the interface, with a native select's keyboard                                                         |
| `…/combobox`                | `Combobox({ label, options, … , empty? })`, `matches(label, typed)`                                                           | A text field that filters its options as you type                                                                        |
| `…/number-field`            | `NumberField({ label, value?, min?, max?, step?, decreaseLabel, increaseLabel })`                                             | A number between a minus and a plus section                                                                              |
| `…/dialog`                  | `Dialog({ open, onClose, title, closeLabel, children, …look })`                                                               | A modal in the middle of the screen that leaves the way it came                                                          |
| `…/tip`                     | `Tip({ text, label, horizontal?, vertical?, icon?, …look })`                                                                  | A question mark showing a tip on hover, focus or tap, anywhere around it; the bubble is its button's variant, at rest    |
| `…/notification`            | `NotificationProvider({ label, dismissLabel, duration?, horizontal?, vertical?, …look })`, `useNotification()`                | Notifications anywhere along each axis (the end of the top by default), in their tone's color                            |
| `…/skeleton`                | `Skeleton({ label, shape?, lines?, rows?, height?, color?, colorStyle?, corner? })`                                           | Shimmering shapes like what is loading                                                                                   |
| `…/skeleton-value`          | `SkeletonValue({ label?, width?, circle?, color?, colorStyle?, corner? })`                                                    | A shimmering shape for one value                                                                                         |
| `…/copy-button`             | `CopyButton({ value, label, copiedLabel, onCopied?, …look })`                                                                 | Copies a value and says so for two seconds                                                                               |
| `…/code-boxes`              | `CodeBoxes({ label, digitLabel, ofLabel, name?, length?, onComplete?, …look })`                                               | One field box per digit of a one-time code                                                                               |
| `…/navigation`              | `Navigation({ brand, label, links, actions?, menuLabel, closeLabel, collapse? })`                                             | The sticky bar, edge to edge with its content in a wrapper, and a phone menu below `collapse` (960)                      |
| `…/skip-link`               | `SkipLink({ label, href? })`                                                                                                  | The first link, to the main content, shown only to the keyboard                                                          |
| `…/tabs`                    | `Tabs({ label, tabs (value, label, content, icon?), value?, defaultValue?, onChange?, …look })`                               | Tab buttons over the chosen tab's panel, with the arrow keys                                                             |
| `…/accordion`               | `Accordion({ items, multiple?, open?, defaultOpen?, onChange? })`                                                             | Titles that open and close their content smoothly                                                                        |
| `…/date-picker`             | `DatePicker({ label, date?, time?, timeZone?, seconds?, value? (parts), onChange?, hourCycle?, minuteStep?, …labels })`       | A field opening a panel in its look: a calendar (months and years to jump), time columns (24h/12h switch), a zone list   |
| `…/focus-source`            | `focusedByPointer()`                                                                                                          | Whether the last focus came from a pointer (fields hide their keyboard ring then)                                        |
| `…/button-default`          | `ButtonDefault` (a context of Button properties)                                                                              | Defaults for the buttons inside (Navigation makes its actions transparent); what a button is given wins                  |
| `…/floating-variant`        | `floatingVariant(look)`, `floatingBackgroundColor(look)`                                                                      | A floating panel's variant (an inline piece's is outlined) and its background color (the background's, unless filled)    |
| `…/top-layer`               | `useTopLayer(panel, shown, { placement?, matchWidth? })`; Sass `@include top-layer.panel($area)`                              | A floating panel (`popover="manual"`) in the top layer, beside its parent: never clipped, flipping where there's no room |
| `…/top-layer-position`      | `topLayerPosition(anchor, panel, viewport, placement, rightToLeft?)`                                                          | Where a panel goes where CSS anchor positioning isn't supported: flips and the viewport clamp                            |
| `…/date-time`               | `toIsoDate`, `toIsoTime`, `toTimestamp`, `toTimestampWithTimeZone`, `toInstant`, `parseIso`, `formatParts`, `timeZones`…      | Date and time parts (`{ year, month, day, hour, minute, second, utcTimeZone }`) as ISO, instants and any display style   |

### Box

```tsx
<Box
  as="section"
  variant="outlined" // filled | outlined | transparent | inline; none: plain
  background="index" // index (the variant's own) | none (none in any state) | opaque (the tint at 100% − its alpha)
  backgroundColor="background" // the background's color (any color): its 15% tint, at rest too; a filled box's fill
  color="brand" // any color; everything inside takes it
  colorStyle="black" // this box and everything inside
  corner="circle"
  line="dashed"
  size="large" // small (16, 12px) | medium (32, 14px) | large (48, 16px)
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
glass their own backgrounds); **`glow`** is a soft light in the box's color, sized to the box, that breathes and
floats, rests at its `horizontal` and `vertical` positions (`center` and `end`: the middle of the bottom, by default)
and glides toward the pointer while it is within `--glow-range` of the box (held to its edges), back when it leaves,
and swells while the box is pressed. With `cursor: true` it shows only while the pointer is near, where the pointer is.
`boundary`: `outside` (the default) puts it behind the box, a little past its edges (a filled box hides its middle; an outlined one lets it show through), anchored to the box (CSS anchor
positioning); `inside` clips it to the box, over its fill (in its text's color) and under its content. It costs nothing
off screen (`followPointerPosition` from `@sharadox/pointer-web-library`) and keeps still for reduced motion.

### Every piece builds on Box

Box is the one place every look and behavior is written: each component takes **all of Box's properties** (variant,
color, color style, corner, line, size, state, glass, glow, prefix, suffix, icon, direction, justify, align, text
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

| Piece                                                     | Main box (takes the base properties) | Parts                                                                                                                                                                                                                                           |
| --------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button, SkipLink                                          | the button or link                   | —                                                                                                                                                                                                                                               |
| CopyButton                                                | the button                           | —                                                                                                                                                                                                                                               |
| Card                                                      | the article                          | `body`, `actionBox`                                                                                                                                                                                                                             |
| Skeleton                                                  | the column of shapes                 | `card`                                                                                                                                                                                                                                          |
| CodeBoxes                                                 | the group                            | `digit`                                                                                                                                                                                                                                         |
| Field                                                     | the column                           | `labelBox`, `hintBox`, `errorBox`                                                                                                                                                                                                               |
| TextField                                                 | the field box                        | `container`, `labelBox`, `hintBox`, `errorBox`                                                                                                                                                                                                  |
| NumberField                                               | the field box                        | `container`, `labelBox`, `hintBox`, `errorBox`, `decreaseButton`, `increaseButton`                                                                                                                                                              |
| Checkbox, ToggleMark                                      | the mark                             | `container`, `labelBox`                                                                                                                                                                                                                         |
| RadioGroup                                                | the group                            | `labelBox`, `errorBox`, `checkbox`                                                                                                                                                                                                              |
| Switch                                                    | the track                            | `container`, `thumb`, `labelBox`                                                                                                                                                                                                                |
| Choice, StyleSwitch                                       | the group                            | `option`                                                                                                                                                                                                                                        |
| Listbox                                                   | the list                             | `option`                                                                                                                                                                                                                                        |
| Select, Combobox                                          | the field box                        | `listbox`, `option`                                                                                                                                                                                                                             |
| DatePicker                                                | the field box                        | `panel`, `calendar`, `navigation`, `previousMonthButton`, `nextMonthButton`, `day`, `monthButton`, `yearButton`, `monthSelector`, `month`, `yearSelector`, `year`, `timeBox`, `timeColumn`, `timeOption`, `hourCycleSwitch`, `timeZoneCombobox` |
| Dialog                                                    | the panel                            | `header`, `closeButton`                                                                                                                                                                                                                         |
| Tip                                                       | the button                           | `bubble`                                                                                                                                                                                                                                        |
| NotificationProvider                                      | each notification                    | `region`, `closeButton`                                                                                                                                                                                                                         |
| Navigation                                                | the bar                              | `wrapper`, `brandBox`, `list`, `actionsBox`, `menuButton`, `menu`, `menuList`, `menuActionsBox`, `link`                                                                                                                                         |
| Tabs                                                      | the whole                            | `list`, `tab`, `panel`                                                                                                                                                                                                                          |
| Accordion                                                 | the whole                            | `item`, `heading`, `summary`, `contentBox`                                                                                                                                                                                                      |
| Avatar, Badge, Wrapper, Separator, Spinner, SkeletonValue | itself                               | —                                                                                                                                                                                                                                               |

A variant or state passed to a piece styles its main box; give a part its own (`tab={{ variant: "outlined" }}`,
`option={{ state: "hover" }}`). A state never changes a variant: a chosen tab, option or day keeps the others' variant in
the active state (`chosen` on a Button: the active look, still taking clicks); a checked mark only shows its check; a
switch that is on only moves its knob. An error stays in the error color. Buttons stay `<button>`s (or links) whatever `as` says, labels
stay `<label>`s: their keyboard and click behavior depends on it. A piece's own event handlers join the caller's
(`ownProperties`): the caller's runs first, then the piece's, unless the caller prevented the event's default.

- **Neutral defaults.** Every piece starts the same: outlined, index, medium, the interface's corner and line, glass
  on, no glow; only defaults the owner set differ: code boxes large (any character, `characters="numbers"` for digits
  only); full-width lines square; switches and badges small; notifications active, in the color they're given (any color; index without one), padded 8, 8 apart, 16 from the
  page's edges and the bar, one stack per position whatever the provider, their close button transparent; tabs, list options and navigation buttons transparent; the controls in a field's sections (number fields' minus and plus, square; the password's eye) transparent with no
  background, index; tips small, their bubbles active; a checked mark, a chosen tab, option or day active (no check mark in lists); lists exactly their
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
  piece's variant and color, on the `background` color's 15% tint when outlined or transparent
  (`backgroundColor="background"`; `floatingBackgroundColor`); a field with an error opens its panel in the error color (an inline piece opens an outlined panel); the bar
  is above every floating panel (it lives in the top layer and is raised again after each), a modal dialog above it.
  Inside a filled piece, everything without a color of its own takes the fill's text color (`insidePartProperties`).
- **Floating panels** (lists, the date picker's panel, tips) open in the browser's top layer, so nothing that scrolls
  or clips can cut them; they sit beside their field and flip where there is no room (CSS anchor positioning, a script
  where it's unsupported). Your own floating pieces can use `useTopLayer` and the `top-layer` mixin.
- **Dialogs** lock the page's scroll while open (`…/scroll-lock`, `useScrollLock`, counted, keeping the scrollbar's
  room), take their color down to their index-colored children (`data-index-inherits`), write running text in
  middleground when index, sit over a backdrop like the bar's (the background's 15% tint and the glass blur) and leave
  as they came (only the panel and backdrop fade). The phone menu wears the bar's look, padded 16 above and a side.
- **Scrollbars:** the page always shows its scrollbar (track line and up/down buttons), the thumb 4px from the line and
  the edge.
- **Corners are real.** A click just outside a rounded corner misses the piece: a box's content and sections leave the
  pointer to the box, whose hit area follows its corners, and only the controls inside them (inset from the edge)
  take it themselves.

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

The skip link goes straight to the main content and shows only when the keyboard reaches it.

### Form controls

```tsx
<TextField label="Email" type="email" name="email" hint="We never share it." error={error} />
<TextField label="Price" type="number" prefix="€" suffix=".00" />
<TextField label="Message" multiline rows={6} />
<Checkbox label="Remember me" name="remember" />
<RadioGroup label="Contact me by" name="contact" defaultValue="email">
  <Checkbox value="email" label="Email" />
  <Checkbox value="phone" label="Phone" />
</RadioGroup>
<Switch label="Email me" defaultChecked onChange={async (on) => (await save(on)).ok} />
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
```

| Import            | Export                                                                                                                                                                                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `…/progress`      | `Progress({ label, value?, defaultValue?, onChange?(value), minimum? (0), maximum? (100), step? (1), adjustable?, indeterminate?, name?, showValue?, valuePosition?, orientation?, disabled?, …format, container?, fill?, thumb?, valueBox?, …base })`   |
| `…/range`         | `Range({ label, lowLabel, highLabel, value? ([low, high]), defaultValue?, onChange?([low, high]), minimum?, maximum?, step?, name? (<name>-low, <name>-high), showValue?, valuePosition?, orientation?, disabled?, …format, parts as Progress, …base })` |
| `…/track`         | `Track(…)`: the body Progress and Range share (one or more values, thumbs, fill between)                                                                                                                                                                 |
| `…/track-value`   | `shareOf(value, minimum, maximum)`, `snap(value, range)`, `keyboardValue(key, value, keys)`, `pointerValue(position, length, thumb, range)`                                                                                                              |
| `…/value-format`  | `formatValue(value, format, share?)`, `formatShare(share, format?)`; format: `{ locale?, currency?, unit?, unitDisplay?, fractionDigits?, format?(value) }`                                                                                              |
| `…/pie-chart`     | `PieChart({ label, description?, data ({ label, value, color? }[]), donut?, innerRadius?, legend? (true), legendPosition?, height?, …format, mark?, legendBox?, legendItem?, bubble?, …base })`                                                          |
| `…/bar-chart`     | `BarChart({ label, description?, labels, series ({ label, values, color? }[]), orientation? (vertical), stacked?, axes? (true), grid? (true), legend? (several series), legendPosition?, height?, …format, parts as PieChart, …base })`                  |
| `…/line-chart`    | `LineChart({ label, description?, labels, series, area?, points? (true), axes?, grid?, legend?, legendPosition?, height?, …format, parts as PieChart, …base })`                                                                                          |
| `…/chart-frame`   | `ChartFrame(…)`, `markProperties(item, part)`: the frame every chart draws in                                                                                                                                                                            |
| `…/chart-palette` | `CHART_PALETTE` (index, blue, green, yellow, red, magenta, cyan), `chartColors(own, given)`                                                                                                                                                              |
| `…/chart-scale`   | `niceTicks(lowest, highest, count? (5))`, `scale(domain, range)`                                                                                                                                                                                         |
| `…/chart-axis`    | `chartAxes(options)`: ticks, bands, grid and the axes' words                                                                                                                                                                                             |
| `…/chart-series`  | `seriesValue`, `seriesTip`, `seriesTable`                                                                                                                                                                                                                |

**Progress** fills its track (the main box: outlined index medium) with a fill (a part, filled in the track's color; on
a filled track, in the text on its fill) up to the value's share of `minimum`–`maximum`. It is a `progressbar`, or
sweeping while `indeterminate` (resting over the whole track, half seen, under reduced motion). `adjustable` makes it a
slider: a thumb on the fill's end (role `slider`, aria value, minimum, maximum, value text and orientation) that the
pointer drags (a press anywhere on the track moves it there) and the keyboard moves (arrows by `step`, Page Up and Page
Down by a tenth, Home and End; right to left, the left arrow raises it), with `value`/`defaultValue`/`onChange` and a
hidden input named `name`. `showValue` shows the value, a percent of the range by default, or a `currency`, a `unit`
(any `Intl.NumberFormat` unit) or a `format` of your own, in the `locale`; at the `end` (default horizontal), `start`,
`above`, `below` (default vertical) or `inside` (in the track's color over the track and the fill's text over the fill).
`orientation="vertical"` fills upward; horizontal fills from where the text starts. **Range** is the same with two
thumbs, the fill between them, neither passing the other. `prefix`, `suffix` and `icon` go to the `container` part (the
track holds only its fill); every `aria-*` goes to the progress bar or the sliders.

**Charts** draw their own SVG (no chart dependency) in a figure (outlined index medium, padded 16, every base property),
measured so they draw in real pixels at any width; their height is eight times the size's (128, 256, 384) unless
`height` is given, and their text the size's. Each series or slice takes its own `color`, else the palette in
`CHART_PALETTE`'s order starting from the chart's color (or the `mark` part's). Each mark (slice, bar, point) is a box
drawn in SVG: filled by default, any variant, following the hover state. The drawing is an image named by `label` and
described by `description`; screen readers also get every number in a visually hidden table. Hovering a mark, or
reaching it with the keyboard (focus the chart, then the arrows, Home, End; Escape hides), shows its value in a tip.
Values are plain numbers, or a currency, a unit or a format of your own, like Progress's. Bars grow in, lines draw in
and pies turn in only where motion is welcome. Right to left, bars and points run from the right and pies turn
counterclockwise.

## Develop

`pnpm verify` runs formatting, lint, type-check, tests with 100% coverage, benchmarks and the build. Branches follow
`<feature>.development` → `development` → `index`, and releases are `v<version>` tags on `index`.

## License

Licença Sharadox de Código Aberto, versão 0.1.0. See [português](LICENCA.md) (the binding text) and the
[English translation](LICENSE.md).
