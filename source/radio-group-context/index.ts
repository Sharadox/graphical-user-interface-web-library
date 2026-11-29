"use client";
import { createContext } from "react";
import type { RadioGroupContextValue } from "@sharadox/graphical-user-interface-web-library/radio-group-context/type";

/**
 * Set by `RadioGroup`: a `Checkbox` inside reads it and becomes one of its radios. Outside a group it is `undefined`.
 *
 * @example
 * const group = useContext(RadioGroupContext);
 */
export const RadioGroupContext = createContext<RadioGroupContextValue | undefined>(undefined);
