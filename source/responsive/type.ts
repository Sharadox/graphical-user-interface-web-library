/** A breakpoint a value can start at, in pixels (mobile first). */
export type Breakpoint = number;

/**
 * One value for every width, or a value per breakpoint (mobile first): `16`, or
 * `{ base: 16, 960: 48 }` (16, then 48 from 960 pixels wide).
 */
export type Responsive<Value extends string | number> = Value | ({ base?: Value } & { [width: Breakpoint]: Value });
