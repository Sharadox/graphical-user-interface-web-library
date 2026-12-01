"use client";
import { createContext } from "react";
import type { FormContextValue } from "@sharadox/graphical-user-interface-web-library/form-context/type";

/**
 * What a `Form` hands everything inside it: whether it is sending (`Button` reads it: a submit button busy, any other
 * disabled) and where fields register (`Field` registers itself, its control's id, whether its value breaks a rule and
 * what reveals its errors, so the form checks them all before sending). Nothing outside a form.
 *
 * @example
 * const form = useContext(FormContext);
 * useEffect(() => form?.register({ id, broken, reveal }), [form, id, broken, reveal]);
 */
export const FormContext = createContext<FormContextValue | undefined>(undefined);
