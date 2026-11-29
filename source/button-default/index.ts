"use client";
import { createContext } from "react";
import type { BoxLook } from "@sharadox/graphical-user-interface-web-library/box/type";

/**
 * The look every `Button` inside takes by default, over its own (outlined, index) and under what is passed to it: a
 * piece holding buttons it doesn't draw (the navigation bar's actions) gives them its own defaults. Nothing by
 * default.
 *
 * @example
 * <ButtonDefault.Provider value={{ variant: "transparent" }}>{actions}</ButtonDefault.Provider>
 */
export const ButtonDefault = createContext<BoxLook>({});
